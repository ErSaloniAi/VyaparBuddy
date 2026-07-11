from django.contrib import admin
from .models import Category, Brand, Product, InventoryStock

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "business", "created_at")
    search_fields = ("name", "business__name")
    list_filter = ("business",)


@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ("name", "business", "created_at")
    search_fields = ("name", "business__name")
    list_filter = ("business",)


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("product_name", "sku", "business", "category", "brand", "selling_price", "cost_price")
    search_fields = ("product_name", "sku", "barcode", "business__name")
    list_filter = ("business", "category", "brand")
    ordering = ["product_name"]


@admin.register(InventoryStock)
class InventoryStockAdmin(admin.ModelAdmin):
    list_display = ("product", "stock_quantity", "updated_at")
    search_fields = ("product__product_name", "product__sku")
    list_filter = ("business",)
