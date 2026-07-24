from django.db import models
from django.core.validators import MinValueValidator
from users.models import TenantScopedModel

class Category(TenantScopedModel):
    name = models.CharField(max_length=100)

    class Meta:
        ordering = ["name"]
        unique_together = ("business", "name")

    def __str__(self):
        return f"{self.name} ({self.business.name})"


class Brand(TenantScopedModel):
    name = models.CharField(max_length=100)

    class Meta:
        ordering = ["name"]
        unique_together = ("business", "name")

    def __str__(self):
        return f"{self.name} ({self.business.name})"


class Product(TenantScopedModel):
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
    
    # Soft delete support and status flag
    is_active = models.BooleanField(default=True, db_index=True)
    status = models.CharField(max_length=20, default='active')

    class Meta:
        ordering = ["product_name"]
        unique_together = ("business", "sku")
        indexes = [
            models.Index(fields=["business", "created_at"]),
            models.Index(fields=["business", "status"]),
            models.Index(fields=["business", "sku"]),
        ]

    def __str__(self):
        return f"{self.product_name} - {self.sku}"


class InventoryStock(TenantScopedModel):
    product = models.OneToOneField(Product, on_delete=models.CASCADE, related_name="inventory_stock")
    stock_quantity = models.DecimalField(max_digits=12, decimal_places=3, default=0.000)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"{self.product.product_name}: {self.stock_quantity}"