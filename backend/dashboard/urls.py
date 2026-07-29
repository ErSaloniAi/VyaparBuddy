from django.urls import path
from .views import (
    TodayKPIsView,
    RevenueTodayView,
    NetProfitView,
    ExpensesTodayView,
    CashBankView,
    PendingReceivablesView,
    InventoryHealthView,
    TimelineActionsView,
    MigrateLocalDataView
)

urlpatterns = [
    path('kpis/', TodayKPIsView.as_view(), name='today-kpis'),
    path('summary/', TodayKPIsView.as_view(), name='dashboard-summary'),
    path('metrics/', TodayKPIsView.as_view(), name='dashboard-metrics'),
    path('revenue-today/', RevenueTodayView.as_view(), name='dashboard-revenue-today'),
    path('net-profit/', NetProfitView.as_view(), name='dashboard-net-profit'),
    path('expenses-today/', ExpensesTodayView.as_view(), name='dashboard-expenses-today'),
    path('cash-bank/', CashBankView.as_view(), name='dashboard-cash-bank'),
    path('pending-receivables/', PendingReceivablesView.as_view(), name='dashboard-pending-receivables'),
    path('inventory-health/', InventoryHealthView.as_view(), name='dashboard-inventory-health'),
    path('timeline/actions/', TimelineActionsView.as_view(), name='timeline-actions'),
    path('migrate-local-data/', MigrateLocalDataView.as_view(), name='migrate-local-data'),
]