from django.db import models
from users.models import TenantScopedModel
from products.models import Product


class DailyBusinessEntry(TenantScopedModel):
    STATUS_CHOICES = [
        ('NOT_STARTED', 'Not Started'),
        ('IN_PROGRESS', 'In Progress'),
        ('PARTIALLY_COMPLETED', 'Partially Completed'),
        ('COMPLETED', 'Completed'),
    ]

    SECTION_STATUS_CHOICES = [
        ('NOT_STARTED', 'Not Started'),
        ('COMPLETED', 'Completed'),
        ('NO_ACTIVITY', 'No Activity Today'),
    ]

    local_date = models.DateField(db_index=True)
    sales_status = models.CharField(max_length=20, choices=SECTION_STATUS_CHOICES, default='NOT_STARTED')
    expense_status = models.CharField(max_length=20, choices=SECTION_STATUS_CHOICES, default='NOT_STARTED')
    inventory_status = models.CharField(max_length=20, choices=SECTION_STATUS_CHOICES, default='NOT_STARTED')
    payment_status = models.CharField(max_length=20, choices=SECTION_STATUS_CHOICES, default='NOT_STARTED')
    overall_status = models.CharField(max_length=25, choices=STATUS_CHOICES, default='NOT_STARTED')
    last_updated = models.DateTimeField(auto_now=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-local_date"]
        unique_together = ("business", "local_date")

    def __str__(self):
        return f"{self.business.name} - {self.local_date} ({self.overall_status})"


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

    report_type = models.CharField(max_length=20, choices=REPORT_TYPES, default='daily')
    pdf_path = models.CharField(max_length=500, blank=True)
    generated_date = models.DateField(auto_now_add=True, db_index=True)

    # Immutable Historical Fields
    report_date = models.DateField(null=True, blank=True, db_index=True)
    period_start = models.DateField(null=True, blank=True, db_index=True)
    period_end = models.DateField(null=True, blank=True, db_index=True)
    language_used = models.CharField(max_length=10, default='en')
    currency = models.CharField(max_length=10, default='INR')
    revenue = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    expenses = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    net_profit = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    orders_count = models.IntegerField(default=0)
    health_score = models.IntegerField(default=100)
    ai_summary = models.TextField(blank=True)
    insights = models.JSONField(default=list, blank=True)
    risks = models.JSONField(default=list, blank=True)
    recommendations = models.JSONField(default=list, blank=True)
    next_actions = models.JSONField(default=list, blank=True)
    missing_data = models.JSONField(default=list, blank=True)
    html_content = models.TextField(blank=True)
    email_status = models.CharField(max_length=20, default='PENDING')

    class Meta:
        ordering = ["-created_at"]
        unique_together = ("business", "report_type", "period_start", "period_end")

    def __str__(self):
        return f"{self.report_type} ({self.language_used}) - {self.period_start or self.report_date} to {self.period_end or self.report_date}"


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
        ('PENDING', 'Pending'),
        ('PROCESSING', 'Processing Lock'),
        ('SENT', 'Sent'),
        ('FAILED', 'Failed'),
        ('RETRYING', 'Retrying'),
    ]

    local_date = models.DateField(db_index=True, null=True, blank=True)
    email_type = models.CharField(max_length=50)  # e.g., DAILY_INITIAL_REMINDER, DAILY_FOLLOW_UP_REMINDER, DAILY_REPORT, WEEKLY_REPORT, MONTHLY_REPORT
    recipient_email = models.EmailField()
    status = models.CharField(max_length=20, choices=EMAIL_STATUS_CHOICES, default='PENDING')
    attempt_count = models.IntegerField(default=0)
    locked_at = models.DateTimeField(null=True, blank=True)
    sent_time = models.DateTimeField(null=True, blank=True)
    failed_at = models.DateTimeField(null=True, blank=True)
    last_error = models.TextField(blank=True)
    next_retry_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        unique_together = ("business", "local_date", "email_type")

    def __str__(self):
        return f"{self.email_type} to {self.recipient_email} for {self.local_date} ({self.status})"


class AIChatLog(TenantScopedModel):
    user_question = models.TextField()
    ai_response = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-timestamp"]

    def __str__(self):
        return f"AI Query at {self.timestamp}"
