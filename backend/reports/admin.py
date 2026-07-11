from django.contrib import admin
from .models import DailyBusinessSnapshot, InventorySnapshot, ProductPriceHistory

@admin.register(DailyBusinessSnapshot)
class DailyBusinessSnapshotAdmin(admin.ModelAdmin):
    list_display = ("business", "date", "total_sales", "total_purchases", "total_expenses", "health_score")
    search_fields = ("business__name",)
    list_filter = ("date",)


@admin.register(InventorySnapshot)
class InventorySnapshotAdmin(admin.ModelAdmin):
    list_display = ("product", "date", "stock_quantity", "business")
    search_fields = ("product__product_name", "product__sku")
    list_filter = ("date",)


@admin.register(ProductPriceHistory)
class ProductPriceHistoryAdmin(admin.ModelAdmin):
    list_display = ("product", "changed_at", "old_cost_price", "new_cost_price", "old_selling_price", "new_selling_price")
    search_fields = ("product__product_name", "product__sku")
    list_filter = ("changed_at",)
