from django.db import models
from users.models import TenantScopedModel
from products.models import Product

class DailyBusinessSnapshot(TenantScopedModel):
    date = models.DateField(auto_now_add=True, db_index=True)
    total_sales = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    total_purchases = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    total_expenses = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    total_collections = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    total_payouts = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    health_score = models.IntegerField(default=100)

    class Meta:
        ordering = ["-date"]
        unique_together = ("business", "date")

    def __str__(self):
        return f"{self.business.name} - {self.date}"


class InventorySnapshot(TenantScopedModel):
    date = models.DateField(auto_now_add=True, db_index=True)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="inventory_snapshots")
    stock_quantity = models.DecimalField(max_digits=12, decimal_places=3)

    class Meta:
        ordering = ["-date"]
        unique_together = ("business", "date", "product")

    def __str__(self):
        return f"{self.product.product_name} - {self.date}: {self.stock_quantity}"


class ProductPriceHistory(models.Model):
    # This acts as a child log table to Product
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="price_history")
    changed_at = models.DateTimeField(auto_now_add=True)
    old_cost_price = models.DecimalField(max_digits=15, decimal_places=4, null=True, blank=True)
    new_cost_price = models.DecimalField(max_digits=15, decimal_places=4)
    old_selling_price = models.DecimalField(max_digits=15, decimal_places=4, null=True, blank=True)
    new_selling_price = models.DecimalField(max_digits=15, decimal_places=4)

    class Meta:
        ordering = ["-changed_at"]

    def __str__(self):
        return f"{self.product.product_name} Price Log at {self.changed_at}"


class ReportFile(TenantScopedModel):
    REPORT_TYPES = [
        ('daily', 'Daily Operations Report'),
        ('weekly', 'Weekly P&L Digest'),
        ('monthly', 'Monthly Financial Statement'),
    ]

    report_type = models.CharField(max_length=20, choices=REPORT_TYPES)
    pdf_path = models.CharField(max_length=500)
    generated_date = models.DateField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.report_type} - {self.generated_date}"


class Notification(TenantScopedModel):
    NOTIFICATION_TYPES = [
        ('info', 'Information'),
        ('warning', 'Warning'),
        ('critical', 'Critical Alert'),
    ]

    notification_type = models.CharField(max_length=20, choices=NOTIFICATION_TYPES, default='info')
    title = models.CharField(max_length=200)
    message = models.TextField()
    read_status = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["business", "read_status"]),
        ]

    def __str__(self):
        return self.title


class EmailAutomationTrack(TenantScopedModel):
    EMAIL_STATUS_CHOICES = [
        ('queued', 'Queued'),
        ('sent', 'Sent'),
        ('failed', 'Failed'),
    ]

    email_type = models.CharField(max_length=50)  # e.g., daily_reminder, weekly_report
    recipient_email = models.EmailField()
    status = models.CharField(max_length=20, choices=EMAIL_STATUS_CHOICES, default='queued')
    sent_time = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.email_type} to {self.recipient_email} ({self.status})"


class AIChatLog(TenantScopedModel):
    user_question = models.TextField()
    ai_response = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-timestamp"]

    def __str__(self):
        return f"AI Query at {self.timestamp}"
