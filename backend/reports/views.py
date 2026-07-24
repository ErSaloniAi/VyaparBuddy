from rest_framework import viewsets
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from users.views import TenantScopedViewSet
from users.permissions import HasBusinessPermission
from .models import (
    DailyBusinessSnapshot, InventorySnapshot, ProductPriceHistory,
    ReportFile, Notification, EmailAutomationTrack, AIChatLog
)
from .serializers import (
    DailyBusinessSnapshotSerializer, InventorySnapshotSerializer, ProductPriceHistorySerializer,
    ReportFileSerializer, NotificationSerializer, EmailAutomationTrackSerializer, AIChatLogSerializer
)
from .services import ReportService
from config.pagination import CreatedAtCursorPagination, TimestampCursorPagination

class BaseTenantViewSet(TenantScopedViewSet):
    pass


class DailyBusinessSnapshotViewSet(BaseTenantViewSet):
    queryset = DailyBusinessSnapshot.objects.all()
    serializer_class = DailyBusinessSnapshotSerializer


class InventorySnapshotViewSet(BaseTenantViewSet):
    queryset = InventorySnapshot.objects.all().select_related('product')
    serializer_class = InventorySnapshotSerializer


class ProductPriceHistoryViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated, HasBusinessPermission]
    queryset = ProductPriceHistory.objects.all().select_related('product')
    serializer_class = ProductPriceHistorySerializer
    lookup_field = 'id'

    def get_queryset(self):
        business_id = self.request.auth.get('business_id') if self.request.auth else None
        return self.queryset.filter(product__business_id=business_id)


class ReportFileViewSet(BaseTenantViewSet):
    queryset = ReportFile.objects.all()
    serializer_class = ReportFileSerializer


class NotificationViewSet(BaseTenantViewSet):
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    pagination_class = CreatedAtCursorPagination


class EmailAutomationTrackViewSet(BaseTenantViewSet):
    queryset = EmailAutomationTrack.objects.all()
    serializer_class = EmailAutomationTrackSerializer


class AIChatLogViewSet(BaseTenantViewSet):
    queryset = AIChatLog.objects.all()
    serializer_class = AIChatLogSerializer
    pagination_class = TimestampCursorPagination


class ReportsViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated, HasBusinessPermission]

    @action(detail=False, methods=['get'], url_path='sales')
    def sales_report(self, request):
        business_id = request.auth.get('business_id') if request.auth else None
        from users.models import BusinessProfile
        biz = BusinessProfile.objects.filter(id=business_id).first()
        data = ReportService.get_sales_report(biz)
        return Response(data)

    @action(detail=False, methods=['get'], url_path='profit-loss')
    def profit_loss_report(self, request):
        business_id = request.auth.get('business_id') if request.auth else None
        from users.models import BusinessProfile
        biz = BusinessProfile.objects.filter(id=business_id).first()
        data = ReportService.get_profit_loss(biz)
        return Response(data)
