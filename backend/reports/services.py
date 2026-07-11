from decimal import Decimal
from django.db.models import Sum, Count, F, Q, Avg
from django.utils import timezone
from transactions.models import Invoice, PurchaseBill, Expense, PaymentLog
from products.models import Product, InventoryStock
from customers.models import Customer
from suppliers.models import Supplier

class ReportService:
    @staticmethod
    def get_sales_report(business, start_date=None, end_date=None):
        queryset = Invoice.objects.filter(business=business)
        if start_date:
            queryset = queryset.filter(date__gte=start_date)
        if end_date:
            queryset = queryset.filter(date__lte=end_date)
        
        totals = queryset.aggregate(
            total_sales=Sum('total_amount'),
            total_tax=Sum('tax_amount'),
            total_discount=Sum('discount'),
            invoice_count=Count('id')
        )
        return {
            "total_sales": totals["total_sales"] or Decimal('0.0000'),
            "total_tax": totals["total_tax"] or Decimal('0.0000'),
            "total_discount": totals["total_discount"] or Decimal('0.0000'),
            "invoice_count": totals["invoice_count"] or 0
        }

    @staticmethod
    def get_profit_loss(business, start_date=None, end_date=None):
        sales_q = Invoice.objects.filter(business=business)
        purch_q = PurchaseBill.objects.filter(business=business)
        exp_q = Expense.objects.filter(business=business)

        if start_date:
            sales_q = sales_q.filter(date__gte=start_date)
            purch_q = purch_q.filter(date__gte=start_date)
            exp_q = exp_q.filter(date__gte=start_date)
        if end_date:
            sales_q = sales_q.filter(date__lte=end_date)
            purch_q = purch_q.filter(date__lte=end_date)
            exp_q = exp_q.filter(date__lte=end_date)

        sales = sales_q.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')
        purch = purch_q.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')
        exp = exp_q.aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')

        gross_profit = sales - purch
        net_profit = gross_profit - exp

        return {
            "revenue": sales,
            "cost_of_goods_sold": purch,
            "expenses": exp,
            "gross_profit": gross_profit,
            "net_profit": net_profit
        }

    @staticmethod
    def get_expense_analysis(business, start_date=None, end_date=None):
        queryset = Expense.objects.filter(business=business)
        if start_date:
            queryset = queryset.filter(date__gte=start_date)
        if end_date:
            queryset = queryset.filter(date__lte=end_date)
        
        return list(queryset.values('category').annotate(
            total=Sum('amount'),
            count=Count('id')
        ).order_by('-total'))

    @staticmethod
    def get_product_performance(business):
        # Annotate selling velocity and margins
        from transactions.models import InvoiceItem
        return list(InvoiceItem.objects.filter(invoice__business=business)
            .values(sku=F('product__sku'), name=F('product__product_name'))
            .annotate(
                units_sold=Sum('qty'),
                revenue=Sum(F('qty') * F('selling_price')),
                avg_rate=Avg('selling_price')
            ).order_by('-units_sold'))

    @staticmethod
    def get_inventory_valuation(business):
        stocks = InventoryStock.objects.filter(business=business)
        total_val = Decimal('0.0000')
        total_items = Decimal('0.000')

        for item in stocks:
            total_items += item.stock_quantity
            total_val += item.stock_quantity * item.product.cost_price

        return {
            "total_items": total_items,
            "valuation": total_val
        }
