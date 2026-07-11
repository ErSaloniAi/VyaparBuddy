from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import DailyBusinessSnapshotViewSet, InventorySnapshotViewSet, ProductPriceHistoryViewSet, ReportsViewSet

router = DefaultRouter()
router.register(r'daily-snapshots', DailyBusinessSnapshotViewSet, basename='dailybusinesssnapshot')
router.register(r'inventory-snapshots', InventorySnapshotViewSet, basename='inventorysnapshot')
router.register(r'price-history', ProductPriceHistoryViewSet, basename='productpricehistory')
router.register(r'analytics', ReportsViewSet, basename='reportsanalytics')

urlpatterns = [
    path('', include(router.urls)),
]