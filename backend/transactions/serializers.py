from rest_framework import serializers
from .models import Invoice, InvoiceItem, PurchaseBill, PurchaseItem, Expense, PaymentLog, StockMovement, ReturnTransaction, DailyCashEntry
from products.models import Product
from customers.models import Customer
from suppliers.models import Supplier
from .services import SalesService, PurchaseService

class InvoiceItemSerializer(serializers.ModelSerializer):
    product = serializers.SlugRelatedField(
        slug_field="uuid",
        queryset=Product.objects.all()
    )
    product_name = serializers.CharField(source="product.product_name", read_only=True)

    class Meta:
        model = InvoiceItem
        fields = ("uuid", "product", "product_name", "qty", "selling_price", "discount", "tax_rate", "taxable_amount", "cgst", "sgst", "igst")
        read_only_fields = ("uuid", "taxable_amount", "cgst", "sgst", "igst")


class InvoiceSerializer(serializers.ModelSerializer):
    items = InvoiceItemSerializer(many=True)
    customer = serializers.SlugRelatedField(
        slug_field="uuid",
        queryset=Customer.objects.all(),
        required=False,
        allow_null=True
    )
    customer_name = serializers.CharField(source="customer.customer_name", read_only=True)

    class Meta:
        model = Invoice
        fields = (
            "uuid", "customer", "customer_name", "invoice_number", "date", 
            "total_amount", "discount", "tax_amount", "payment_status", 
            "payment_mode", "status", "items"
        )
        read_only_fields = ("uuid", "date", "invoice_number")

    def create(self, validated_data):
        items_data = validated_data.pop("items", [])
        request = self.context.get('request')
        business_id = request.auth.get('business_id') if (request and request.auth) else None
        if business_id is not None:
            business_id = int(business_id)
        from users.models import BusinessProfile
        business = BusinessProfile.objects.filter(id=business_id).first() if business_id else None
        
        # Security validation for customer ownership
        customer = validated_data.get('customer')
        if customer and request:
            if customer.business_id != business_id:
                raise serializers.ValidationError("Customer does not belong to the active business.")

        # Validate items product ownership
        for item in items_data:
            product = item.get('product')
            if product and request:
                if product.business_id != business_id:
                    raise serializers.ValidationError("Product does not belong to the active business.")

        return SalesService.create_invoice(business, validated_data, items_data, user=request.user if request else None)


class PurchaseItemSerializer(serializers.ModelSerializer):
    product = serializers.SlugRelatedField(
        slug_field="uuid",
        queryset=Product.objects.all()
    )
    product_name = serializers.CharField(source="product.product_name", read_only=True)

    class Meta:
        model = PurchaseItem
        fields = ("uuid", "product", "product_name", "qty", "cost_price", "tax_rate")
        read_only_fields = ("uuid",)


class PurchaseBillSerializer(serializers.ModelSerializer):
    items = PurchaseItemSerializer(many=True)
    supplier = serializers.SlugRelatedField(
        slug_field="uuid",
        queryset=Supplier.objects.all(),
        required=False,
        allow_null=True
    )
    supplier_name = serializers.CharField(source="supplier.supplier_name", read_only=True)

    class Meta:
        model = PurchaseBill
        fields = (
            "uuid", "supplier", "supplier_name", "bill_number", "date", 
            "total_amount", "tax_amount", "payment_status", "payment_mode", "items"
        )
        read_only_fields = ("uuid", "date", "bill_number")

    def create(self, validated_data):
        items_data = validated_data.pop("items", [])
        request = self.context.get('request')
        business_id = request.auth.get('business_id') if (request and request.auth) else None
        if business_id is not None:
            business_id = int(business_id)
        from users.models import BusinessProfile
        business = BusinessProfile.objects.filter(id=business_id).first() if business_id else None

        # Security validation for supplier ownership
        supplier = validated_data.get('supplier')
        if supplier and request:
            if supplier.business_id != business_id:
                raise serializers.ValidationError("Supplier does not belong to the active business.")

        # Validate items product ownership
        for item in items_data:
            product = item.get('product')
            if product and request:
                if product.business_id != business_id:
                    raise serializers.ValidationError("Product does not belong to the active business.")

        return PurchaseService.create_bill(business, validated_data, items_data, user=request.user if request else None)


class ExpenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expense
        fields = ("uuid", "date", "category", "amount", "payment_mode", "description", "created_at")
        read_only_fields = ("uuid", "date", "created_at")


class PaymentLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentLog
        fields = ("uuid", "date", "party_name", "type", "amount", "payment_mode", "ref_number", "created_at")
        read_only_fields = ("uuid", "date", "created_at")


class StockMovementSerializer(serializers.ModelSerializer):
    product = serializers.SlugRelatedField(
        slug_field="uuid",
        queryset=Product.objects.all()
    )
    product_name = serializers.CharField(source="product.product_name", read_only=True)

    class Meta:
        model = StockMovement
        fields = ("uuid", "product", "product_name", "date", "qty_changed", "movement_type", "reason", "created_at")
        read_only_fields = ("uuid", "date", "created_at")


class ReturnTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReturnTransaction
        fields = ("uuid", "date", "type", "invoice_ref", "product_name", "qty", "refund_amount", "created_at")
        read_only_fields = ("uuid", "date", "created_at")


class DailyCashEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = DailyCashEntry
        fields = ("uuid", "date", "entry_type", "amount", "notes", "created_at")
        read_only_fields = ("uuid", "date", "created_at")
