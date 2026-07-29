from decimal import Decimal
from django.utils import timezone
from django.db import models
from django.db.models import Sum, Count, F

from transactions.models import Invoice, PurchaseBill, Expense, PaymentLog
from products.models import Product
from customers.models import Customer
from suppliers.models import Supplier


class AIServiceExecutor:
    """
    Executes authenticated backend functions corresponding 1:1 to intent enums.
    HARD TENANT ISOLATION: Every database query filters strictly by `business=biz`.
    """

    @staticmethod
    def get_today_profit(biz, entities=None):
        today = timezone.localdate()
        sales = float(Invoice.objects.filter(business=biz, date=today, status='finalized').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        purchases = float(PurchaseBill.objects.filter(business=biz, date=today).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        expenses = float(Expense.objects.filter(business=biz, date=today).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        net_profit = sales - purchases - expenses
        return {
            "intent": "GET_TODAY_PROFIT",
            "time_range": "TODAY",
            "sales_today": sales,
            "purchases_today": purchases,
            "expenses_today": expenses,
            "net_profit_today": net_profit,
            "currency": getattr(biz, 'currency', 'INR') or 'INR'
        }

    @staticmethod
    def get_total_profit(biz, entities=None):
        sales = float(Invoice.objects.filter(business=biz, status='finalized').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        purchases = float(PurchaseBill.objects.filter(business=biz).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        expenses = float(Expense.objects.filter(business=biz).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        total_profit = sales - purchases - expenses
        return {
            "intent": "GET_TOTAL_PROFIT",
            "time_range": "ALL_TIME",
            "total_sales": sales,
            "total_purchases": purchases,
            "total_expenses": expenses,
            "total_profit": total_profit,
            "currency": getattr(biz, 'currency', 'INR') or 'INR'
        }

    @staticmethod
    def get_today_sales(biz, entities=None):
        today = timezone.localdate()
        sales_agg = Invoice.objects.filter(business=biz, date=today, status='finalized').aggregate(tot=Sum('total_amount'), cnt=Count('id'))
        total_sales = float(sales_agg['tot'] or Decimal('0.00'))
        count = sales_agg['cnt'] or 0
        return {
            "intent": "GET_TODAY_SALES",
            "time_range": "TODAY",
            "sales_today": total_sales,
            "orders_count": count,
            "currency": getattr(biz, 'currency', 'INR') or 'INR'
        }

    @staticmethod
    def get_total_sales(biz, entities=None):
        sales_agg = Invoice.objects.filter(business=biz, status='finalized').aggregate(tot=Sum('total_amount'), cnt=Count('id'))
        total_sales = float(sales_agg['tot'] or Decimal('0.00'))
        count = sales_agg['cnt'] or 0
        return {
            "intent": "GET_TOTAL_SALES",
            "time_range": "ALL_TIME",
            "total_sales": total_sales,
            "total_orders_count": count,
            "currency": getattr(biz, 'currency', 'INR') or 'INR'
        }

    @staticmethod
    def get_today_expenses(biz, entities=None):
        today = timezone.localdate()
        exp_agg = Expense.objects.filter(business=biz, date=today).aggregate(tot=Sum('amount'), cnt=Count('id'))
        total_exp = float(exp_agg['tot'] or Decimal('0.00'))
        count = exp_agg['cnt'] or 0
        return {
            "intent": "GET_TODAY_EXPENSES",
            "time_range": "TODAY",
            "expenses_today": total_exp,
            "expense_count": count,
            "currency": getattr(biz, 'currency', 'INR') or 'INR'
        }

    @staticmethod
    def get_total_expenses(biz, entities=None):
        exp_agg = Expense.objects.filter(business=biz).aggregate(tot=Sum('amount'), cnt=Count('id'))
        total_exp = float(exp_agg['tot'] or Decimal('0.00'))
        count = exp_agg['cnt'] or 0
        return {
            "intent": "GET_TOTAL_EXPENSES",
            "time_range": "ALL_TIME",
            "total_expenses": total_exp,
            "expense_count": count,
            "currency": getattr(biz, 'currency', 'INR') or 'INR'
        }

    @staticmethod
    def get_revenue(biz, entities=None):
        sales_agg = Invoice.objects.filter(business=biz, status='finalized').aggregate(tot=Sum('total_amount'))
        rev = float(sales_agg['tot'] or Decimal('0.00'))
        return {
            "intent": "GET_REVENUE",
            "revenue": rev,
            "currency": getattr(biz, 'currency', 'INR') or 'INR'
        }

    @staticmethod
    def get_cash_balance(biz, entities=None):
        today = timezone.localdate()
        sales_today = float(Invoice.objects.filter(business=biz, date=today, status='finalized').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        purch_today = float(PurchaseBill.objects.filter(business=biz, date=today).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        exp_today = float(Expense.objects.filter(business=biz, date=today).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        col_today = float(PaymentLog.objects.filter(business=biz, date=today, type='payment_in').aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        pay_today = float(PaymentLog.objects.filter(business=biz, date=today, type='payment_out').aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))

        net_cash_flow = sales_today + col_today - purch_today - exp_today - pay_today
        return {
            "intent": "GET_CASH_BALANCE",
            "cash_balance": net_cash_flow,
            "inflows_today": sales_today + col_today,
            "outflows_today": purch_today + exp_today + pay_today,
            "currency": getattr(biz, 'currency', 'INR') or 'INR'
        }

    @staticmethod
    def get_pending_customer_payments(biz, entities=None):
        cust_qs = Customer.objects.filter(business=biz, is_active=True)
        rec_agg = cust_qs.aggregate(tot=Sum('opening_balance'))
        total_receivables = float(rec_agg['tot'] or Decimal('0.00'))
        due_custs = cust_qs.filter(opening_balance__gt=0)
        due_count = due_custs.count()

        top_due_customers = []
        for c in due_custs[:5]:
            top_due_customers.append({
                "name": c.customer_name,
                "phone": c.phone,
                "pending_amount": float(c.opening_balance)
            })

        return {
            "intent": "GET_PENDING_CUSTOMER_PAYMENTS",
            "total_receivables": total_receivables,
            "due_customers_count": due_count,
            "top_due_customers": top_due_customers,
            "currency": getattr(biz, 'currency', 'INR') or 'INR'
        }

    @staticmethod
    def get_pending_dealer_payments(biz, entities=None):
        supp_qs = Supplier.objects.filter(business=biz, is_active=True)
        pay_agg = supp_qs.aggregate(tot=Sum('opening_balance'))
        total_payables = float(pay_agg['tot'] or Decimal('0.00'))
        due_supps = supp_qs.filter(opening_balance__gt=0)
        due_count = due_supps.count()

        top_due_suppliers = []
        for s in due_supps[:5]:
            top_due_suppliers.append({
                "name": s.supplier_name,
                "phone": s.phone,
                "pending_amount": float(s.opening_balance)
            })

        return {
            "intent": "GET_PENDING_DEALER_PAYMENTS",
            "total_payables": total_payables,
            "due_dealers_count": due_count,
            "top_due_dealers": top_due_suppliers,
            "currency": getattr(biz, 'currency', 'INR') or 'INR'
        }

    @staticmethod
    def get_stock_status(biz, entities=None):
        prods = Product.objects.filter(business=biz, is_active=True)
        total_products = prods.count()
        low_stock_count = prods.filter(inventory_stock__stock_quantity__lte=F('min_stock')).count()

        return {
            "intent": "GET_STOCK_STATUS",
            "total_products": total_products,
            "low_stock_count": low_stock_count,
            "healthy_stock_count": max(0, total_products - low_stock_count)
        }

    @staticmethod
    def get_low_stock(biz, entities=None):
        prods = Product.objects.filter(business=biz, is_active=True)
        low_qs = prods.filter(inventory_stock__stock_quantity__lte=F('min_stock'))
        low_count = low_qs.count()

        low_stock_items = []
        for p in low_qs.select_related('inventory_stock')[:10]:
            qty = float(getattr(getattr(p, 'inventory_stock', None), 'stock_quantity', 0))
            low_stock_items.append({
                "name": p.product_name,
                "sku": p.sku,
                "current_stock": qty,
                "min_stock": float(p.min_stock),
                "unit": p.unit
            })

        return {
            "intent": "GET_LOW_STOCK",
            "low_stock_count": low_count,
            "low_stock_items": low_stock_items
        }

    @staticmethod
    def get_top_products(biz, entities=None):
        from .bi_engine import BusinessIntelligenceEngine
        sales_analysis = BusinessIntelligenceEngine.analyze_sales(biz)
        top_prods = sales_analysis.get('top_selling_products', [])
        
        # Fallback to active products if no sales logged yet
        if not top_prods:
            prods = Product.objects.filter(business=biz, is_active=True)[:5]
            top_prods = [{"name": p.product_name, "price": float(p.selling_price), "qty_sold": 0} for p in prods]

        return {
            "intent": "GET_TOP_PRODUCTS",
            "top_products": top_prods
        }

    @staticmethod
    def get_customer_details(biz, entities=None):
        return AIServiceExecutor.get_pending_customer_payments(biz, entities)

    @staticmethod
    def get_supplier_details(biz, entities=None):
        return AIServiceExecutor.get_pending_dealer_payments(biz, entities)

    @staticmethod
    def get_business_summary(biz, entities=None):
        from .bi_engine import BusinessIntelligenceEngine
        full_bi = BusinessIntelligenceEngine.get_full_intelligence(biz)

        today = timezone.localdate()
        sales_today = float(Invoice.objects.filter(business=biz, date=today).exclude(status='cancelled').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        exp_today = float(Expense.objects.filter(business=biz, date=today).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        net_profit_today = sales_today - exp_today

        return {
            "intent": "GET_BUSINESS_SUMMARY",
            "business_name": getattr(biz, 'name', 'Your Business') or 'Your Business',
            "sales_today": sales_today,
            "expenses_today": exp_today,
            "net_profit_today": net_profit_today,
            "business_score": full_bi.get("business_score", 100),
            "score_band": full_bi.get("score_band", "Healthy"),
            "today_actions_count": len(full_bi.get("today_actions", [])),
            "total_receivables": full_bi.get("payment_receivables", {}).get("total_receivables", 0.0),
            "low_stock_count": full_bi.get("inventory_intelligence", {}).get("low_stock_count", 0),
            "currency": getattr(biz, 'currency', 'INR') or 'INR'
        }

    @staticmethod
    def get_cashflow(biz, entities=None):
        from .bi_engine import BusinessIntelligenceEngine
        cf = BusinessIntelligenceEngine.predict_cashflow(biz)
        return {
            "intent": "GET_CASHFLOW",
            "current_liquidity": cf["current_liquidity"],
            "avg_daily_inflow": cf["avg_daily_inflow"],
            "avg_daily_outflow": cf["avg_daily_outflow"],
            "projected_7d_balance": cf["projected_7d_balance"],
            "risk_level": cf["risk_level"]
        }

    @staticmethod
    def get_sales_trend(biz, entities=None):
        from .bi_engine import BusinessIntelligenceEngine
        sales = BusinessIntelligenceEngine.analyze_sales(biz)
        return {
            "intent": "GET_SALES_TREND",
            "revenue_this_week": sales["revenue_this_week"],
            "revenue_last_week": sales["revenue_last_week"],
            "growth_pct": sales["weekly_growth_pct"],
            "average_bill_value": sales["average_bill_value"]
        }

    @staticmethod
    def get_dead_stock(biz, entities=None):
        from .bi_engine import BusinessIntelligenceEngine
        inv = BusinessIntelligenceEngine.analyze_inventory(biz)
        return {
            "intent": "GET_DEAD_STOCK",
            "dead_stock_items": inv["dead_stock_items"]
        }

    @staticmethod
    def get_stock_predictions(biz, entities=None):
        from .bi_engine import BusinessIntelligenceEngine
        inv = BusinessIntelligenceEngine.analyze_inventory(biz)
        return {
            "intent": "GET_STOCK_PREDICTION",
            "stock_predictions": inv["stock_predictions"]
        }

    @staticmethod
    def get_business_score(biz, entities=None):
        from .bi_engine import BusinessIntelligenceEngine
        score_data = BusinessIntelligenceEngine.calculate_business_score(biz)
        return {
            "intent": "GET_BUSINESS_SCORE",
            "business_score": score_data["business_score"],
            "score_band": score_data["score_band"],
            "score_breakdown": score_data["score_breakdown"]
        }

    @staticmethod
    def get_returns(biz, entities=None):
        cancelled_count = Invoice.objects.filter(business=biz, status='cancelled').count()
        return {
            "intent": "GET_RETURNS",
            "cancelled_invoices_count": cancelled_count
        }

    @classmethod
    def execute_intent(cls, intent_name, biz, entities=None):
        """Dynamic dispatch to authenticated backend function matching intent name."""
        from .intent_registry import INTENT_FUNCTION_MAP, IntentEnum
        func_name = INTENT_FUNCTION_MAP.get(intent_name)
        if func_name and hasattr(cls, func_name):
            func = getattr(cls, func_name)
            result = func(biz, entities or {})
            # Always inject business_name for the multilingual response generator
            if 'business_name' not in result:
                result['business_name'] = getattr(biz, 'name', 'Your Business') if biz else 'Your Business'
            return result
        return {
            "intent": "UNKNOWN",
            "status": "UNMAPPED_INTENT",
            "business_name": getattr(biz, 'name', 'Your Business') if biz else 'Your Business'
        }

