"""VyaparBuddy — sales/models.py

Core sales + finance datasets required by Dashboard onboarding.
"""

from __future__ import annotations

from decimal import Decimal
import uuid

from django.db import models
from django.utils import timezone
from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator, MaxValueValidator


# ── Shared base model ────────────────────────────────────────────
class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Customer(TimeStampedModel):
    """Customer database for tracking receivables."""

    PAYMENT_TERMS = [
        ("cash", "Cash / Immediate"),
        ("net_7", "Net-7 Days"),
        ("net_14", "Net-14 Days"),
        ("net_30", "Net-30 Days"),
        ("advance", "Advance Payment"),
    ]

    CUSTOMER_TYPES = [
        ("retail", "Retail / Walk-in"),
        ("wholesale", "Wholesale / Trader"),
        ("online", "Online Customer"),
        ("corporate", "Corporate / Institutional"),
    ]

    business = models.ForeignKey(
        "users.BusinessProfile", on_delete=models.CASCADE, related_name="customers"
    )

    name = models.CharField(max_length=200)
    business_name = models.CharField(max_length=200, blank=True)
    customer_type = models.CharField(max_length=20, choices=CUSTOMER_TYPES, default="retail")

    phone = models.CharField(max_length=10, blank=True)
    alternate_phone = models.CharField(max_length=10, blank=True)
    email = models.EmailField(blank=True)
    gstin = models.CharField(max_length=15, blank=True)

    address = models.TextField(blank=True)
    city = models.CharField(max_length=100, blank=True)
    state = models.CharField(max_length=100, blank=True)
    pin_code = models.CharField(max_length=6, blank=True)

    credit_limit = models.DecimalField(
        max_digits=12, decimal_places=2, default=0, validators=[MinValueValidator(0)]
    )
    payment_terms = models.CharField(max_length=20, choices=PAYMENT_TERMS, default="cash")
    notes = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        unique_together = ["business", "phone"]
        ordering = ["name"]

    def __str__(self) -> str:
        if self.business_name:
            return f"{self.name} ({self.business_name})"
        return self.name


class SaleTransaction(TimeStampedModel):
    PAYMENT_MODES = [
        ("cash", "Cash"),
        ("upi", "UPI / QR"),
        ("card", "Debit / Credit Card"),
        ("cheque", "Cheque"),
        ("credit", "Credit / Pending"),
        ("neft", "NEFT / Bank Transfer"),
    ]

    business = models.ForeignKey(
        "users.BusinessProfile", on_delete=models.CASCADE, related_name="sales"
    )
    product = models.ForeignKey(
        "inventory.Product", on_delete=models.PROTECT, related_name="sales", null=True, blank=True
    )
    customer = models.ForeignKey(
        Customer, on_delete=models.SET_NULL, null=True, blank=True, related_name="sales"
    )

    product_name = models.CharField(max_length=255)
    sku = models.CharField(max_length=50, blank=True)
    category = models.CharField(max_length=50, blank=True)

    quantity = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])
    selling_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
        verbose_name="Selling Price per Unit (₹)",
    )
    cost_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
        verbose_name="Cost Price per Unit (₹)",
    )
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    gst_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    payment_mode = models.CharField(max_length=20, choices=PAYMENT_MODES, default="cash")
    invoice_ref = models.CharField(max_length=100, blank=True)
    date = models.DateField(default=timezone.now)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["-date", "-created_at"]
        indexes = [
            models.Index(fields=["business", "date"]),
            models.Index(fields=["business", "category"]),
        ]

    @property
    def revenue(self) -> Decimal:
        return (self.quantity * self.selling_price) - self.discount_amount

    @property
    def cogs(self) -> Decimal:
        return self.quantity * self.cost_price

    @property
    def gross_profit(self) -> Decimal:
        return self.revenue - self.cogs

    @property
    def gross_margin_pct(self) -> Decimal:
        if self.revenue == 0:
            return Decimal("0")
        return round((self.gross_profit / self.revenue) * 100, 2)

    def clean(self):
        if self.cost_price and self.selling_price and self.cost_price > self.selling_price:
            raise ValidationError({
                "cost_price": "Cost price is higher than selling price — verify before saving."
            })

    def save(self, *args, **kwargs):
        if self.product and not self.product_name:
            self.product_name = self.product.name
            self.sku = self.product.sku
            self.category = self.product.category
            if not self.cost_price:
                self.cost_price = self.product.purchase_price
        super().save(*args, **kwargs)


class ExpenseTransaction(TimeStampedModel):
    """Daily variable expense entries."""

    CATEGORIES = [
        ("staff_salary", "Staff Salary / Daily Wages"),
        ("transport", "Transport & Delivery"),
        ("electricity", "Electricity & Utilities"),
        ("marketing", "Marketing & Advertising"),
        ("packaging", "Packaging Materials"),
        ("maintenance", "Shop Maintenance & Repairs"),
        ("miscellaneous", "Miscellaneous"),
        ("other", "Other"),
    ]

    PAYMENT_MODES = [
        ("cash", "Cash"),
        ("upi", "UPI"),
        ("card", "Card"),
        ("cheque", "Cheque"),
        ("neft", "NEFT / Bank Transfer"),
    ]

    business = models.ForeignKey(
        "users.BusinessProfile", on_delete=models.CASCADE, related_name="expenses"
    )

    date = models.DateField(default=timezone.now)
    category = models.CharField(max_length=30, choices=CATEGORIES)
    amount = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(Decimal("0.01"))])
    description = models.TextField(blank=True)
    vendor = models.CharField(max_length=200, blank=True, verbose_name="Paid To / Vendor")
    receipt_no = models.CharField(max_length=100, blank=True, verbose_name="Receipt / Bill Number")
    payment_mode = models.CharField(max_length=20, choices=PAYMENT_MODES, default="cash")
    is_recurring = models.BooleanField(default=False)

    class Meta:
        ordering = ["-date", "-created_at"]
        indexes = [
            models.Index(fields=["business", "date"]),
            models.Index(fields=["business", "category"]),
        ]

    def __str__(self) -> str:
        return f"{self.date} | {self.get_category_display()} | ₹{self.amount}"


class FixedMonthlyExpense(TimeStampedModel):
    """Recurring fixed costs set once per month."""

    business = models.ForeignKey(
        "users.BusinessProfile", on_delete=models.CASCADE, related_name="fixed_expenses"
    )
    month = models.CharField(max_length=7, help_text="Format: YYYY-MM")

    rent = models.DecimalField(max_digits=12, decimal_places=2, default=0, validators=[MinValueValidator(0)])
    total_salary = models.DecimalField(max_digits=12, decimal_places=2, default=0, validators=[MinValueValidator(0)])
    loan_emi = models.DecimalField(max_digits=12, decimal_places=2, default=0, validators=[MinValueValidator(0)])
    insurance = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    internet_phone = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    other_fixed = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    notes = models.TextField(blank=True)

    class Meta:
        unique_together = ["business", "month"]
        ordering = ["-month"]

    @property
    def total(self) -> Decimal:
        return self.rent + self.total_salary + self.loan_emi + self.insurance + self.internet_phone + self.other_fixed

    def clean(self):
        import re
        if not re.match(r"^\d{4}-(0[1-9]|1[0-2])$", self.month):
            raise ValidationError({"month": "Month must be in YYYY-MM format e.g. 2026-07"})


class Employee(TimeStampedModel):
    """Employees roster captured during Dashboard onboarding."""

    business = models.ForeignKey(
        "users.BusinessProfile", on_delete=models.CASCADE, related_name="employees"
    )

    name = models.CharField(max_length=200)
    role = models.CharField(max_length=150, blank=True)
    salary = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(0)], default=0)
    joining_date = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.name} ({self.role})" if self.role else self.name


class PaymentRecord(TimeStampedModel):
    """Tracks both receivable and payable amounts."""

    PAYMENT_TYPES = [
        ("receivable", "Customer Owes You (Receivable)"),
        ("payable", "You Owe Supplier (Payable)"),
    ]

    PAYMENT_MODES = [
        ("cash", "Cash"),
        ("upi", "UPI"),
        ("card", "Card"),
        ("cheque", "Cheque"),
        ("neft", "NEFT / Bank Transfer"),
        ("pending", "Pending — Mode TBD"),
    ]

    business = models.ForeignKey(
        "users.BusinessProfile", on_delete=models.CASCADE, related_name="payment_records"
    )

    customer = models.ForeignKey("sales.Customer", on_delete=models.SET_NULL, null=True, blank=True, related_name="payment_records")
    supplier = models.ForeignKey("inventory.Supplier", on_delete=models.SET_NULL, null=True, blank=True, related_name="payment_records")

    type = models.CharField(max_length=20, choices=PAYMENT_TYPES)
    party_name = models.CharField(max_length=200)
    amount = models.DecimalField(max_digits=14, decimal_places=2, validators=[MinValueValidator(Decimal("0.01"))])
    date = models.DateField(default=timezone.now)
    due_date = models.DateField(null=True, blank=True)

    payment_mode = models.CharField(max_length=20, choices=PAYMENT_MODES, default="pending")
    is_settled = models.BooleanField(default=False)
    settled_date = models.DateField(null=True, blank=True)
    settled_amount = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)

    invoice_ref = models.CharField(max_length=100, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["is_settled", "-date"]
        indexes = [
            models.Index(fields=["business", "type", "is_settled"]),
            models.Index(fields=["business", "due_date"]),
        ]

    @property
    def days_overdue(self) -> int:
        if self.is_settled or not self.due_date:
            return 0
        return max(0, (timezone.now().date() - self.due_date).days)

    @property
    def aging_bucket(self) -> str:
        d = self.days_overdue
        if d == 0:
            return "current"
        if d <= 7:
            return "1_7_days"
        if d <= 14:
            return "8_14_days"
        if d <= 30:
            return "15_30_days"
        return "30_plus_days"

    @property
    def balance_due(self) -> Decimal:
        if self.is_settled:
            return Decimal("0")
        return self.amount - (self.settled_amount or Decimal("0"))


class MonthlyTarget(TimeStampedModel):
    business = models.ForeignKey(
        "users.BusinessProfile", on_delete=models.CASCADE, related_name="monthly_targets"
    )
    month = models.CharField(max_length=7, help_text="Format: YYYY-MM")

    revenue_target = models.DecimalField(max_digits=14, decimal_places=2, default=0, validators=[MinValueValidator(0)])
    profit_target = models.DecimalField(max_digits=14, decimal_places=2, default=0, validators=[MinValueValidator(0)])
    gross_margin_target = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
        verbose_name="Gross Margin Target (%)",
    )

    orders_target = models.PositiveIntegerField(default=0)
    new_customers_target = models.PositiveIntegerField(default=0)
    repeat_rate_target = models.DecimalField(max_digits=5, decimal_places=2, default=0, validators=[MinValueValidator(0), MaxValueValidator(100)], verbose_name="Repeat Customer Rate Target (%)")
    collection_target = models.DecimalField(max_digits=14, decimal_places=2, default=0)

    strategy_notes = models.TextField(blank=True)

    class Meta:
        unique_together = ["business", "month"]
        ordering = ["-month"]

    def clean(self):
        import re
        if not re.match(r"^\d{4}-(0[1-9]|1[0-2])$", self.month):
            raise ValidationError({"month": "Month must be in YYYY-MM format e.g. 2026-07"})

    def __str__(self) -> str:
        return f"{self.business.name} | Targets | {self.month}"


# ── Signals: optional stock sync (only if inventory models exist) ─────────
from django.db.models.signals import post_save
from django.dispatch import receiver


@receiver(post_save, sender=SaleTransaction)
def deduct_stock_on_sale(sender, instance, created, **kwargs):
    if created and instance.product_id:
        # NOTE: assumes Product.current_stock exists
        from inventory.models import Product

        Product.objects.filter(pk=instance.product_id).update(
            current_stock=models.F("current_stock") - instance.quantity
        )

