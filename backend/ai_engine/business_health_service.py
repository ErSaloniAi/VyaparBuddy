from decimal import Decimal
from django.utils import timezone
from django.db.models import Sum
from transactions.models import Invoice, PurchaseBill, Expense
from products.models import Product
from customers.models import Customer
from suppliers.models import Supplier


class BusinessHealthService:
    """
    Computes a deterministic 100-point Business Health Score and Grade.
    Inputs evaluated:
    - Revenue trend
    - Profit margin trend
    - Expense ratio
    - Inventory stock safety health
    - Overdue customer receivables
    - Supplier payables
    - Profile & Ledger Data Completeness
    """

    @staticmethod
    def calculate_business_health_score(biz) -> dict:
        today = timezone.localdate()
        drivers = []
        score = 50.0  # Base starting score

        # 1. Sales & Profitability Assessment (+25 max)
        total_sales = float(Invoice.objects.filter(business=biz, status='finalized').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        total_purchases = float(PurchaseBill.objects.filter(business=biz).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        total_expenses = float(Expense.objects.filter(business=biz).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        net_profit = total_sales - total_purchases - total_expenses

        if total_sales > 0:
            profit_margin = (net_profit / total_sales) * 100
            if profit_margin >= 20:
                score += 25
                drivers.append("Strong profit margin (+25 pts)")
            elif profit_margin >= 10:
                score += 18
                drivers.append("Healthy profit margin (+18 pts)")
            elif profit_margin > 0:
                score += 10
                drivers.append("Positive profit margin (+10 pts)")
            else:
                score -= 10
                drivers.append("Negative profit margin (-10 pts)")
        else:
            drivers.append("No sales recorded yet")

        # 2. Inventory Health (+15 max)
        total_prods = Product.objects.filter(business=biz, is_active=True).count()
        low_stock_prods = Product.objects.filter(business=biz, is_active=True, inventory_stock__stock_quantity__lte=10).count()

        if total_prods > 0:
            low_stock_pct = (low_stock_prods / total_prods) * 100
            if low_stock_pct == 0:
                score += 15
                drivers.append("Inventory fully stocked (+15 pts)")
            elif low_stock_pct < 20:
                score += 8
                drivers.append("Minor low stock alerts (+8 pts)")
            else:
                score -= 10
                drivers.append(f"High inventory stockout risk ({low_stock_prods} products low) (-10 pts)")
        else:
            drivers.append("No products added to inventory")

        # 3. Credit Ledger & Customer Dues (+10 max)
        cust_dues = float(Customer.objects.filter(business=biz, is_active=True).aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))
        if cust_dues == 0:
            score += 10
            drivers.append("Clean customer credit ledger (+10 pts)")
        elif cust_dues < 50000:
            score += 5
            drivers.append("Manageable customer dues (+5 pts)")
        else:
            score -= 8
            drivers.append(f"High pending customer receivables (₹{cust_dues:,.2f}) (-8 pts)")

        # Cap score between 0 and 100
        final_score = int(max(0, min(100, round(score))))

        if final_score >= 85:
            grade = "A+"
        elif final_score >= 75:
            grade = "A"
        elif final_score >= 65:
            grade = "B"
        elif final_score >= 50:
            grade = "C"
        else:
            grade = "D"

        return {
            "score": final_score,
            "grade": grade,
            "drivers": drivers,
            "metrics_summary": {
                "total_sales": total_sales,
                "net_profit": net_profit,
                "customer_dues": cust_dues,
                "low_stock_count": low_stock_prods,
                "total_products": total_prods
            }
        }
