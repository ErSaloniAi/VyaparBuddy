from decimal import Decimal
from django.utils import timezone
from django.db import models
from django.db.models import Sum, Count, F
from transactions.models import Invoice, PurchaseBill, Expense, PaymentLog
from products.models import Product, InventoryStock

class DashboardService:
    @staticmethod
    def get_today_kpis(business):
        today = timezone.localdate()
        
        # 🧾 Today's Sales
        sales_today = Invoice.objects.filter(business=business, date=today).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')
        
        # 🛒 Today's Purchases
        purch_today = PurchaseBill.objects.filter(business=business, date=today).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')
        
        # 💸 Today's Expenses
        exp_today = Expense.objects.filter(business=business, date=today).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')
        
        # 💰 Today's Collections
        col_today = PaymentLog.objects.filter(business=business, date=today, type='payment_in').aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')
        
        # 💳 Today's Payouts
        pay_today = PaymentLog.objects.filter(business=business, date=today, type='payment_out').aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')

        # 💵 Net Cash Flow = Sales + Collections - Purchases - Expenses - Payouts
        net_cash_flow = sales_today + col_today - purch_today - exp_today - pay_today

        # 📦 Low Stock Count
        low_stock_count = Product.objects.filter(
            business=business,
            inventory_stock__stock_quantity__lte=F('min_stock')
        ).count()

        return {
            "sales_today": sales_today,
            "purchases_today": purch_today,
            "expenses_today": exp_today,
            "net_cash_flow": net_cash_flow,
            "low_stock_count": low_stock_count
        }
