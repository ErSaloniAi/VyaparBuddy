from users.views import TenantScopedViewSet
from .models import Customer, CustomerSegment
from .serializers import CustomerSerializer, CustomerSegmentSerializer

class CustomerViewSet(TenantScopedViewSet):
    queryset = Customer.objects.all()
    serializer_class = CustomerSerializer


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
