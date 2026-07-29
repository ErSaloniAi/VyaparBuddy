from rest_framework.decorators import action
from rest_framework.response import Response
from users.views import TenantScopedViewSet
from .models import Customer, CustomerSegment
from .serializers import CustomerSerializer, CustomerSegmentSerializer
from transactions.models import Invoice, PaymentLog

class CustomerViewSet(TenantScopedViewSet):
    queryset = Customer.objects.all()
    serializer_class = CustomerSerializer

    @action(detail=True, methods=['get'], url_path='ledger')
    def ledger(self, request, uuid=None):
        customer = self.get_object()
        business_id = request.auth.get('business_id') if request.auth else None

        invoices = Invoice.objects.filter(business_id=business_id, customer=customer)
        payments = PaymentLog.objects.filter(
            business_id=business_id,
            party_name__iexact=customer.customer_name,
            type='payment_in'
        )

        total_invoices = sum(inv.total_amount for inv in invoices)
        total_payments = sum(p.amount for p in payments)
        current_balance = float(customer.opening_balance) + float(total_invoices) - float(total_payments)

        return Response({
            "id": customer.id,
            "uuid": customer.uuid,
            "customer_name": customer.customer_name,
            "credit_limit": float(customer.credit_limit),
            "opening_balance": float(customer.opening_balance),
            "total_invoices": float(total_invoices),
            "total_payments": float(total_payments),
            "current_balance": current_balance,
            "invoices": [{"id": inv.id, "invoice_number": inv.invoice_number, "date": str(inv.date), "amount": float(inv.total_amount), "status": inv.payment_status} for inv in invoices],
            "payments": [{"id": p.id, "date": str(p.date), "amount": float(p.amount), "payment_mode": p.payment_mode, "ref_number": p.ref_number} for p in payments]
        })


class CustomerSegmentViewSet(TenantScopedViewSet):
    # CustomerSegment is checked against customer's business
    queryset = CustomerSegment.objects.all()
    serializer_class = CustomerSegmentSerializer
    lookup_field = 'id'  # Segment uses standard PK

    def get_queryset(self):
        business_id = self.request.auth.get('business_id') if self.request.auth else None
        return self.queryset.filter(customer__business_id=business_id)

    def perform_create(self, serializer):
        serializer.save()
