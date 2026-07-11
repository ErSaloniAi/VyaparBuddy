from rest_framework import serializers
from .models import Category, Brand, Product, InventoryStock

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("id", "name", "created_at")

    def create(self, validated_data):
        validated_data['business'] = self.context['request'].user.business_profile
        return super().create(validated_data)


class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = ("id", "name", "created_at")

    def create(self, validated_data):
        validated_data['business'] = self.context['request'].user.business_profile
        return super().create(validated_data)


class InventoryStockSerializer(serializers.ModelSerializer):
    class Meta:
        model = InventoryStock
        fields = ("id", "stock_quantity", "updated_at")


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    brand_name = serializers.CharField(source="brand.name", read_only=True)
    stock_quantity = serializers.DecimalField(
        source="inventory_stock.stock_quantity", 
        max_digits=12, 
        decimal_places=3, 
        read_only=True
    )

    class Meta:
        model = Product
        fields = (
            "id", "category", "category_name", "brand", "brand_name", 
            "product_name", "sku", "barcode", "unit", "cost_price", 
            "selling_price", "min_stock", "location", "stock_quantity", 
            "created_at", "updated_at"
        )

    def create(self, validated_data):
        business = self.context['request'].user.business_profile
        validated_data['business'] = business
        product = super().create(validated_data)
        # Automatically initialize InventoryStock row
        InventoryStock.objects.get_or_create(business=business, product=product, defaults={"stock_quantity": 0})
        return product
