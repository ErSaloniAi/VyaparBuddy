from rest_framework.decorators import action
from rest_framework.response import Response
from users.views import TenantScopedViewSet
from .models import Supplier
from .serializers import SupplierSerializer
from transactions.models import PurchaseBill, PaymentLog

class SupplierViewSet(TenantScopedViewSet):
    queryset = Supplier.objects.all()
    serializer_class = SupplierSerializer

    @action(detail=True, methods=['get'], url_path='ledger')
    def ledger(self, request, uuid=None):
        supplier = self.get_object()
        business_id = request.auth.get('business_id') if request.auth else None

        bills = PurchaseBill.objects.filter(business_id=business_id, supplier=supplier)
        payments = PaymentLog.objects.filter(
            business_id=business_id,
            party_name__iexact=supplier.supplier_name,
            type='payment_out'
        )

        total_bills = sum(b.total_amount for b in bills)
        total_payments = sum(p.amount for p in payments)
        current_balance = float(supplier.opening_balance) + float(total_bills) - float(total_payments)

        return Response({
            "id": supplier.id,
            "uuid": supplier.uuid,
            "supplier_name": supplier.supplier_name,
            "opening_balance": float(supplier.opening_balance),
            "total_bills": float(total_bills),
            "total_payments": float(total_payments),
            "current_balance": current_balance,
            "bills": [{"id": b.id, "bill_number": b.bill_number, "date": str(b.date), "amount": float(b.total_amount), "status": b.payment_status} for b in bills],
            "payments": [{"id": p.id, "date": str(p.date), "amount": float(p.amount), "payment_mode": p.payment_mode, "ref_number": p.ref_number} for p in payments]
        })
