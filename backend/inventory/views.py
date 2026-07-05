from rest_framework import viewsets
from .models import Supplier, Product, StockPurchase
from .serializers import (
    SupplierSerializer,
    ProductSerializer,
    StockPurchaseSerializer
)


class SupplierViewSet(viewsets.ModelViewSet):
    queryset = Supplier.objects.all()
    serializer_class = SupplierSerializer


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer


class StockPurchaseViewSet(viewsets.ModelViewSet):
    queryset = StockPurchase.objects.all()
    serializer_class = StockPurchaseSerializer