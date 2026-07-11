from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import Invoice, PurchaseBill, Expense, PaymentLog, StockMovement, ReturnTransaction
from .serializers import (
    InvoiceSerializer, PurchaseBillSerializer, ExpenseSerializer, 
    PaymentLogSerializer, StockMovementSerializer, ReturnTransactionSerializer
)

class BaseTenantViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return self.queryset.filter(business=self.request.user.business_profile)


class InvoiceViewSet(BaseTenantViewSet):
    queryset = Invoice.objects.all().prefetch_related('items__product')
    serializer_class = InvoiceSerializer


class PurchaseBillViewSet(BaseTenantViewSet):
    queryset = PurchaseBill.objects.all().prefetch_related('items__product')
    serializer_class = PurchaseBillSerializer


class ExpenseViewSet(BaseTenantViewSet):
    queryset = Expense.objects.all()
    serializer_class = ExpenseSerializer


class PaymentLogViewSet(BaseTenantViewSet):
    queryset = PaymentLog.objects.all()
    serializer_class = PaymentLogSerializer


class StockMovementViewSet(BaseTenantViewSet):
    queryset = StockMovement.objects.all().select_related('product')
    serializer_class = StockMovementSerializer


class ReturnTransactionViewSet(BaseTenantViewSet):
    queryset = ReturnTransaction.objects.all()
    serializer_class = ReturnTransactionSerializer
