from rest_framework import status, viewsets
from rest_framework.response import Response
from rest_framework.decorators import action
from users.views import TenantScopedViewSet
from .models import Category, Brand, Product, InventoryStock
from .serializers import CategorySerializer, BrandSerializer, ProductSerializer, InventoryStockSerializer
from .services import InventoryService

class CategoryViewSet(TenantScopedViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer


class BrandViewSet(TenantScopedViewSet):
    queryset = Brand.objects.all()
    serializer_class = BrandSerializer


class ProductViewSet(TenantScopedViewSet):
    queryset = Product.objects.all().select_related('category', 'brand', 'inventory_stock')
    serializer_class = ProductSerializer

    # Layer 1 Application Layer Security: Inherits IsBusinessMember and filters by request.auth['business_id']
    @action(detail=True, methods=['post'], url_path='adjust-stock')
    def adjust_stock(self, request, uuid=None):
        # Product is retrieved securely by its uuid field after TenantScopedViewSet's get_queryset filters by active business_id
        product = self.get_object()
        
        qty_changed = request.data.get('qty_changed')
        movement_type = request.data.get('movement_type', 'Corrected')
        reason = request.data.get('reason', 'Manual Adjustment')

        if qty_changed is None:
            return Response(
                {"success": False, "message": "qty_changed is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            stock, movement = InventoryService.adjust_stock(
                product_id=product.id,
                qty_changed=qty_changed,
                movement_type=movement_type,
                reason=reason,
                user=request.user
            )
            return Response({
                "success": True,
                "message": "Stock adjusted successfully.",
                "stock_quantity": float(stock.stock_quantity)
            })
        except ValueError as val_err:
            return Response(
                {"success": False, "message": str(val_err)},
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as err:
            return Response(
                {"success": False, "message": "Failed to adjust stock due to system error."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class InventoryStockViewSet(TenantScopedViewSet):
    queryset = InventoryStock.objects.all().select_related('product')
    serializer_class = InventoryStockSerializer
