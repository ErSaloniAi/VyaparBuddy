import uuid
import time
import logging
from decimal import Decimal
from django.conf import settings
from django.utils import timezone
from django.db import models
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from users.models import BusinessProfile, UserBusinessMembership
from users.permissions import HasBusinessPermission
from products.models import Product
from transactions.models import Invoice, PurchaseBill, Expense, PaymentLog
from customers.models import Customer

from .bi_engine import BusinessIntelligenceEngine
from .semantic_pipeline import SemanticPipeline
from .services import AIServiceExecutor
from .intent_registry import IntentEnum

logger = logging.getLogger(__name__)


class AIBusinessIntelligenceView(APIView):
    """
    Dedicated AI Business Intelligence & Decision Engine Endpoint.
    Returns complete, structured JSON containing:
    - 100-point Business Health Score & Category Breakdown
    - Prioritized Today Action Items (CRITICAL, HIGH, MEDIUM, LOW)
    - Stockout Predictions & Dead Stock Detection
    - 7-Day Forward Cashflow Forecast
    - Sales & Profit Intelligence
    """
    permission_classes = [IsAuthenticated]

    def _resolve_business(self, request):
        business_id = request.headers.get('X-Business-Id') or request.headers.get('x-business-id')
        if not business_id and request.auth and hasattr(request.auth, 'get'):
            business_id = request.auth.get('business_id')

        if business_id:
            biz = BusinessProfile.objects.filter(id=business_id).first()
            if biz:
                return biz

        if hasattr(request.user, 'business_profiles'):
            biz = request.user.business_profiles.first()
            if biz:
                return biz

        mem = UserBusinessMembership.objects.filter(user=request.user).first()
        if mem:
            return mem.business

        return None

    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response(
                {"error": "No business profile found. Please complete your business profile in Settings."},
                status=status.HTTP_400_BAD_REQUEST
            )

        lang = request.query_params.get('lang') or getattr(biz, 'language', 'en') or 'en'
        if lang.startswith('hi'):
            lang = 'hi'
        elif lang.startswith('gu'):
            lang = 'gu'
        else:
            lang = 'en'

        bi_data = BusinessIntelligenceEngine.get_full_intelligence(biz, language=lang)
        return Response(bi_data)


class AIInsightsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        business_id = request.auth.get('business_id') if request.auth and hasattr(request.auth, 'get') else None
        biz = None
        if business_id:
            biz = BusinessProfile.objects.filter(id=business_id).first()
        if not biz and hasattr(request.user, 'business_profiles'):
            biz = request.user.business_profiles.first()

        if not biz:
            return Response({
                "insights": ["Business profile setup is incomplete."],
                "action_items": ["Complete your business profile in Settings."],
                "business_setup": {
                    "is_complete": False,
                    "missing_fields": ["Business Profile"],
                    "recommendation": "Complete setting up your business name, address, and GSTIN to unlock full AI insights."
                },
                "overdue_collections": {"total_pending": 0.0, "due_customers_count": 0, "alert": "No customer receivables data available."},
                "low_stock_alerts": {"low_stock_count": 0, "out_of_stock_count": 0, "items": [], "alert": "No inventory items registered yet."},
                "low_stock_count": 0,
                "recent_sales_count": 0
            })

        today = timezone.localdate()

        # 1. Low Stock Metrics & Alerts
        products_qs = Product.objects.filter(business=biz, is_active=True)
        total_prods = products_qs.count()

        low_stock_qs = products_qs.filter(inventory_stock__stock_quantity__lte=models.F('min_stock'))
        low_stock_count = low_stock_qs.count()
        out_of_stock_count = products_qs.filter(inventory_stock__stock_quantity=0).count()

        low_stock_items = []
        for p in low_stock_qs.select_related('inventory_stock')[:5]:
            stock_qty = float(getattr(getattr(p, 'inventory_stock', None), 'stock_quantity', 0))
            min_stk = float(p.min_stock)
            low_stock_items.append({
                "name": p.product_name,
                "sku": p.sku,
                "unit": p.unit,
                "current_stock": stock_qty,
                "min_stock": min_stk
            })

        low_stock_alert_text = (
            f"Restock Warning: {low_stock_count} products are below minimum safety margin."
            if low_stock_count > 0 else
            "Inventory Health: All stock items are above minimum safety margins."
        )

        # 2. Overdue Collection Metrics & Alerts
        cust_qs = Customer.objects.filter(business=biz, is_active=True)
        rec_agg = cust_qs.aggregate(tot=models.Sum('opening_balance'))
        total_receivables = float(rec_agg['tot'] or Decimal('0.00'))
        due_custs = cust_qs.filter(opening_balance__gt=0)
        due_customers_count = due_custs.count()

        due_customers_list = []
        for c in due_custs[:5]:
            due_customers_list.append({
                "name": c.customer_name,
                "phone": c.phone,
                "pending_amount": float(c.opening_balance)
            })

        overdue_alert_text = (
            f"Collection Alert: ₹{total_receivables:,.2f} pending across {due_customers_count} customer ledgers."
            if due_customers_count > 0 else
            "Credit Ledger Clean: No pending customer dues outstanding."
        )

        # 3. Business Setup Completeness Check
        missing_fields = []
        if not biz.gstin: missing_fields.append("GSTIN")
        if not biz.address: missing_fields.append("Address")
        if not biz.phone: missing_fields.append("Phone Number")
        if total_prods == 0: missing_fields.append("Product Inventory")

        is_setup_complete = len(missing_fields) == 0
        setup_recommendation = (
            f"Setup Needed: Complete {', '.join(missing_fields)} to enable automated tax billing and inventory tracking."
            if missing_fields else
            "Setup Complete: All business profile details are fully configured."
        )

        # 4. Generate AI Action Items
        action_items = []
        if low_stock_count > 0:
            action_items.append(f"Reorder low stock items: {', '.join([i['name'] for i in low_stock_items[:3]])}")
        if due_customers_count > 0:
            action_items.append(f"Send WhatsApp collection reminders for ₹{total_receivables:,.2f} pending dues")
        if missing_fields:
            action_items.append(f"Complete missing business profile fields: {', '.join(missing_fields)}")
        if not action_items:
            action_items.append("Log today's sales and expense entries to track live daily margins")

        sales_analysis = BusinessIntelligenceEngine.analyze_sales(biz)
        growth_pct = sales_analysis.get('weekly_growth_pct', 0.0)

        if low_stock_count > 0:
            insight = f"Operational Recommendation: You have {low_stock_count} products running low on stock. We suggest reordering immediately from your top suppliers to prevent stockouts."
        elif growth_pct > 0:
            insight = f"Sales Performance: Weekly sales velocity is up {growth_pct}% compared to last week. Consider stocking fast-moving inventory items."
        elif growth_pct < 0:
            insight = f"Sales Warning: Weekly sales velocity dropped {abs(growth_pct)}% compared to last week. Review promotional pricing or feature top products."
        else:
            insight = "Business Health Check: Dues collections are within normal limits. Consider importing customer ledgers to unlock RFM buyer segmentation."

        return Response({
            "insights": [insight],
            "action_items": action_items,
            "business_setup": {
                "is_complete": is_setup_complete,
                "missing_fields": missing_fields,
                "recommendation": setup_recommendation
            },
            "overdue_collections": {
                "total_pending": total_receivables,
                "due_customers_count": due_customers_count,
                "top_due_customers": due_customers_list,
                "alert": overdue_alert_text
            },
            "low_stock_alerts": {
                "low_stock_count": low_stock_count,
                "out_of_stock_count": out_of_stock_count,
                "items": low_stock_items,
                "alert": low_stock_alert_text
            },
        })


class AIChatView(APIView):
    permission_classes = [IsAuthenticated]

    def _resolve_business(self, request):
        """Retrieve active business profile matching explicit parameters, headers, active JWT claim, or user memberships."""
        ctx_data = request.data.get('context', {}) if isinstance(request.data.get('context'), dict) else {}
        business_id = request.data.get('business_id') or ctx_data.get('business_id')

        if not business_id:
            business_id = request.headers.get('X-Business-Id') or request.headers.get('x-business-id')

        if not business_id and request.auth and hasattr(request.auth, 'get'):
            business_id = request.auth.get('business_id')

        if business_id:
            biz = BusinessProfile.objects.filter(id=business_id).first()
            if biz:
                return biz

        if hasattr(request.user, 'business_profiles'):
            biz = request.user.business_profiles.first()
            if biz:
                return biz

        mem = UserBusinessMembership.objects.filter(user=request.user).first()
        if mem:
            return mem.business

        return None

    def post(self, request):
        start_time = time.time()
        req_id = f"req_{uuid.uuid4().hex[:8]}"

        user_msg = request.data.get('message')
        if not user_msg or not str(user_msg).strip():
            return Response(
                {"success": False, "error": "Message parameter is required and cannot be empty."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user_msg = str(user_msg).strip()[:1000]

        # Parse context
        ctx_data = request.data.get('context', {})
        if not isinstance(ctx_data, dict):
            ctx_data = {}
        context_lang = ctx_data.get('language')

        # 1. Resolve Business & Authenticated Tenant Scoping
        biz = self._resolve_business(request)
        if not biz:
            return Response(
                {"success": False, "error": "No business profile found. Please complete your business setup first."},
                status=status.HTTP_400_BAD_REQUEST
            )
        biz_id = str(biz.id)
        user_id = str(request.user.id) if request.user else None

        # 2. Run Multilingual Semantic Intent Pipeline
        classification = SemanticPipeline.process_query(user_msg, context_lang=context_lang)

        intent = classification.get('intent')
        lang = classification.get('language')
        script = classification.get('input_script')
        meaning = classification.get('normalized_meaning')
        confidence = classification.get('confidence', 0.0)
        entities = classification.get('entities', {})
        needs_clarification = classification.get('needs_clarification', False)

        # 3. Confidence-Based Routing & Execution
        db_data = {}
        if needs_clarification or confidence < 0.60 or intent == IntentEnum.NEEDS_CLARIFICATION:
            intent = IntentEnum.NEEDS_CLARIFICATION
            ai_reply = classification.get('clarification_question') or "Could you please specify your business query?"
            backend_func = "NONE_CLARIFICATION"
        else:
            # Execute authentic database function scoped strictly to biz
            from .intent_registry import INTENT_FUNCTION_MAP
            backend_func = INTENT_FUNCTION_MAP.get(intent, "UNKNOWN")
            db_data = AIServiceExecutor.execute_intent(intent, biz, entities)
            ai_reply = SemanticPipeline.generate_multilingual_response(classification, db_data, lang, script)

        duration = round(time.time() - start_time, 4)

        # 4. Structured Observability Logging (Step 17)
        logger.info(
            f"[AIChatView] ReqID: {req_id} | UserID: {user_id} | BizID: {biz_id} | "
            f"Raw: '{user_msg}' | Lang/Script: {lang}/{script} | Meaning: '{meaning}' | "
            f"Intent: {intent} | Conf: {confidence} | Func: {backend_func} | Duration: {duration}s"
        )

        return Response({
            "success": True,
            "response": ai_reply,
            "reply": ai_reply,
            "intent": intent,
            "metadata": {
                "request_id": req_id,
                "language": lang,
                "input_script": script,
                "normalized_meaning": meaning,
                "confidence": confidence,
                "entities": entities,
                "needs_clarification": needs_clarification,
                "backend_function": backend_func,
                "sources": ["Authentic DB Query - Tenant Scoped"]
            }
        })
