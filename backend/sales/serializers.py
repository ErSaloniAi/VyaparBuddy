from rest_framework import serializers
from .models import (
    Customer,
    Employee,
    SaleTransaction,
    ExpenseTransaction,
    FixedMonthlyExpense,
    PaymentRecord,
    MonthlyTarget,
)
from inventory.serializers import ProductSerializer

# Note: EmployeeSerializer is defined here for use in the onboarding payload.


class CustomerSerializer(serializers.ModelSerializer):
    outstanding_amount = serializers.ReadOnlyField()
    is_over_credit_limit = serializers.ReadOnlyField()

    class Meta:
        model = Customer
        fields = "__all__"
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "outstanding_amount",
            "is_over_credit_limit",
        ]


class SaleTransactionSerializer(serializers.ModelSerializer):
    revenue = serializers.ReadOnlyField()
    cogs = serializers.ReadOnlyField()
    gross_profit = serializers.ReadOnlyField()
    gross_margin_pct = serializers.ReadOnlyField()

    class Meta:
        model = SaleTransaction
        fields = "__all__"
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "revenue",
            "cogs",
            "gross_profit",
            "gross_margin_pct",
        ]


class ExpenseTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ExpenseTransaction
        fields = "__all__"
        read_only_fields = ["id", "created_at", "updated_at"]


class FixedMonthlyExpenseSerializer(serializers.ModelSerializer):
    total = serializers.ReadOnlyField()

    class Meta:
        model = FixedMonthlyExpense
        fields = "__all__"
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "total",
        ]


class PaymentRecordSerializer(serializers.ModelSerializer):
    days_overdue = serializers.ReadOnlyField()
    aging_bucket = serializers.ReadOnlyField()
    balance_due = serializers.ReadOnlyField()

    class Meta:
        model = PaymentRecord
        fields = "__all__"
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "days_overdue",
            "aging_bucket",
            "balance_due",
        ]


class MonthlyTargetSerializer(serializers.ModelSerializer):
    class Meta:
        model = MonthlyTarget
        fields = "__all__"
        read_only_fields = ["id", "created_at", "updated_at"]


class EmployeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Employee
        fields = "__all__"
        read_only_fields = ["id", "created_at", "updated_at"]


class OnboardingPayloadSerializer(serializers.Serializer):
    """
    Validates the entire payload from the frontend's DashboardPage.jsx.
    This uses nested serializers for robust validation of each data type.
    """

    products = ProductSerializer(many=True, required=False)
    fixed_expenses = FixedMonthlyExpenseSerializer(many=True, required=False)
    employees = EmployeeSerializer(many=True, required=False)
    pending_ledgers = PaymentRecordSerializer(many=True, required=False)

    def create(self, validated_data):
        # This method is not used directly since the view handles object creation,
        # but it's good practice to have it.
        # The view will iterate through validated_data and create objects.
        return validated_data