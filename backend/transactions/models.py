import uuid
from django.db import models
from django.core.validators import MinValueValidator
from users.models import BusinessProfile
from customers.models import Customer
from suppliers.models import Supplier
from products.models import Product

class Invoice(models.Model):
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

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="invoices")
    customer = models.ForeignKey(Customer, on_delete=models.SET_NULL, null=True, blank=True, related_name="invoices")
    invoice_number = models.CharField(max_length=50)
    date = models.DateField(auto_now_add=True, db_index=True)
    total_amount = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000, validators=[MinValueValidator(0)])
    discount = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000, validators=[MinValueValidator(0)])
    tax_amount = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000, validators=[MinValueValidator(0)])
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default='paid')
    payment_mode = models.CharField(max_length=20, choices=PAYMENT_MODE_CHOICES, default='cash')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        unique_together = ("business", "invoice_number")

    def __str__(self):
        return f"{self.invoice_number} - {self.total_amount}"


class InvoiceItem(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="invoice_items")
    qty = models.DecimalField(max_digits=12, decimal_places=3, validators=[MinValueValidator(0.001)])
    selling_price = models.DecimalField(max_digits=15, decimal_places=4, validators=[MinValueValidator(0)])
    discount = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000, validators=[MinValueValidator(0)])
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=18.00)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return f"{self.product.product_name} x {self.qty}"


class PurchaseBill(models.Model):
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

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="purchase_bills")
    supplier = models.ForeignKey(Supplier, on_delete=models.SET_NULL, null=True, blank=True, related_name="purchase_bills")
    bill_number = models.CharField(max_length=50)
    date = models.DateField(auto_now_add=True, db_index=True)
    total_amount = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000, validators=[MinValueValidator(0)])
    tax_amount = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000, validators=[MinValueValidator(0)])
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default='paid')
    payment_mode = models.CharField(max_length=20, choices=PAYMENT_MODE_CHOICES, default='bank')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        unique_together = ("business", "bill_number")

    def __str__(self):
        return f"{self.bill_number} - {self.total_amount}"


class PurchaseItem(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    bill = models.ForeignKey(PurchaseBill, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="purchase_items")
    qty = models.DecimalField(max_digits=12, decimal_places=3, validators=[MinValueValidator(0.001)])
    cost_price = models.DecimalField(max_digits=15, decimal_places=4, validators=[MinValueValidator(0)])
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=18.00)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return f"{self.product.product_name} x {self.qty}"


class Expense(models.Model):
    PAYMENT_MODE_CHOICES = [
        ('bank', 'Bank Transfer'),
        ('cash', 'Cash'),
        ('upi', 'UPI / QR'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="expenses")
    date = models.DateField(auto_now_add=True, db_index=True)
    category = models.CharField(max_length=50)
    amount = models.DecimalField(max_digits=15, decimal_places=4, validators=[MinValueValidator(0.01)])
    payment_mode = models.CharField(max_length=20, choices=PAYMENT_MODE_CHOICES, default='bank')
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.category}: {self.amount}"


class PaymentLog(models.Model):
    PAYMENT_TYPE_CHOICES = [
        ('payment_in', 'Payment Received (In)'),
        ('payment_out', 'Payment Sent (Out)'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="payments_log")
    date = models.DateField(auto_now_add=True, db_index=True)
    party_name = models.CharField(max_length=150)
    type = models.CharField(max_length=20, choices=PAYMENT_TYPE_CHOICES)
    amount = models.DecimalField(max_digits=15, decimal_places=4, validators=[MinValueValidator(0.01)])
    payment_mode = models.CharField(max_length=20, default='upi')
    ref_number = models.CharField(max_length=50, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.type}: {self.amount} ({self.party_name})"


class StockMovement(models.Model):
    MOVEMENT_TYPE_CHOICES = [
        ('Sold', 'Sold'),
        ('Returned', 'Returned'),
        ('Damaged', 'Damaged'),
        ('Expired', 'Expired'),
        ('Corrected', 'Corrected'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="stock_movements")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="stock_movements")
    date = models.DateField(auto_now_add=True, db_index=True)
    qty_changed = models.DecimalField(max_digits=12, decimal_places=3)
    movement_type = models.CharField(max_length=30, choices=MOVEMENT_TYPE_CHOICES)
    reason = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.product.product_name}: {self.qty_changed} ({self.movement_type})"


class ReturnTransaction(models.Model):
    RETURN_TYPE_CHOICES = [
        ('Sales Return', 'Sales Return'),
        ('Purchase Return', 'Purchase Return'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="returns")
    date = models.DateField(auto_now_add=True, db_index=True)
    type = models.CharField(max_length=30, choices=RETURN_TYPE_CHOICES)
    invoice_ref = models.CharField(max_length=50)
    product_name = models.CharField(max_length=150)
    qty = models.DecimalField(max_digits=12, decimal_places=3, validators=[MinValueValidator(0.001)])
    refund_amount = models.DecimalField(max_digits=15, decimal_places=4, validators=[MinValueValidator(0)])
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.type}: {self.product_name} - {self.refund_amount}"
