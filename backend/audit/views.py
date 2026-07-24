from users.views import TenantScopedViewSet
from .models import AuditLog
from .serializers import AuditLogSerializer

class AuditLogViewSet(TenantScopedViewSet):
    queryset = AuditLog.objects.all().select_related('user')
    serializer_class = AuditLogSerializer
    http_method_names = ['get', 'head', 'options']  # Read-only operations for AuditLog
