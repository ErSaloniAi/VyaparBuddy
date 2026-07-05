from rest_framework import serializers
from .models import Supplier, Product, StockPurchase


class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = "__all__"
        read_only_fields = ["id", "created_at", "updated_at"]


class ProductSerializer(serializers.ModelSerializer):
    gross_margin = serializers.ReadOnlyField()
    gross_margin_pct = serializers.ReadOnlyField()
    stock_status = serializers.ReadOnlyField()
    is_low_stock = serializers.ReadOnlyField()

    class Meta:
        model = Product
        fields = "__all__"
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "gross_margin",
            "gross_margin_pct",
            "stock_status",
            "is_low_stock",
        ]


class StockPurchaseSerializer(serializers.ModelSerializer):
    calculated_total = serializers.ReadOnlyField()

    class Meta:
        model = StockPurchase
        fields = "__all__"
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "calculated_total",
        ]