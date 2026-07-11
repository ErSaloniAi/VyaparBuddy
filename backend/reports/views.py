from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from .models import DailyBusinessSnapshot, InventorySnapshot, ProductPriceHistory
from .serializers import DailyBusinessSnapshotSerializer, InventorySnapshotSerializer, ProductPriceHistorySerializer
from .services import ReportService

class BaseTenantViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return self.queryset.filter(business=self.request.user.business_profile)


class DailyBusinessSnapshotViewSet(BaseTenantViewSet):
    queryset = DailyBusinessSnapshot.objects.all()
    serializer_class = DailyBusinessSnapshotSerializer


class InventorySnapshotViewSet(BaseTenantViewSet):
    queryset = InventorySnapshot.objects.all()
    serializer_class = InventorySnapshotSerializer


class ProductPriceHistoryViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated]
    queryset = ProductPriceHistory.objects.all()
    serializer_class = ProductPriceHistorySerializer

    def get_queryset(self):
        return self.queryset.filter(product__business=self.request.user.business_profile)


class ReportsViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['get'], url_path='sales')
    def sales_report(self, request):
        business = request.user.business_profile
        start = request.query_params.get("start_date")
        end = request.query_params.get("end_date")
        data = ReportService.get_sales_report(business, start, end)
        return Response(data)

    @action(detail=False, methods=['get'], url_path='profit-loss')
    def profit_loss(self, request):
        business = request.user.business_profile
        start = request.query_params.get("start_date")
        end = request.query_params.get("end_date")
        data = ReportService.get_profit_loss(business, start, end)
        return Response(data)

    @action(detail=False, methods=['get'], url_path='expense')
    def expense_analysis(self, request):
        business = request.user.business_profile
        start = request.query_params.get("start_date")
        end = request.query_params.get("end_date")
        data = ReportService.get_expense_analysis(business, start, end)
        return Response(data)

    @action(detail=False, methods=['get'], url_path='product-performance')
    def product_performance(self, request):
        business = request.user.business_profile
        data = ReportService.get_product_performance(business)
        return Response(data)

    @action(detail=False, methods=['get'], url_path='inventory-valuation')
    def inventory_valuation(self, request):
        business = request.user.business_profile
        data = ReportService.get_inventory_valuation(business)
        return Response(data)
