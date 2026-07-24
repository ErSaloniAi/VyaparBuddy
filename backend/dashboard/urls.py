from django.urls import path
from .views import TodayKPIsView, MigrateLocalDataView

urlpatterns = [
    path('kpis/', TodayKPIsView.as_view(), name='today-kpis'),
    path('migrate-local-data/', MigrateLocalDataView.as_view(), name='migrate-local-data'),
]