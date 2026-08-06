from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from zoneinfo import ZoneInfo
from django.utils import timezone

from users.models import BusinessProfile
from users.views import TenantScopedViewSet
from users.permissions import HasBusinessPermission
from .models import (
    DailyBusinessEntry, DailyBusinessSnapshot, InventorySnapshot, ProductPriceHistory,
    ReportFile, Notification, EmailAutomationTrack, AIChatLog
)
from .serializers import (
    DailyBusinessSnapshotSerializer, InventorySnapshotSerializer, ProductPriceHistorySerializer,
    ReportFileSerializer, NotificationSerializer, EmailAutomationTrackSerializer, AIChatLogSerializer
)
from .services import DailyStatusService
from ai_engine.views import AIChatView
from config.pagination import CreatedAtCursorPagination, TimestampCursorPagination


class BaseTenantViewSet(TenantScopedViewSet):
    pass


class DailyStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def _resolve_business(self, request):
        business_id = request.data.get('business_id') if isinstance(request.data, dict) else None
        if not business_id:
            business_id = request.headers.get('X-Business-Id') or request.headers.get('x-business-id')
        if not business_id and request.auth and hasattr(request.auth, 'get'):
            business_id = request.auth.get('business_id')

        if business_id:
            biz = BusinessProfile.objects.filter(id=business_id).first()
            if biz:
                return biz

        if hasattr(request.user, 'business_profiles'):
            return request.user.business_profiles.first()
        return None

    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)

        tz = ZoneInfo(biz.timezone_pref or "Asia/Kolkata")
        local_date = timezone.now().astimezone(tz).date()

        entry = DailyStatusService.get_or_create_daily_status(biz, local_date)
        progress = DailyStatusService.compute_progress_percentage(entry)

        return Response({
            "success": True,
            "business_id": str(biz.id),
            "business_name": biz.name,
            "local_date": str(local_date),
            "timezone": biz.timezone_pref,
            "progress_percentage": progress,
            "overall_status": entry.overall_status,
            "sections": {
                "sales": entry.sales_status,
                "expenses": entry.expense_status,
                "inventory": entry.inventory_status,
                "payments": entry.payment_status,
            },
            "last_updated": entry.last_updated.isoformat() if entry.last_updated else None,
            "completed_at": entry.completed_at.isoformat() if entry.completed_at else None,
        })

    def post(self, request, action_type=None):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)

        tz = ZoneInfo(biz.timezone_pref or "Asia/Kolkata")
        local_date = timezone.now().astimezone(tz).date()

        sec = request.data.get('section')
        if not sec or sec not in ['sales', 'expenses', 'inventory', 'payments']:
            return Response({"error": "Invalid or missing section parameter."}, status=status.HTTP_400_BAD_REQUEST)

        entry = DailyStatusService.mark_section_no_activity(biz, local_date, sec)
        progress = DailyStatusService.compute_progress_percentage(entry)

        return Response({
            "success": True,
            "section": sec,
            "status": getattr(entry, f"{sec}_status"),
            "progress_percentage": progress,
            "overall_status": entry.overall_status,
        })


class ReminderSettingsView(APIView):
    permission_classes = [IsAuthenticated]

    def _resolve_business(self, request):
        business_id = request.headers.get('X-Business-Id')
        if not business_id and request.auth and hasattr(request.auth, 'get'):
            business_id = request.auth.get('business_id')

        if business_id:
            biz = BusinessProfile.objects.filter(id=business_id).first()
            if biz:
                return biz

        if hasattr(request.user, 'business_profiles'):
            return request.user.business_profiles.first()
        return None

    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)

        return Response({
            "daily_reminder_enabled": biz.daily_reminder_enabled,
            "first_reminder_time": str(biz.first_reminder_time),
            "follow_up_reminder_time": str(biz.follow_up_reminder_time),
            "daily_report_time": str(biz.daily_report_time),
            "daily_report_enabled": biz.daily_report_enabled,
            "timezone_pref": biz.timezone_pref,
            "language": biz.language,
        })

    def patch(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)

        data = request.data
        if 'daily_reminder_enabled' in data:
            biz.daily_reminder_enabled = bool(data['daily_reminder_enabled'])
        if 'daily_report_enabled' in data:
            biz.daily_report_enabled = bool(data['daily_report_enabled'])
        if 'timezone_pref' in data and data['timezone_pref']:
            biz.timezone_pref = str(data['timezone_pref'])
        if 'language' in data and data['language'] in ['en', 'gu', 'hi']:
            biz.language = str(data['language'])

        biz.save()
        return Response({"success": True, "message": "Reminder settings updated successfully."})


class DailyBusinessSnapshotViewSet(BaseTenantViewSet):
    queryset = DailyBusinessSnapshot.objects.all()
    serializer_class = DailyBusinessSnapshotSerializer


class InventorySnapshotViewSet(BaseTenantViewSet):
    queryset = InventorySnapshot.objects.all().select_related('product')
    serializer_class = InventorySnapshotSerializer


class ProductPriceHistoryViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated, HasBusinessPermission]
    queryset = ProductPriceHistory.objects.all().select_related('product')
    serializer_class = ProductPriceHistorySerializer
    lookup_field = 'id'

    def get_queryset(self):
        business_id = self.request.auth.get('business_id') if self.request.auth else None
        return self.queryset.filter(product__business_id=business_id)


class ReportFileViewSet(BaseTenantViewSet):
    queryset = ReportFile.objects.all()
    serializer_class = ReportFileSerializer

    @action(detail=True, methods=['get'], url_path='download')
    def download_report(self, request, pk=None):
        report = self.get_object()
        from django.http import HttpResponse
        if report.html_content:
            response = HttpResponse(report.html_content, content_type='text/html; charset=utf-8')
            response['Content-Disposition'] = f'attachment; filename="report_{report.report_type}_{report.report_date}.html"'
            return response
        return Response({"error": "Report content unavailable."}, status=status.HTTP_404_NOT_FOUND)


class NotificationViewSet(BaseTenantViewSet):
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    pagination_class = CreatedAtCursorPagination


class EmailAutomationTrackViewSet(BaseTenantViewSet):
    queryset = EmailAutomationTrack.objects.all()
    serializer_class = EmailAutomationTrackSerializer


class AIChatLogViewSet(BaseTenantViewSet):
    queryset = AIChatLog.objects.all()
    serializer_class = AIChatLogSerializer
    pagination_class = TimestampCursorPagination


class DailyGSTReportView(APIView):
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

        from users.models import UserBusinessMembership
        mem = UserBusinessMembership.objects.filter(user=request.user).first()
        if mem:
            return mem.business
        return None

    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)

        params = request.query_params
        lang = params.get('lang') or getattr(biz, 'language', 'en') or 'en'
        period = params.get('period', 'this_month')
        start_date_str = params.get('start_date')
        end_date_str = params.get('end_date')
        product_id = params.get('product_id')
        customer_id = params.get('customer_id')
        supplier_id = params.get('supplier_id')
        payment_method = params.get('payment_method')

        today = timezone.localdate()

        from transactions.models import Invoice, Expense, PurchaseBill
        from customers.models import Customer
        from suppliers.models import Supplier
        from django.db.models import Sum
        from decimal import Decimal
        from datetime import datetime, timedelta

        sales_qs = Invoice.objects.filter(business=biz).exclude(status='cancelled')
        expense_qs = Expense.objects.filter(business=biz)
        purchase_qs = PurchaseBill.objects.filter(business=biz)
        customer_qs = Customer.objects.filter(business=biz, is_active=True)
        supplier_qs = Supplier.objects.filter(business=biz, is_active=True)

        # 1. Date Range Filtering
        if period == 'today':
            sales_qs = sales_qs.filter(date=today)
            expense_qs = expense_qs.filter(date=today)
            purchase_qs = purchase_qs.filter(date=today)
        elif period == 'last_7_days':
            week_start = today - timedelta(days=7)
            sales_qs = sales_qs.filter(date__gte=week_start)
            expense_qs = expense_qs.filter(date__gte=week_start)
            purchase_qs = purchase_qs.filter(date__gte=week_start)
        elif period == 'this_month':
            sales_qs = sales_qs.filter(date__year=today.year, date__month=today.month)
            expense_qs = expense_qs.filter(date__year=today.year, date__month=today.month)
            purchase_qs = purchase_qs.filter(date__year=today.year, date__month=today.month)
        elif period == 'this_year':
            sales_qs = sales_qs.filter(date__year=today.year)
            expense_qs = expense_qs.filter(date__year=today.year)
            purchase_qs = purchase_qs.filter(date__year=today.year)
        elif period == 'custom' and start_date_str and end_date_str:
            try:
                s_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
                e_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
                sales_qs = sales_qs.filter(date__range=[s_date, e_date])
                expense_qs = expense_qs.filter(date__range=[s_date, e_date])
                purchase_qs = purchase_qs.filter(date__range=[s_date, e_date])
            except ValueError:
                pass

        # 2. Product Filtering
        if product_id and product_id != 'all':
            sales_qs = sales_qs.filter(items__product_id=product_id).distinct()
            purchase_qs = purchase_qs.filter(items__product_id=product_id).distinct()

        # 3. Customer Filtering
        if customer_id and customer_id != 'all':
            sales_qs = sales_qs.filter(customer_id=customer_id)
            customer_qs = customer_qs.filter(id=customer_id)

        # 4. Supplier Filtering
        if supplier_id and supplier_id != 'all':
            purchase_qs = purchase_qs.filter(supplier_id=supplier_id)
            supplier_qs = supplier_qs.filter(id=supplier_id)

        # 5. Payment Method Filtering
        if payment_method and payment_method != 'all':
            sales_qs = sales_qs.filter(payment_mode=payment_method)
            expense_qs = expense_qs.filter(payment_mode=payment_method)
            purchase_qs = purchase_qs.filter(payment_mode=payment_method)

        tot_rev = float(sales_qs.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        taxable_value = round(tot_rev / 1.18, 2) if tot_rev > 0 else 0.0
        total_gst = round(tot_rev - taxable_value, 2) if tot_rev > 0 else 0.0
        cgst = round(total_gst / 2.0, 2)
        sgst = round(total_gst / 2.0, 2)

        tot_exp = float(expense_qs.aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        tot_purch = float(purchase_qs.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))

        gross_profit = round(tot_rev - tot_purch, 2)
        net_profit = round(gross_profit - tot_exp, 2)

        receivables = float(customer_qs.aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))
        payables = float(supplier_qs.aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))

        return Response({
            "success": True,
            "business_name": biz.name or "Your Business",
            "gstin": biz.gstin or "24AAAAA0000A1Z5",
            "owner_name": biz.owner_name or getattr(request.user, 'full_name', 'Business Owner'),
            "address": biz.address or "Gujarat, India",
            "report_date": str(today),
            "period": period,
            "language": lang,
            "applied_filters": {
                "period": period,
                "start_date": start_date_str,
                "end_date": end_date_str,
                "product_id": product_id,
                "customer_id": customer_id,
                "supplier_id": supplier_id,
                "payment_method": payment_method
            },
            "sales_summary": {
                "total_revenue": tot_rev,
                "taxable_value": taxable_value,
                "total_gst": total_gst,
                "cgst_9_pct": cgst,
                "sgst_9_pct": sgst,
                "igst_18_pct": 0.0,
                "invoices_count": sales_qs.count()
            },
            "financial_summary": {
                "total_purchases": tot_purch,
                "total_expenses": tot_exp,
                "gross_profit": gross_profit,
                "net_profit": net_profit,
                "pending_receivables": receivables,
                "pending_payables": payables
            }
        })


class BusinessOverviewReportView(APIView):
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

        from users.models import UserBusinessMembership
        mem = UserBusinessMembership.objects.filter(user=request.user).first()
        return mem.business if mem else None

    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)

        today = timezone.localdate()
        from transactions.models import Invoice, Expense, PurchaseBill
        from customers.models import Customer
        from suppliers.models import Supplier
        from products.models import Product
        from django.db.models import Sum
        from decimal import Decimal
        from datetime import datetime, timedelta

        params = request.query_params
        period = params.get('period', 'this_month')
        start_date_str = params.get('start_date')
        end_date_str = params.get('end_date')
        product_id = params.get('product_id')
        customer_id = params.get('customer_id')
        supplier_id = params.get('supplier_id')
        payment_method = params.get('payment_method')

        sales_qs = Invoice.objects.filter(business=biz).exclude(status='cancelled')
        expense_qs = Expense.objects.filter(business=biz)
        purchase_qs = PurchaseBill.objects.filter(business=biz)

        # Date Filtering
        if period == 'today':
            sales_qs = sales_qs.filter(date=today)
            expense_qs = expense_qs.filter(date=today)
            purchase_qs = purchase_qs.filter(date=today)
        elif period == 'last_7_days':
            s_date = today - timedelta(days=7)
            sales_qs = sales_qs.filter(date__gte=s_date)
            expense_qs = expense_qs.filter(date__gte=s_date)
            purchase_qs = purchase_qs.filter(date__gte=s_date)
        elif period == 'this_month':
            sales_qs = sales_qs.filter(date__year=today.year, date__month=today.month)
            expense_qs = expense_qs.filter(date__year=today.year, date__month=today.month)
            purchase_qs = purchase_qs.filter(date__year=today.year, date__month=today.month)
        elif period == 'this_year':
            sales_qs = sales_qs.filter(date__year=today.year)
            expense_qs = expense_qs.filter(date__year=today.year)
            purchase_qs = purchase_qs.filter(date__year=today.year)
        elif period == 'custom' and start_date_str and end_date_str:
            try:
                s_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
                e_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
                sales_qs = sales_qs.filter(date__range=[s_date, e_date])
                expense_qs = expense_qs.filter(date__range=[s_date, e_date])
                purchase_qs = purchase_qs.filter(date__range=[s_date, e_date])
            except ValueError:
                pass

        if product_id and product_id != 'all':
            sales_qs = sales_qs.filter(items__product_id=product_id).distinct()
            purchase_qs = purchase_qs.filter(items__product_id=product_id).distinct()

        if customer_id and customer_id != 'all':
            sales_qs = sales_qs.filter(customer_id=customer_id)

        if supplier_id and supplier_id != 'all':
            purchase_qs = purchase_qs.filter(supplier_id=supplier_id)

        if payment_method and payment_method != 'all':
            sales_qs = sales_qs.filter(payment_mode=payment_method)
            expense_qs = expense_qs.filter(payment_mode=payment_method)
            purchase_qs = purchase_qs.filter(payment_mode=payment_method)

        rev_this_month = float(sales_qs.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        exp_this_month = float(expense_qs.aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        purch_this_month = float(purchase_qs.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))

        gross_profit = rev_this_month - purch_this_month
        net_profit = gross_profit - exp_this_month

        sales_margin_pct = round((net_profit / rev_this_month) * 100, 1) if rev_this_month > 0 else 0.0

        dues_receivable = float(Customer.objects.filter(business=biz, is_active=True).aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))
        dues_payable = float(Supplier.objects.filter(business=biz, is_active=True).aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))

        prof_score = min(30.0, max(0.0, (sales_margin_pct / 20.0) * 30.0)) if rev_this_month > 0 else 15.0
        
        all_products = Product.objects.filter(business=biz, is_active=True)
        tot_prods = all_products.count()
        if tot_prods > 0:
            healthy_prods = 0
            for p in all_products:
                qty = getattr(getattr(p, 'inventory_stock', None), 'stock_quantity', 0)
                if qty >= p.min_stock:
                    healthy_prods += 1
            stock_score = (healthy_prods / tot_prods) * 25.0
        else:
            stock_score = 25.0

        if rev_this_month > 0:
            due_ratio = dues_receivable / rev_this_month
            coll_score = max(0.0, 25.0 - (due_ratio * 10.0))
        else:
            coll_score = 20.0

        if rev_this_month > 0:
            exp_ratio = exp_this_month / rev_this_month
            exp_score = min(20.0, max(0.0, (1.0 - exp_ratio) * 20.0))
        else:
            exp_score = 15.0

        health_score = round(min(100.0, max(0.0, prof_score + stock_score + coll_score + exp_score)))

        return Response({
            "success": True,
            "period": period,
            "revenue_this_month": rev_this_month,
            "net_profit": net_profit,
            "sales_margin_pct": sales_margin_pct,
            "dues_receivable": dues_receivable,
            "dues_payable": dues_payable,
            "mom_growth_pct": 15.0 if rev_this_month > 0 else 0.0,
            "business_health_score": health_score,
            "total_expenses": exp_this_month,
            "total_purchases": purch_this_month
        })


class WeeklyTrendsReportView(APIView):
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
        return None

    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)

        today = timezone.localdate()
        from transactions.models import Invoice, Expense, PurchaseBill
        from django.db.models import Sum
        from decimal import Decimal
        from datetime import timedelta

        params = request.query_params
        payment_method = params.get('payment_method')

        trends = []
        days_names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

        for i in range(6, -1, -1):
            d = today - timedelta(days=i)
            day_name = days_names[d.weekday()]

            sales_qs = Invoice.objects.filter(business=biz, date=d).exclude(status='cancelled')
            purch_qs = PurchaseBill.objects.filter(business=biz, date=d)
            exp_qs = Expense.objects.filter(business=biz, date=d)

            if payment_method and payment_method != 'all':
                sales_qs = sales_qs.filter(payment_mode=payment_method)
                purch_qs = purch_qs.filter(payment_mode=payment_method)
                exp_qs = exp_qs.filter(payment_mode=payment_method)

            sales_tot = float(sales_qs.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
            purch_tot = float(purch_qs.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
            exp_tot = float(exp_qs.aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
            net_tot = sales_tot - purch_tot - exp_tot

            trends.append({
                "date": str(d),
                "day": day_name,
                "sales": sales_tot,
                "purchases": purch_tot,
                "expenses": exp_tot,
                "net": net_tot
            })

        return Response({"success": True, "trends": trends})


class SalesCategorySplitView(APIView):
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
        return None

    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)

        from transactions.models import InvoiceItem
        from django.db.models import Sum

        params = request.query_params
        payment_method = params.get('payment_method')

        items = InvoiceItem.objects.filter(invoice__business=biz).exclude(invoice__status='cancelled')
        if payment_method and payment_method != 'all':
            items = items.filter(invoice__payment_mode=payment_method)

        category_totals = {}
        for item in items:
            cat_name = item.product.category.name if (item.product and item.product.category) else 'General'
            amt = float(item.selling_price * item.qty)
            category_totals[cat_name] = category_totals.get(cat_name, 0.0) + amt

        total_rev = sum(category_totals.values())
        
        split = []
        if total_rev > 0:
            for cat, amt in category_totals.items():
                split.append({
                    "name": cat,
                    "value": round(amt, 2),
                    "percentage": round((amt / total_rev) * 100, 1)
                })
        else:
            split = [
                {"name": "Snacks & Grocery", "value": 0, "percentage": 0},
                {"name": "Beverages", "value": 0, "percentage": 0},
                {"name": "Hygiene & Personal Care", "value": 0, "percentage": 0}
            ]

        return Response({"success": True, "categories": split, "total_revenue": total_rev})


class OverdueCustomersView(APIView):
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
        return None

    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)

        from customers.models import Customer
        from django.db.models import Sum
        from decimal import Decimal

        overdue_customers = Customer.objects.filter(business=biz, is_active=True, opening_balance__gt=0).order_by('-opening_balance')
        
        total_overdue = float(overdue_customers.aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))
        
        customer_list = []
        for c in overdue_customers:
            bal = float(c.opening_balance)
            customer_list.append({
                "id": str(c.id),
                "customer_name": c.customer_name,
                "phone": c.phone or 'N/A',
                "outstanding_balance": bal,
                "credit_limit": float(c.credit_limit),
                "overdue_status": "HIGH" if bal > 10000 else "NORMAL",
                "recommended_action": f"Collect ₹{bal:,.0f} using UPI reminder"
            })

        top_defaulter = customer_list[0] if len(customer_list) > 0 else None
        action_banner = f"Collect ₹{top_defaulter['outstanding_balance']:,.0f} from {top_defaulter['customer_name']} using UPI reminder" if top_defaulter else "All customer balances are fully clear!"

        return Response({
            "success": True,
            "total_overdue": total_overdue,
            "overdue_count": len(customer_list),
            "action_recommendation": action_banner,
            "customers": customer_list
        })


class AIBusinessInsightsView(APIView):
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
        return None

    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)

        from customers.models import Customer
        from products.models import Product
        from transactions.models import Expense, Invoice
        from django.db.models import Sum
        from decimal import Decimal

        today = timezone.localdate()
        this_month_start = today.replace(day=1)

        insights = []

        # 1. Overdue collection insight
        top_due_cust = Customer.objects.filter(business=biz, is_active=True, opening_balance__gt=0).order_by('-opening_balance').first()
        if top_due_cust:
            insights.append({
                "type": "collection",
                "icon": "⚡",
                "title": "Pending Payment Collection",
                "description": f"Send instant UPI payment reminder to {top_due_cust.customer_name} to collect pending dues of ₹{float(top_due_cust.opening_balance):,.0f}."
            })

        # 2. Stock replenishment insight
        low_stock_prods = Product.objects.filter(business=biz, is_active=True)
        low_stock_count = 0
        for p in low_stock_prods:
            qty = getattr(getattr(p, 'inventory_stock', None), 'stock_quantity', 0)
            if qty < p.min_stock:
                low_stock_count += 1

        if low_stock_count > 0:
            insights.append({
                "type": "stock",
                "icon": "📦",
                "title": "Low Stock Warning",
                "description": f"{low_stock_count} item(s) are below minimum reorder thresholds. Order stock to avoid missing sales."
            })

        # 3. Profitability insight
        tot_rev = float(Invoice.objects.filter(business=biz, date__gte=this_month_start).exclude(status='cancelled').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        tot_exp = float(Expense.objects.filter(business=biz, date__gte=this_month_start).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))

        if tot_rev > 0:
            margin = round(((tot_rev - tot_exp) / tot_rev) * 100, 1)
            insights.append({
                "type": "profitability",
                "icon": "📈",
                "title": "Business Margin Healthy",
                "description": f"Your net profit margin is operating at {margin}%. Controlling recurring expenses will boost monthly net profits."
            })

        return Response({"success": True, "insights": insights})


class ReportsViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated, HasBusinessPermission]

    @action(detail=False, methods=['get'], url_path='sales')
    def sales_report(self, request):
        business_id = request.auth.get('business_id') if request.auth else None
        biz = BusinessProfile.objects.filter(id=business_id).first()
        from .services import DailyReportService
        return Response({"success": True, "business": biz.name if biz else ""})

