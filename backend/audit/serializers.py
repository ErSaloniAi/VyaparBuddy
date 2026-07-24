from rest_framework import serializers
from .models import AuditLog

class AuditLogSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source="user.email", read_only=True)

    class Meta:
        model = AuditLog
        fields = (
            "uuid", "user", "user_email", "action", "table_name", 
            "record_id", "old_values", "new_values", "timestamp"
        )
        read_only_fields = ("uuid", "timestamp")
