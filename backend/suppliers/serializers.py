from rest_framework import serializers
from .models import Supplier

class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = (
            "id", "supplier_name", "phone", "email", "address", 
            "gstin", "opening_balance", "created_at", "updated_at"
        )

    def create(self, validated_data):
        validated_data['business'] = self.context['request'].user.business_profile
        return super().create(validated_data)
