from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AIChatHistoryViewSet

router = DefaultRouter()

router.register("chat-history", AIChatHistoryViewSet)

urlpatterns = [
    path("", include(router.urls)),
]