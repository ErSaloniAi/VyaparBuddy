"""VyaparBuddy — inventory/models.py

Inventory + procurement datasets.
These models are required by the frontend onboarding flow
(DashboardPage.jsx) to create product catalog and later stock/P&L.
"""

from __future__ import annotations

from decimal import Decimal

from django.db import models
from django.db.models import F
from django.db.models.signals import post_save
from django.dispatch import receiver


# ── Shared base model ────────────────────────────────────────────
class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Supplier(TimeStampedModel):
    PAYMENT_TERMS = [
        ("advance", "100% Advance"),
        ("net_7", "Net-7 Days"),
        ("net_14", "Net-14 Days"),
        ("net_30", "Net-30 Days"),
        ("cod", "Cash on Delivery"),
    ]

    # Workspace
    business = models.ForeignKey("users.BusinessProfile", on_delete=models.CASCADE, related_name="suppliers")

    # Identity
    name = models.CharField(max_length=200)
    contact_person = models.CharField(max_length=150, blank=True)

    # Contact
    phone = models.CharField(max_length=10)
    alternate_phone = models.CharField(max_length=10, blank=True)
    email = models.EmailField(blank=True)
    gstin = models.CharField(max_length=15, blank=True)

    # Location
    address = models.TextField(blank=True)
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100, default="Gujarat")
    market_hub = models.CharField(max_length=200, blank=True)

    # Commercial
    payment_terms = models.CharField(max_length=20, choices=PAYMENT_TERMS, default="net_14")
    min_order_value = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    lead_time_days = models.PositiveIntegerField(default=2)
    credit_limit = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    categories_supplied = models.JSONField(default=list, blank=True)
    notes = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        unique_together = ["business", "name"]
        ordering = ["name"]

    def __str__(self) -> str:
        return f"{self.name}, {self.city}"

    @property
    def full_location(self) -> str:
        return f"{self.market_hub or self.address}, {self.city}, {self.state}"


class Product(TimeStampedModel):
    CATEGORIES = [
        ("sarees", "Sarees"),
        ("kurtis", "Kurtis"),
        ("lehengas", "Lehengas"),
        ("dupattas", "Dupattas"),
        ("ethnic_dresses", "Ethnic Dresses"),
        ("western_wear", "Western Wear"),
        ("accessories", "Accessories"),
        ("other", "Other"),
    ]

    GST_RATES = [
        (Decimal("0"), "0% GST"),
        (Decimal("5"), "5% GST"),
        (Decimal("12"), "12% GST"),
        (Decimal("18"), "18% GST"),
        (Decimal("28"), "28% GST"),
    ]

    UNITS = [
        ("pcs", "Pieces"),
        ("meters", "Meters"),
        ("kg", "Kilograms"),
        ("dozen", "Dozen"),
        ("box", "Box"),
        ("set", "Set"),
    ]

    business = models.ForeignKey("users.BusinessProfile", on_delete=models.CASCADE, related_name="products")
    primary_supplier = models.ForeignKey(
        Supplier,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="products",
    )

    # Identity
    name = models.CharField(max_length=255)
    sku = models.CharField(max_length=50, verbose_name="SKU / Item Code")
    category = models.CharField(max_length=30, choices=CATEGORIES, default="other")
    description = models.TextField(blank=True)
    hsn_code = models.CharField(max_length=10, blank=True)

    # Pricing
    purchase_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    selling_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    mrp = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    gst_rate = models.DecimalField(max_digits=4, decimal_places=1, choices=GST_RATES, default=Decimal("5"))

    # Inventory
    current_stock = models.IntegerField(default=0)
    reorder_level = models.IntegerField(default=10)
    unit = models.CharField(max_length=10, choices=UNITS, default="pcs")
    image = models.ImageField(upload_to="products/", null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        unique_together = ["business", "sku"]
        ordering = ["category", "name"]

    def __str__(self) -> str:
        return f"{self.name} ({self.sku})"

    @property
    def gross_margin(self) -> Decimal:
        return self.selling_price - self.purchase_price

    @property
    def gross_margin_pct(self) -> Decimal:
        if not self.selling_price:
            return Decimal("0")
        return round((self.gross_margin / self.selling_price) * 100, 2)

    @property
    def stock_status(self) -> str:
        if self.current_stock <= 0:
            return "out_of_stock"
        if self.current_stock <= self.reorder_level:
            return "low_stock"
        if self.current_stock <= self.reorder_level * 2:
            return "reorder_soon"
        return "sufficient"

    @property
    def is_low_stock(self) -> bool:
        return self.current_stock <= self.reorder_level


class StockPurchase(TimeStampedModel):
    PAYMENT_MODES = [
        ("cash", "Cash"),
        ("cheque", "Cheque"),
        ("neft", "NEFT / Bank Transfer"),
        ("upi", "UPI"),
        ("credit", "Supplier Credit"),
    ]

    business = models.ForeignKey("users.BusinessProfile", on_delete=models.CASCADE, related_name="purchases")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="purchases", null=True, blank=True)
    supplier = models.ForeignKey(Supplier, on_delete=models.SET_NULL, null=True, blank=True, related_name="purchases")

    # Snapshot
    product_name = models.CharField(max_length=255)
    sku = models.CharField(max_length=50, blank=True)
    supplier_name = models.CharField(max_length=200, blank=True)

    # Quantity & pricing
    quantity = models.PositiveIntegerField(default=1)
    rate_per_unit = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    transport_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    gst_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)

    # Payment
    payment_mode = models.CharField(max_length=20, choices=PAYMENT_MODES, default="cheque")
    invoice_no = models.CharField(max_length=100, blank=True)

    date = models.DateField(auto_now_add=True)
    expected_delivery = models.DateField(null=True, blank=True)
    is_received = models.BooleanField(default=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["-date", "-created_at"]
        indexes = [
            models.Index(fields=["business", "date"]),
            models.Index(fields=["business", "supplier"]),
        ]

    def __str__(self) -> str:
        return f"{self.date} | {self.product_name} x{self.quantity} from {self.supplier_name}"

    @property
    def calculated_total(self) -> Decimal:
        return (self.quantity * self.rate_per_unit) + self.transport_cost + self.gst_amount

    def save(self, *args, **kwargs):
        if self.product and not self.product_name:
            self.product_name = self.product.name
            self.sku = self.product.sku
        if self.supplier and not self.supplier_name:
            self.supplier_name = str(self.supplier)
        super().save(*args, **kwargs)


@receiver(post_save, sender=StockPurchase)
def update_stock_on_purchase(sender, instance: StockPurchase, created: bool, **kwargs):
    """
    When a new stock purchase is created and marked as received,
    update the associated product's current stock level.
    """
    if created and instance.is_received and instance.product:
        # Use F() expression to avoid race conditions
        Product.objects.filter(pk=instance.product.pk).update(
            current_stock=F("current_stock") + instance.quantity
        )
        # To reflect the change on the instance if needed later in the same request cycle
        instance.product.refresh_from_db(fields=["current_stock"])
