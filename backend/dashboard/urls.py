from django.urls import path
from .views import TodayKPIsView

urlpatterns = [
    path('kpis/', TodayKPIsView.as_view(), name='today-kpis'),
]