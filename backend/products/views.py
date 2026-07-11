from rest_framework import viewsets, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.decorators import action
from .models import Category, Brand, Product, InventoryStock
from .serializers import CategorySerializer, BrandSerializer, ProductSerializer, InventoryStockSerializer
from .services import InventoryService

class BaseTenantViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return self.queryset.filter(business=self.request.user.business_profile)


class CategoryViewSet(BaseTenantViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer


class BrandViewSet(BaseTenantViewSet):
    queryset = Brand.objects.all()
    serializer_class = BrandSerializer


class ProductViewSet(BaseTenantViewSet):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer

    @action(detail=True, methods=['post'], url_path='adjust-stock')
    def adjust_stock(self, request, pk=None):
        product = self.get_object()
        qty = request.data.get("qty_changed")
        move_type = request.data.get("movement_type", "Corrected")
        reason = request.data.get("reason", "Manual adjustment")

        if qty is None:
            return Response({"error": "qty_changed is required"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            stock, _ = InventoryService.adjust_stock(
                product.id, qty, move_type, reason, request.user
            )
            return Response({
                "message": "Stock adjusted successfully",
                "new_stock": stock.stock_quantity
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)


class InventoryStockViewSet(BaseTenantViewSet):
    queryset = InventoryStock.objects.all()
    serializer_class = InventoryStockSerializer
