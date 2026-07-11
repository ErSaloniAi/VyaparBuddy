import uuid
from django.db import models
from django.core.validators import MinValueValidator, RegexValidator
from users.models import BusinessProfile

class Customer(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="customers")
    customer_name = models.CharField(max_length=150)
    phone = models.CharField(
        max_length=15, 
        blank=True,
        validators=[RegexValidator(r'^\d{10}$', 'Mobile number must be a 10-digit number.')]
    )
    email = models.EmailField(blank=True)
    address = models.TextField(blank=True)
    gstin = models.CharField(
        max_length=15,
        blank=True,
        validators=[RegexValidator(r'^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$', 'Invalid GSTIN format.')]
    )
    credit_limit = models.DecimalField(max_digits=15, decimal_places=4, default=100000.0000, validators=[MinValueValidator(0)])
    opening_balance = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["customer_name"]
        unique_together = ("business", "phone")

    def __str__(self):
        return self.customer_name


class CustomerSegment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name="segments")
    calculated_date = models.DateField(auto_now_add=True)
    recency_days = models.IntegerField(null=True, blank=True)
    frequency_count = models.IntegerField(null=True, blank=True)
    monetary_value = models.DecimalField(max_digits=15, decimal_places=4, null=True, blank=True)
    segment = models.CharField(max_length=50, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-calculated_date"]

    def __str__(self):
        return f"{self.customer.customer_name} - {self.segment} ({self.calculated_date})"
