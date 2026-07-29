from rest_framework import serializers
from .models import (
    DailyBusinessSnapshot, InventorySnapshot, ProductPriceHistory,
    ReportFile, Notification, EmailAutomationTrack, AIChatLog
)


class DailyBusinessSnapshotSerializer(serializers.ModelSerializer):
    class Meta:
        model = DailyBusinessSnapshot
        fields = (
            "uuid", "date", "total_sales", "total_purchases", 
            "total_expenses", "total_collections", "total_payouts", "health_score"
        )
        read_only_fields = ("uuid", "date")


class InventorySnapshotSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.product_name", read_only=True)
    product_sku = serializers.CharField(source="product.sku", read_only=True)

    class Meta:
        model = InventorySnapshot
        fields = ("uuid", "date", "product", "product_name", "product_sku", "stock_quantity")
        read_only_fields = ("uuid", "date")


class ProductPriceHistorySerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.product_name", read_only=True)

    class Meta:
        model = ProductPriceHistory
        fields = ("id", "product", "product_name", "changed_at", "old_cost_price", "new_cost_price", "old_selling_price", "new_selling_price")
        read_only_fields = ("id", "changed_at")


class ReportFileSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReportFile
        fields = (
            "id", "uuid", "report_type", "report_date", "generated_date", "language_used",
            "currency", "revenue", "expenses", "net_profit", "orders_count",
            "health_score", "ai_summary", "insights", "risks", "recommendations",
            "next_actions", "missing_data", "pdf_path", "html_content", "email_status"
        )
        read_only_fields = ("id", "uuid", "generated_date")


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ("uuid", "notification_type", "title", "message", "read_status", "created_at")
        read_only_fields = ("uuid", "created_at")


class EmailAutomationTrackSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmailAutomationTrack
        fields = ("uuid", "email_type", "recipient_email", "status", "sent_time")
        read_only_fields = ("uuid", "sent_time")


class AIChatLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIChatLog
        fields = ("uuid", "user_question", "ai_response", "timestamp")
        read_only_fields = ("uuid", "timestamp")
