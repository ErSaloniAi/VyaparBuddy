from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import *

router = DefaultRouter()

router.register("suppliers", SupplierViewSet)
router.register("products", ProductViewSet)
router.register("purchases", StockPurchaseViewSet)

urlpatterns = [
    path("", include(router.urls)),
]