from rest_framework import serializers
from .models import Customer, CustomerSegment

class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = (
            "id", "customer_name", "phone", "email", "address", 
            "gstin", "credit_limit", "opening_balance", "created_at", "updated_at"
        )

    def validate_phone(self, value):
        if not value or not str(value).strip():
            return None
        return value

    def create(self, validated_data):
        validated_data['business'] = self.context['request'].user.business_profile
        return super().create(validated_data)


class CustomerSegmentSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source="customer.customer_name", read_only=True)

    class Meta:
        model = CustomerSegment
        fields = (
            "id", "customer", "customer_name", "calculated_date", 
            "recency_days", "frequency_count", "monetary_value", "segment", "created_at"
        )
