from rest_framework import serializers
from .models import AIChatHistory


class AIChatHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = AIChatHistory
        fields = "__all__"
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]