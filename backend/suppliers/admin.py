from django.contrib import admin
from .models import Supplier

@admin.register(Supplier)
class SupplierAdmin(admin.ModelAdmin):
    list_display = ("supplier_name", "phone", "email", "opening_balance", "business")
    search_fields = ("supplier_name", "phone", "email", "business__name")
    list_filter = ("business",)
