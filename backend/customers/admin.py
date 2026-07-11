from django.contrib import admin
from .models import Customer, CustomerSegment

@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = ("customer_name", "phone", "email", "credit_limit", "opening_balance", "business")
    search_fields = ("customer_name", "phone", "email", "business__name")
    list_filter = ("business",)


@admin.register(CustomerSegment)
class CustomerSegmentAdmin(admin.ModelAdmin):
    list_display = ("customer", "segment", "calculated_date", "recency_days", "frequency_count", "monetary_value")
    search_fields = ("customer__customer_name", "segment")
    list_filter = ("segment", "calculated_date")
