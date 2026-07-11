import uuid
from django.db import models
from users.models import BusinessProfile
from products.models import Product

class DailyBusinessSnapshot(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="daily_snapshots")
    date = models.DateField(auto_now_add=True, db_index=True)
    total_sales = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    total_purchases = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    total_expenses = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    total_collections = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    total_payouts = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    health_score = models.IntegerField(default=100)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date"]
        unique_together = ("business", "date")

    def __str__(self):
        return f"{self.business.name} - {self.date}"


class InventorySnapshot(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="inventory_snapshots")
    date = models.DateField(auto_now_add=True, db_index=True)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="inventory_snapshots")
    stock_quantity = models.DecimalField(max_digits=12, decimal_places=3)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date"]
        unique_together = ("business", "date", "product")

    def __str__(self):
        return f"{self.product.product_name} - {self.date}: {self.stock_quantity}"


class ProductPriceHistory(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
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
