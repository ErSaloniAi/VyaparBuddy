from rest_framework import serializers
from .models import Invoice, InvoiceItem, PurchaseBill, PurchaseItem, Expense, PaymentLog, StockMovement, ReturnTransaction

class InvoiceItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.product_name", read_only=True)

    class Meta:
        model = InvoiceItem
        fields = ("id", "product", "product_name", "qty", "selling_price", "discount", "tax_rate")


class InvoiceSerializer(serializers.ModelSerializer):
    items = InvoiceItemSerializer(many=True)
    customer_name = serializers.CharField(source="customer.customer_name", read_only=True)

    class Meta:
        model = Invoice
        fields = (
            "id", "customer", "customer_name", "invoice_number", "date", 
            "total_amount", "discount", "tax_amount", "payment_status", 
            "payment_mode", "items", "created_at"
        )

    def create(self, validated_data):
        items_data = validated_data.pop("items")
        business = self.context['request'].user.business_profile
        validated_data['business'] = business
        
        # We delegate transaction atomicity and inventory destocking directly to SalesService
        from .services import SalesService
        return SalesService.create_invoice(business, validated_data, items_data)


class PurchaseItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.product_name", read_only=True)

    class Meta:
        model = PurchaseItem
        fields = ("id", "product", "product_name", "qty", "cost_price", "tax_rate")


class PurchaseBillSerializer(serializers.ModelSerializer):
    items = PurchaseItemSerializer(many=True)
    supplier_name = serializers.CharField(source="supplier.supplier_name", read_only=True)

    class Meta:
        model = PurchaseBill
        fields = (
            "id", "supplier", "supplier_name", "bill_number", "date", 
            "total_amount", "tax_amount", "payment_status", 
            "payment_mode", "items", "created_at"
        )

    def create(self, validated_data):
        items_data = validated_data.pop("items")
        business = self.context['request'].user.business_profile
        validated_data['business'] = business

        from .services import PurchaseService
        return PurchaseService.create_bill(business, validated_data, items_data)


class ExpenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expense
        fields = ("id", "date", "category", "amount", "payment_mode", "description", "created_at")

    def create(self, validated_data):
        validated_data['business'] = self.context['request'].user.business_profile
        return super().create(validated_data)


class PaymentLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentLog
        fields = ("id", "date", "party_name", "type", "amount", "payment_mode", "ref_number", "created_at")

    def create(self, validated_data):
        validated_data['business'] = self.context['request'].user.business_profile
        return super().create(validated_data)


class StockMovementSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.product_name", read_only=True)

    class Meta:
        model = StockMovement
        fields = ("id", "product", "product_name", "date", "qty_changed", "movement_type", "reason", "created_at")


class ReturnTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReturnTransaction
        fields = ("id", "date", "type", "invoice_ref", "product_name", "qty", "refund_amount", "created_at")

    def create(self, validated_data):
        validated_data['business'] = self.context['request'].user.business_profile
        return super().create(validated_data)
