from rest_framework.response import Response
from rest_framework import status
from users.views import TenantScopedViewSet
from .models import Invoice, PurchaseBill, Expense, PaymentLog, StockMovement, ReturnTransaction, DailyCashEntry, IdempotencyRecord
from .serializers import (
    InvoiceSerializer, PurchaseBillSerializer, ExpenseSerializer, 
    PaymentLogSerializer, StockMovementSerializer, ReturnTransactionSerializer, DailyCashEntrySerializer
)
from config.pagination import CreatedAtCursorPagination

class BaseTenantViewSet(TenantScopedViewSet):
    def create(self, request, *args, **kwargs):
        idempotency_key = request.headers.get('Idempotency-Key')
        business_id = request.auth.get('business_id') if request.auth else None

        if idempotency_key and business_id:
            # Check for existing idempotency key
            record = IdempotencyRecord.objects.filter(
                business_id=business_id,
                idempotency_key=idempotency_key
            ).first()
            if record:
                return Response(record.response_body, status=record.response_status)

        # Call standard create method
        response = super().create(request, *args, **kwargs)

        # Cache successful response in IdempotencyRecord
        if idempotency_key and business_id and 200 <= response.status_code < 300:
            import json
            from django.core.serializers.json import DjangoJSONEncoder
            serializable_body = json.loads(json.dumps(response.data, cls=DjangoJSONEncoder))
            IdempotencyRecord.objects.create(
                business_id=business_id,
                idempotency_key=idempotency_key,
                response_status=response.status_code,
                response_body=serializable_body
            )
        return response


class InvoiceViewSet(BaseTenantViewSet):
    queryset = Invoice.objects.all().prefetch_related('items__product')
    serializer_class = InvoiceSerializer
    pagination_class = CreatedAtCursorPagination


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


class DailyCashEntryViewSet(BaseTenantViewSet):
    queryset = DailyCashEntry.objects.all()
    serializer_class = DailyCashEntrySerializer
