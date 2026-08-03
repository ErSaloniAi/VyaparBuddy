from decimal import Decimal
from django.utils import timezone
from django.db.models import Sum, F
from products.models import Product
from customers.models import Customer
from suppliers.models import Supplier


class AlertSeverityEngine:
    """
    Shared Alert Severity Framework consumed by Dashboard, AI Assistant, and Notifications.
    Categorizes alerts into CRITICAL, HIGH, MEDIUM, and LOW severity ranks.
    """

    SEVERITY_WEIGHTS = {
        "critical": 4,
        "high": 3,
        "medium": 2,
        "low": 1
    }

    @classmethod
    def generate_alerts(cls, biz) -> list:
        alerts = []

        # 1. Check Low & Out-of-Stock Risk
        products_qs = Product.objects.filter(business=biz, is_active=True)
        out_of_stock = products_qs.filter(inventory_stock__stock_quantity=0)
        out_count = out_of_stock.count()

        if out_count > 0:
            out_items = [p.product_name for p in out_of_stock[:3]]
            alerts.append({
                "severity": "critical",
                "title": "Severe Stockout Alert",
                "message": f"{out_count} products are completely out of stock ({', '.join(out_items)}). Reorder immediately to avoid lost sales.",
                "evidence": {"out_of_stock_count": out_count, "items": out_items}
            })

        low_stock = products_qs.filter(inventory_stock__stock_quantity__gt=0, inventory_stock__stock_quantity__lte=F('min_stock'))
        low_count = low_stock.count()

        if low_count > 0:
            low_items = [p.product_name for p in low_stock[:3]]
            alerts.append({
                "severity": "high",
                "title": "Low Stock Warning",
                "message": f"{low_count} products are running below safety stock margins ({', '.join(low_items)}).",
                "evidence": {"low_stock_count": low_count, "items": low_items}
            })

        # 2. Check Overdue Customer Receivables
        due_custs = Customer.objects.filter(business=biz, is_active=True, opening_balance__gt=0)
        tot_dues = float(due_custs.aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))

        if tot_dues >= 50000:
            alerts.append({
                "severity": "critical",
                "title": "High Overdue Customer Receivables",
                "message": f"Outstanding customer dues have reached ₹{tot_dues:,.2f} across {due_custs.count()} customer accounts.",
                "evidence": {"total_dues": tot_dues, "customer_count": due_custs.count()}
            })
        elif tot_dues > 0:
            alerts.append({
                "severity": "medium",
                "title": "Pending Customer Dues",
                "message": f"₹{tot_dues:,.2f} in pending customer dues awaiting collection.",
                "evidence": {"total_dues": tot_dues, "customer_count": due_custs.count()}
            })

        # 3. Check Supplier Payables
        supp_dues = float(Supplier.objects.filter(business=biz, is_active=True).aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))
        if supp_dues >= 50000:
            alerts.append({
                "severity": "high",
                "title": "Large Supplier Payables Due",
                "message": f"Total supplier payables stand at ₹{supp_dues:,.2f}.",
                "evidence": {"total_supplier_payables": supp_dues}
            })

        # Sort alerts in descending order of severity
        alerts.sort(key=lambda x: cls.SEVERITY_WEIGHTS.get(x["severity"], 0), reverse=True)
        return alerts
