"""
VyaparBuddy — sales/onboarding_views.py

Handles the one-time data payload from the frontend onboarding form
to populate the initial state of a user's business profile, including
suppliers, products, and opening stock.
"""

from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from inventory.models import Product, Supplier, StockPurchase
from inventory.serializers import (
    ProductSerializer,
    SupplierSerializer,
    StockPurchaseSerializer,
)


class OnboardingPayloadSerializer(serializers.Serializer):
    """
    Serializer to validate the incoming onboarding data structure from the frontend.
    It expects lists of suppliers, products, and initial stock purchases.
    """

    suppliers = SupplierSerializer(many=True)
    products = ProductSerializer(many=True)
    purchases = StockPurchaseSerializer(many=True)


class OnboardingAPIView(APIView):
    """
    POST /api/sales/onboarding/

    Accepts a payload of suppliers, products, and opening stock (as purchases)
    to set up a new business profile. This is intended to be a one-time operation
    after user registration and business profile creation.
    """

    def post(self, request, *args, **kwargs):
        business_profile = request.user.business_profile
        if not business_profile:
            return Response(
                {"error": "Business profile not found for the current user."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = OnboardingPayloadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Use the validated data to create objects, injecting the business profile
        suppliers_data = serializer.validated_data.get("suppliers", [])
        products_data = serializer.validated_data.get("products", [])
        purchases_data = serializer.validated_data.get("purchases", [])

        # Bulk create for efficiency is an option here, but for clarity and small payloads, iterating is fine.
        Supplier.objects.bulk_create([Supplier(business=business_profile, **s) for s in suppliers_data])
        Product.objects.bulk_create([Product(business=business_profile, **p) for p in products_data])
        StockPurchase.objects.bulk_create([StockPurchase(business=business_profile, **p) for p in purchases_data])

        return Response({"message": "Onboarding completed successfully."}, status=status.HTTP_201_CREATED)