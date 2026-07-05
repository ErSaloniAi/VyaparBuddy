from rest_framework import viewsets, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from inventory.models import Product

from .models import (
    Customer,
    SaleTransaction,
    ExpenseTransaction,
    FixedMonthlyExpense,
    Employee,
    PaymentRecord,
    MonthlyTarget,
)

from .serializers import (
    CustomerSerializer,
    SaleTransactionSerializer,
    ExpenseTransactionSerializer,
    FixedMonthlyExpenseSerializer,
    PaymentRecordSerializer,
    MonthlyTargetSerializer,
    OnboardingPayloadSerializer,
)


class CustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.all()
    serializer_class = CustomerSerializer


class SaleTransactionViewSet(viewsets.ModelViewSet):
    queryset = SaleTransaction.objects.all()
    serializer_class = SaleTransactionSerializer


class ExpenseTransactionViewSet(viewsets.ModelViewSet):
    queryset = ExpenseTransaction.objects.all()
    serializer_class = ExpenseTransactionSerializer


class FixedMonthlyExpenseViewSet(viewsets.ModelViewSet):
    queryset = FixedMonthlyExpense.objects.all()
    serializer_class = FixedMonthlyExpenseSerializer


class PaymentRecordViewSet(viewsets.ModelViewSet):
    queryset = PaymentRecord.objects.all()
    serializer_class = PaymentRecordSerializer


class MonthlyTargetViewSet(viewsets.ModelViewSet):
    queryset = MonthlyTarget.objects.all()
    serializer_class = MonthlyTargetSerializer


class DashboardOnboardingAPIView(APIView):
    """POST onboarding payload coming from DashboardPage.jsx (initial setup)."""

    permission_classes = [IsAuthenticated]
 
    def post(self, request, *args, **kwargs):
        user = request.user
        try:
            business_profile = user.business_profile
        except AttributeError:
            return Response(
                {"error": "Business profile not found for the current user."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = OnboardingPayloadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # Using bulk_create for efficiency
        products = [Product(business=business_profile, **p) for p in data.get("products", [])]
        Product.objects.bulk_create(products)

        employees = [Employee(business=business_profile, **e) for e in data.get("employees", [])]
        Employee.objects.bulk_create(employees)

        ledgers = [PaymentRecord(business=business_profile, **l) for l in data.get("pending_ledgers", [])]
        PaymentRecord.objects.bulk_create(ledgers)

        # Fixed expenses are often a single record per month, so we handle it separately.
        fixed_expenses_data = data.get("fixed_expenses", [])
        if fixed_expenses_data:
            # Assuming the frontend sends one object for the current month
            # Or you might sum them up as in the original logic
            import datetime
            now = datetime.date.today()
            month_str = f"{now.year}-{now.month:02d}"
            
            # This example takes the first record from the list.
            # You may need to adjust logic if multiple records are sent.
            expense_data = fixed_expenses_data[0]
            expense_data['month'] = month_str

            FixedMonthlyExpense.objects.update_or_create(
                business=business_profile,
                month=month_str,
                defaults=expense_data
            )

        return Response(
            {
                "message": "Onboarding data processed successfully.",
                "counts": {
                    "products": len(products),
                    "employees": len(employees),
                    "ledgers": len(ledgers),
                    "fixed_expenses": 1 if fixed_expenses_data else 0,
                }
            },
            status=status.HTTP_201_CREATED,
        )
