import uuid
from decimal import Decimal
from django.utils import timezone
from django.db import models
from django.core.validators import MinValueValidator
from users.models import TenantScopedModel
from customers.models import Customer
from suppliers.models import Supplier
from products.models import Product

class Invoice(TenantScopedModel):
    PAYMENT_STATUS_CHOICES = [
        ('paid', 'Fully Paid'),
        ('partial', 'Partially Paid'),
        ('unpaid', 'Unpaid / Credit'),
    ]
    PAYMENT_MODE_CHOICES = [
        ('cash', 'Cash'),
        ('upi', 'UPI / QR'),
        ('bank', 'Bank Transfer'),
    ]
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('finalized', 'Finalized'),
        ('cancelled', 'Cancelled'),
    ]

    customer = models.ForeignKey(Customer, on_delete=models.SET_NULL, null=True, blank=True, related_name="invoices")
    invoice_number = models.CharField(max_length=50)
    date = models.DateField(default=timezone.localdate, db_index=True)
    total_amount = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000, validators=[MinValueValidator(0)])
    discount = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000, validators=[MinValueValidator(0)])
    tax_amount = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000, validators=[MinValueValidator(0)])
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default='paid')
    payment_mode = models.CharField(max_length=20, choices=PAYMENT_MODE_CHOICES, default='cash')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='finalized')

    class Meta:
        ordering = ["-created_at"]
        unique_together = ("business", "invoice_number")
        indexes = [
            models.Index(fields=["business", "created_at"]),
            models.Index(fields=["business", "status"]),
            models.Index(fields=["business", "invoice_number"]),
        ]

    def __str__(self):
        return f"{self.invoice_number} - {self.total_amount}"


class InvoiceItem(TenantScopedModel):
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="invoice_items")
    qty = models.DecimalField(max_digits=12, decimal_places=3, validators=[MinValueValidator(Decimal('0.001'))])
    selling_price = models.DecimalField(max_digits=15, decimal_places=4, validators=[MinValueValidator(0)])
    discount = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000, validators=[MinValueValidator(0)])
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=18.00)
    taxable_amount = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    cgst = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    sgst = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    igst = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return f"{self.product.product_name} x {self.qty}"


class CreditNote(TenantScopedModel):
    invoice = models.ForeignKey(Invoice, on_delete=models.PROTECT, related_name="credit_notes")
    credit_note_number = models.CharField(max_length=50)
    amount = models.DecimalField(max_digits=15, decimal_places=4, validators=[MinValueValidator(Decimal('0.01'))])
    reason = models.TextField(blank=True)

    class Meta:
        ordering = ["-created_at"]
        unique_together = ("business", "credit_note_number")

    def __str__(self):
        return f"CN-{self.credit_note_number} for {self.invoice.invoice_number}"


class DebitNote(TenantScopedModel):
    invoice = models.ForeignKey(Invoice, on_delete=models.PROTECT, related_name="debit_notes")
    debit_note_number = models.CharField(max_length=50)
    amount = models.DecimalField(max_digits=15, decimal_places=4, validators=[MinValueValidator(Decimal('0.01'))])
    reason = models.TextField(blank=True)

    class Meta:
        ordering = ["-created_at"]
        unique_together = ("business", "debit_note_number")

    def __str__(self):
        return f"DN-{self.debit_note_number} for {self.invoice.invoice_number}"


class PurchaseBill(TenantScopedModel):
    PAYMENT_STATUS_CHOICES = [
        ('paid', 'Fully Paid'),
        ('partial', 'Partially Paid'),
        ('unpaid', 'Unpaid'),
    ]
    PAYMENT_MODE_CHOICES = [
        ('bank', 'Bank Transfer'),
        ('cash', 'Cash'),
        ('upi', 'UPI / QR'),
    ]

    supplier = models.ForeignKey(Supplier, on_delete=models.SET_NULL, null=True, blank=True, related_name="purchase_bills")
    bill_number = models.CharField(max_length=50)
    date = models.DateField(default=timezone.localdate, db_index=True)
    total_amount = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000, validators=[MinValueValidator(0)])
    tax_amount = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000, validators=[MinValueValidator(0)])
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default='paid')
    payment_mode = models.CharField(max_length=20, choices=PAYMENT_MODE_CHOICES, default='bank')

    class Meta:
        ordering = ["-created_at"]
        unique_together = ("business", "bill_number")

    def __str__(self):
        return f"{self.bill_number} - {self.total_amount}"


class PurchaseItem(TenantScopedModel):
    bill = models.ForeignKey(PurchaseBill, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="purchase_items")
    qty = models.DecimalField(max_digits=12, decimal_places=3, validators=[MinValueValidator(Decimal('0.001'))])
    cost_price = models.DecimalField(max_digits=15, decimal_places=4, validators=[MinValueValidator(0)])
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=18.00)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return f"{self.product.product_name} x {self.qty}"


class Expense(TenantScopedModel):
    PAYMENT_MODE_CHOICES = [
        ('bank', 'Bank Transfer'),
        ('cash', 'Cash'),
        ('upi', 'UPI / QR'),
    ]

    date = models.DateField(default=timezone.localdate, db_index=True)
    category = models.CharField(max_length=50)
    amount = models.DecimalField(max_digits=15, decimal_places=4, validators=[MinValueValidator(Decimal('0.01'))])
    payment_mode = models.CharField(max_length=20, choices=PAYMENT_MODE_CHOICES, default='bank')
    description = models.TextField(blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.category}: {self.amount}"


class PaymentLog(TenantScopedModel):
    PAYMENT_TYPE_CHOICES = [
        ('payment_in', 'Payment Received (In)'),
        ('payment_out', 'Payment Sent (Out)'),
    ]

    date = models.DateField(default=timezone.localdate, db_index=True)
    party_name = models.CharField(max_length=150)
    type = models.CharField(max_length=20, choices=PAYMENT_TYPE_CHOICES)
    amount = models.DecimalField(max_digits=15, decimal_places=4, validators=[MinValueValidator(Decimal('0.01'))])
    payment_mode = models.CharField(max_length=20, default='upi')
    ref_number = models.CharField(max_length=50, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.type}: {self.amount} ({self.party_name})"


class StockMovement(TenantScopedModel):
    MOVEMENT_TYPE_CHOICES = [
        ('Sold', 'Sold'),
        ('Returned', 'Returned'),
        ('Damaged', 'Damaged'),
        ('Expired', 'Expired'),
        ('Corrected', 'Corrected'),
    ]

    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="stock_movements")
    date = models.DateField(default=timezone.localdate, db_index=True, blank=True)
    qty_changed = models.DecimalField(max_digits=12, decimal_places=3)
    movement_type = models.CharField(max_length=30, choices=MOVEMENT_TYPE_CHOICES)
    reason = models.TextField(blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.product.product_name}: {self.qty_changed} ({self.movement_type})"


class ReturnTransaction(TenantScopedModel):
    RETURN_TYPE_CHOICES = [
        ('Sales Return', 'Sales Return'),
        ('Purchase Return', 'Purchase Return'),
    ]

    date = models.DateField(default=timezone.localdate, db_index=True, blank=True)
    type = models.CharField(max_length=30, choices=RETURN_TYPE_CHOICES)
    invoice_ref = models.CharField(max_length=50)
    product_name = models.CharField(max_length=150)
    qty = models.DecimalField(max_digits=12, decimal_places=3, validators=[MinValueValidator(Decimal('0.001'))])
    refund_amount = models.DecimalField(max_digits=15, decimal_places=4, validators=[MinValueValidator(0)])

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.type}: {self.product_name} - {self.refund_amount}"


class InvoiceCounter(TenantScopedModel):
    prefix = models.CharField(max_length=20)
    last_value = models.PositiveIntegerField(default=0)

    class Meta:
        unique_together = ("business", "prefix")

    def __str__(self):
        return f"{self.prefix} - last: {self.last_value} (Biz: {self.business.name})"


class DailyCashEntry(TenantScopedModel):
    ENTRY_TYPE_CHOICES = [
        ('cash_in', 'Cash In / Opening'),
        ('cash_out', 'Cash Out / Closing'),
    ]

    date = models.DateField(default=timezone.localdate, db_index=True, blank=True)
    entry_type = models.CharField(max_length=20, choices=ENTRY_TYPE_CHOICES)
    amount = models.DecimalField(max_digits=15, decimal_places=4)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["-date"]
        unique_together = ("business", "date", "entry_type")

    def __str__(self):
        return f"{self.entry_type} on {self.date}: {self.amount}"


class IdempotencyRecord(TenantScopedModel):
    idempotency_key = models.UUIDField(db_index=True)
    response_status = models.IntegerField()
    response_body = models.JSONField()

    class Meta:
        unique_together = ("business", "idempotency_key")

    def __str__(self):
        return f"{self.business.name} - {self.idempotency_key}"
