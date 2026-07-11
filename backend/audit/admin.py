from django.contrib import admin
from .models import AuditLog

@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ("action", "table_name", "record_id", "user", "timestamp", "business")
    search_fields = ("action", "table_name", "user__email", "business__name")
    list_filter = ("business", "action", "table_name")
    readonly_fields = ("action", "table_name", "record_id", "old_values", "new_values", "user", "timestamp", "business")
