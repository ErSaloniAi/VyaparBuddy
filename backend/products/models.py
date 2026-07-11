import uuid
from django.db import models
from django.core.validators import MinValueValidator
from users.models import BusinessProfile

class Category(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="categories")
    name = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        unique_together = ("business", "name")

    def __str__(self):
        return f"{self.name} ({self.business.name})"


class Brand(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="brands")
    name = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        unique_together = ("business", "name")

    def __str__(self):
        return f"{self.name} ({self.business.name})"


class Product(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="products")
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, blank=True, related_name="products")
    brand = models.ForeignKey(Brand, on_delete=models.SET_NULL, null=True, blank=True, related_name="products")
    product_name = models.CharField(max_length=200)
    sku = models.CharField(max_length=50, db_index=True)
    barcode = models.CharField(max_length=50, blank=True)
    unit = models.CharField(max_length=20, default="pcs")
    cost_price = models.DecimalField(max_digits=15, decimal_places=4, validators=[MinValueValidator(0)])
    selling_price = models.DecimalField(max_digits=15, decimal_places=4, validators=[MinValueValidator(0)])
    min_stock = models.DecimalField(max_digits=12, decimal_places=3, default=5.000, validators=[MinValueValidator(0)])
    location = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["product_name"]
        unique_together = ("business", "sku")
        indexes = [
            models.Index(fields=["business", "product_name"]),
        ]

    def __str__(self):
        return f"{self.product_name} - {self.sku}"


class InventoryStock(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="inventory_stocks")
    product = models.OneToOneField(Product, on_delete=models.CASCADE, related_name="inventory_stock")
    stock_quantity = models.DecimalField(max_digits=12, decimal_places=3, default=0.000)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"{self.product.product_name}: {self.stock_quantity}"