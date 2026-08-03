from decimal import Decimal
from django.utils import timezone
from django.db.models import Sum, Count, F

from transactions.models import Invoice, PurchaseBill, Expense
from products.models import Product
from customers.models import Customer
from suppliers.models import Supplier
from .business_health_service import BusinessHealthService
from .recommendation_engine import RecommendationEngine
from .alert_severity_engine import AlertSeverityEngine


class AIServiceExecutor:
    """
    Executes whitelisted backend functions corresponding 1:1 to intent enums.
    HARD TENANT ISOLATION: Every database query filters strictly by `business=biz`.
    DATA AVAILABILITY RULE: Checks `qs.exists()` separately from aggregation to prevent false '₹0' answers.
    """

    @staticmethod
    def get_today_profit(biz, entities=None):
        today = timezone.localdate()
        inv_qs = Invoice.objects.filter(business=biz, date=today, status='finalized')
        pb_qs = PurchaseBill.objects.filter(business=biz, date=today)
        exp_qs = Expense.objects.filter(business=biz, date=today)

        data_available = inv_qs.exists() or pb_qs.exists() or exp_qs.exists()

        if not data_available:
            return {
                "data_available": False,
                "period": "TODAY",
                "generated_at": str(timezone.now()),
                "data": {"message": "No sales, purchase, or expense entries recorded for today yet."}
            }

        sales = float(inv_qs.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        purchases = float(pb_qs.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        expenses = float(exp_qs.aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        net_profit = sales - purchases - expenses

        return {
            "data_available": True,
            "period": "TODAY",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_TODAY_PROFIT",
                "sales_today": sales,
                "purchases_today": purchases,
                "expenses_today": expenses,
                "net_profit_today": net_profit,
                "currency": getattr(biz, 'currency', 'INR') or 'INR'
            }
        }

    @staticmethod
    def get_today_sales(biz, entities=None):
        today = timezone.localdate()
        inv_qs = Invoice.objects.filter(business=biz, date=today, status='finalized')
        data_available = inv_qs.exists()

        if not data_available:
            return {
                "data_available": False,
                "period": "TODAY",
                "generated_at": str(timezone.now()),
                "data": {"message": "No sales transactions logged for today."}
            }

        sales_agg = inv_qs.aggregate(tot=Sum('total_amount'), cnt=Count('id'))
        total_sales = float(sales_agg['tot'] or Decimal('0.00'))
        count = sales_agg['cnt'] or 0

        return {
            "data_available": True,
            "period": "TODAY",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_TODAY_SALES",
                "sales_today": total_sales,
                "orders_count": count,
                "currency": getattr(biz, 'currency', 'INR') or 'INR'
            }
        }

    @staticmethod
    def get_today_expenses(biz, entities=None):
        today = timezone.localdate()
        exp_qs = Expense.objects.filter(business=biz, date=today)
        data_available = exp_qs.exists()

        if not data_available:
            return {
                "data_available": False,
                "period": "TODAY",
                "generated_at": str(timezone.now()),
                "data": {"message": "No expense entries recorded for today."}
            }

        exp_agg = exp_qs.aggregate(tot=Sum('amount'), cnt=Count('id'))
        total_exp = float(exp_agg['tot'] or Decimal('0.00'))
        count = exp_agg['cnt'] or 0

        return {
            "data_available": True,
            "period": "TODAY",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_TODAY_EXPENSES",
                "expenses_today": total_exp,
                "expense_count": count,
                "currency": getattr(biz, 'currency', 'INR') or 'INR'
            }
        }

    @staticmethod
    def get_pending_customer_payments(biz, entities=None):
        cust_qs = Customer.objects.filter(business=biz, is_active=True, opening_balance__gt=0)
        data_available = cust_qs.exists()

        if not data_available:
            return {
                "data_available": False,
                "period": "CURRENT",
                "generated_at": str(timezone.now()),
                "data": {"message": "No customer receivables outstanding."}
            }

        tot_dues = float(cust_qs.aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))
        due_custs = [{"name": c.customer_name, "phone": c.phone, "amount": float(c.opening_balance)} for c in cust_qs[:5]]

        return {
            "data_available": True,
            "period": "CURRENT",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_PENDING_CUSTOMER_PAYMENTS",
                "total_pending_dues": tot_dues,
                "due_customers_count": cust_qs.count(),
                "top_due_customers": due_custs,
                "currency": getattr(biz, 'currency', 'INR') or 'INR'
            }
        }

    @staticmethod
    def calculate_business_health_score(biz, entities=None):
        health = BusinessHealthService.calculate_business_health_score(biz)
        return {
            "data_available": True,
            "period": "CURRENT",
            "generated_at": str(timezone.now()),
            "data": {
                "result": f"Business Health Score: {health['score']}/100 ({health['grade']})",
                "evidence": health
            }
        }

    @staticmethod
    def generate_business_recommendations(biz, entities=None):
        recos = RecommendationEngine.generate_recommendations(biz)
        return {
            "data_available": True,
            "period": "CURRENT",
            "generated_at": str(timezone.now()),
            "data": {
                "result": f"Generated {len(recos)} prioritized recommendations.",
                "evidence": {"recommendations": recos}
            }
        }

    @staticmethod
    def get_business_alerts(biz, entities=None):
        alerts = AlertSeverityEngine.generate_alerts(biz)
        return {
            "data_available": True,
            "period": "CURRENT",
            "generated_at": str(timezone.now()),
            "data": {
                "result": f"Active alerts count: {len(alerts)}",
                "evidence": {"alerts": alerts}
            }
        }
