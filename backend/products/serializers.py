from rest_framework import serializers
from .models import Category, Brand, Product, InventoryStock

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("uuid", "name", "created_at")
        read_only_fields = ("uuid", "created_at")


class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = ("uuid", "name", "created_at")
        read_only_fields = ("uuid", "created_at")


class InventoryStockSerializer(serializers.ModelSerializer):
    product_uuid = serializers.UUIDField(source="product.uuid", read_only=True)
    product_name = serializers.CharField(source="product.product_name", read_only=True)

    class Meta:
        model = InventoryStock
        fields = ("uuid", "product_uuid", "product_name", "stock_quantity", "updated_at")
        read_only_fields = ("uuid", "updated_at")


class ProductSerializer(serializers.ModelSerializer):
    category = serializers.SlugRelatedField(
        slug_field="uuid", 
        queryset=Category.objects.all(),
        required=False,
        allow_null=True
    )
    brand = serializers.SlugRelatedField(
        slug_field="uuid", 
        queryset=Brand.objects.all(),
        required=False,
        allow_null=True
    )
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
            "uuid", "category", "category_name", "brand", "brand_name",
            "product_name", "sku", "barcode", "unit", "cost_price",
            "selling_price", "min_stock", "location", "stock_quantity",
            "is_active", "status", "created_at", "updated_at"
        )
        read_only_fields = ("uuid", "created_at", "updated_at")

    # Layer 2 Security - Serializer Body Tampering Validation (preventing IDOR)
    def validate_category(self, value):
        if value:
            request = self.context.get('request')
            business_id = request.auth.get('business_id') if (request and request.auth) else None
            # Compare Category's business_id with active business_id from JWT
            if value.business_id != business_id:
                raise serializers.ValidationError("Category does not belong to the active business.")
        return value

    def validate_brand(self, value):
        if value:
            request = self.context.get('request')
            business_id = request.auth.get('business_id') if (request and request.auth) else None
            # Compare Brand's business_id with active business_id from JWT
            if value.business_id != business_id:
                raise serializers.ValidationError("Brand does not belong to the active business.")
        return value

    def create(self, validated_data):
        from decimal import Decimal
        initial_stock = self.initial_data.get('stock_quantity', 0)
        product = super().create(validated_data)
        request = self.context.get('request')
        business_id = request.auth.get('business_id') if (request and request.auth) else None
        if business_id:
            from users.models import BusinessProfile
            business = BusinessProfile.objects.filter(id=business_id).first()
            if business:
                InventoryStock.objects.get_or_create(
                    business=business,
                    product=product,
                    defaults={'stock_quantity': Decimal(str(initial_stock or 0))}
                )
        return product
