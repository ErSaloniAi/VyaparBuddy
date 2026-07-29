"""
Generic error messaging is used deliberately on the registration email
check and login failure paths to avoid account enumeration.
"""

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import BusinessProfile, UserBusinessMembership, Employee, EmployeeLog, SalaryPayment

User = get_user_model()


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    confirm_password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ("email", "password", "confirm_password", "full_name", "business_name")

    def validate_email(self, value):
        value = value.lower().strip()
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("Unable to register with these details.")
        return value

    def validate(self, attrs):
        if attrs.get("password") != attrs.get("confirm_password"):
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        validated_data.pop("confirm_password")
        business_name = validated_data.pop("business_name", "My Shop")
        
        # 1. Create User
        user = User.objects.create_user(**validated_data)
        
        # 2. Create default Business Profile
        biz = BusinessProfile.objects.create(
            user=user,
            name=business_name,
            owner_name=user.full_name or "Business Owner"
        )
        
        # 3. Create UserBusinessMembership as Owner
        UserBusinessMembership.objects.create(
            user=user,
            business=biz,
            role='owner'
        )
        
        return user


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "email", "full_name", "created_at")
        read_only_fields = fields


class BusinessProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = BusinessProfile
        fields = "__all__"
        read_only_fields = ["id", "business_id", "created_at", "updated_at"]


class UserBusinessMembershipSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserBusinessMembership
        fields = "__all__"


class EmployeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Employee
        fields = ("uuid", "employee_name", "phone", "created_at", "updated_at")
        read_only_fields = ("uuid", "created_at", "updated_at")


class EmployeeLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeLog
        fields = "__all__"
        read_only_fields = ["id", "created_at"]


class SalaryPaymentSerializer(serializers.ModelSerializer):
    employee = serializers.SlugRelatedField(
        slug_field="uuid",
        queryset=Employee.objects.all()
    )
    employee_name = serializers.CharField(source="employee.employee_name", read_only=True)

    class Meta:
        model = SalaryPayment
        fields = ("uuid", "employee", "employee_name", "payment_date", "amount", "payment_mode", "description")
        read_only_fields = ("uuid", "payment_date")

    def validate_employee(self, value):
        if value:
            request = self.context.get('request')
            business_id = request.auth.get('business_id') if (request and request.auth) else None
            if value.business_id != business_id:
                raise serializers.ValidationError("Employee does not belong to the active business.")
        return value