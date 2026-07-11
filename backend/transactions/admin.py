from django.contrib import admin
from .models import Invoice, InvoiceItem, PurchaseBill, PurchaseItem, Expense, PaymentLog, StockMovement, ReturnTransaction

class InvoiceItemInline(admin.TabularInline):
    model = InvoiceItem
    extra = 0

@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    list_display = ("invoice_number", "customer", "total_amount", "payment_status", "payment_mode", "date", "business")
    search_fields = ("invoice_number", "customer__customer_name", "business__name")
    list_filter = ("business", "payment_status", "payment_mode")
    inlines = [InvoiceItemInline]


class PurchaseItemInline(admin.TabularInline):
    model = PurchaseItem
    extra = 0

@admin.register(PurchaseBill)
class PurchaseBillAdmin(admin.ModelAdmin):
    list_display = ("bill_number", "supplier", "total_amount", "payment_status", "payment_mode", "date", "business")
    search_fields = ("bill_number", "supplier__supplier_name", "business__name")
    list_filter = ("business", "payment_status", "payment_mode")
    inlines = [PurchaseItemInline]


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = ("category", "amount", "payment_mode", "date", "business")
    search_fields = ("category", "description", "business__name")
    list_filter = ("business", "category")


@admin.register(PaymentLog)
class PaymentLogAdmin(admin.ModelAdmin):
    list_display = ("party_name", "type", "amount", "payment_mode", "ref_number", "date", "business")
    search_fields = ("party_name", "ref_number", "business__name")
    list_filter = ("business", "type", "payment_mode")


@admin.register(StockMovement)
class StockMovementAdmin(admin.ModelAdmin):
    list_display = ("product", "qty_changed", "movement_type", "date", "business")
    search_fields = ("product__product_name", "product__sku", "business__name")
    list_filter = ("business", "movement_type")


@admin.register(ReturnTransaction)
class ReturnTransactionAdmin(admin.ModelAdmin):
    list_display = ("product_name", "type", "qty", "refund_amount", "date", "business")
    search_fields = ("product_name", "invoice_ref", "business__name")
    list_filter = ("business", "type")
