from decimal import Decimal
from django.utils import timezone
from django.db.models import Sum, F
from products.models import Product
from customers.models import Customer
from suppliers.models import Supplier


class RecommendationEngine:
    """
    Generates actionable business recommendations ranked by priority.
    Priorities: critical > high > medium > low.
    """

    PRIORITY_WEIGHTS = {"critical": 4, "high": 3, "medium": 2, "low": 1}

    @classmethod
    def generate_recommendations(cls, biz) -> list:
        recos = []

        # 1. Stockout & Inventory Recommendations
        low_stock_qs = Product.objects.filter(business=biz, is_active=True, inventory_stock__stock_quantity__lte=F('min_stock'))
        low_count = low_stock_qs.count()

        if low_count > 0:
            top_low = list(low_stock_qs.values_list('product_name', flat=True)[:3])
            recos.append({
                "priority": "critical",
                "reason": f"{low_count} products have dropped below safety inventory thresholds.",
                "action": f"Place urgent reorders for fast-moving stock ({', '.join(top_low)}) to prevent stockout losses.",
                "evidence": {"low_stock_count": low_count, "products": top_low}
            })

        # 2. Customer Credit Collections
        due_custs = Customer.objects.filter(business=biz, is_active=True, opening_balance__gt=0)
        tot_dues = float(due_custs.aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))

        if tot_dues > 0:
            recos.append({
                "priority": "critical" if tot_dues >= 50000 else "high",
                "reason": f"Pending customer receivables amount to ₹{tot_dues:,.2f} across {due_custs.count()} accounts.",
                "action": "Send automated WhatsApp collection reminders with invoice payment links to speed up cash recovery.",
                "evidence": {"total_pending_dues": tot_dues, "due_customers_count": due_custs.count()}
            })

        # 3. Default General Business Optimization
        if not recos:
            recos.append({
                "priority": "low",
                "reason": "All inventory levels and customer ledger balances are operating within optimal parameters.",
                "action": "Log today's transactions regularly to enable predictive demand forecasting.",
                "evidence": {"status": "normal_operations"}
            })

        recos.sort(key=lambda x: cls.PRIORITY_WEIGHTS.get(x["priority"], 0), reverse=True)
        return recos
