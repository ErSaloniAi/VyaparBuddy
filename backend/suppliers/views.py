from users.views import TenantScopedViewSet
from .models import Supplier
from .serializers import SupplierSerializer

class SupplierViewSet(TenantScopedViewSet):
    queryset = Supplier.objects.all()
    serializer_class = SupplierSerializer
