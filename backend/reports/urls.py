from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    DailyBusinessSnapshotViewSet, InventorySnapshotViewSet, ProductPriceHistoryViewSet,
    ReportFileViewSet, NotificationViewSet, EmailAutomationTrackViewSet, AIChatLogViewSet,
    ReportsViewSet, DailyStatusView, ReminderSettingsView, DailyGSTReportView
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
    path('daily-status/today/', DailyStatusView.as_view(), name='daily-status-today'),
    path('daily-status/mark-no-activity/', DailyStatusView.as_view(), name='daily-status-no-activity'),
    path('reminder-settings/', ReminderSettingsView.as_view(), name='reminder-settings'),
    path('daily-gst-report/', DailyGSTReportView.as_view(), name='daily-gst-report'),
    path('sales/', ReportsViewSet.as_view({'get': 'sales_report'}), name='report-sales'),
    path('', include(router.urls)),
]