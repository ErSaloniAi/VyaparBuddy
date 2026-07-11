from rest_framework import serializers
from .models import DailyBusinessSnapshot, InventorySnapshot, ProductPriceHistory

class DailyBusinessSnapshotSerializer(serializers.ModelSerializer):
    class Meta:
        model = DailyBusinessSnapshot
        fields = (
            "id", "date", "total_sales", "total_purchases", 
            "total_expenses", "total_collections", "total_payouts", "health_score"
        )


class InventorySnapshotSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.product_name", read_only=True)
    product_sku = serializers.CharField(source="product.sku", read_only=True)

    class Meta:
        model = InventorySnapshot
        fields = ("id", "date", "product", "product_name", "product_sku", "stock_quantity")


class ProductPriceHistorySerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.product_name", read_only=True)

    class Meta:
        model = ProductPriceHistory
        fields = ("id", "product", "product_name", "changed_at", "old_cost_price", "new_cost_price", "old_selling_price", "new_selling_price")
