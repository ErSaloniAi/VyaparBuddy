from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    DailyBusinessSnapshotViewSet, InventorySnapshotViewSet, ProductPriceHistoryViewSet,
    ReportFileViewSet, NotificationViewSet, EmailAutomationTrackViewSet, AIChatLogViewSet, ReportsViewSet
)

router = DefaultRouter()
router.register(r'daily-snapshots', DailyBusinessSnapshotViewSet, basename='dailybusinesssnapshot')
router.register(r'inventory-snapshots', InventorySnapshotViewSet, basename='inventorysnapshot')
router.register(r'price-history', ProductPriceHistoryViewSet, basename='productpricehistory')
router.register(r'report-files', ReportFileViewSet, basename='reportfile')
router.register(r'notifications', NotificationViewSet, basename='notification')
router.register(r'email-tracks', EmailAutomationTrackViewSet, basename='emailtrack')
router.register(r'ai-chats', AIChatLogViewSet, basename='aichat')
router.register(r'analytics', ReportsViewSet, basename='reportsanalytics')

urlpatterns = [
    path('', include(router.urls)),
]