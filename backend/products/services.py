from decimal import Decimal
from django.db import transaction, models
from .models import InventoryStock, Product
from transactions.models import StockMovement

class InventoryService:
    @staticmethod
    @transaction.atomic
    def adjust_stock(product_id, qty_changed, movement_type, reason="Manual adjustment", user=None):
        """
        Atomically adjusts stock quantity and writes a StockMovement record.
        """
        product = Product.objects.get(id=product_id)
        stock, _ = InventoryStock.objects.get_or_create(
            business=product.business,
            product=product,
            defaults={"stock_quantity": Decimal('0.000')}
        )

        stock.stock_quantity += Decimal(str(qty_changed))
        # Enforce check constraint for non-negative stock quantity
        if stock.stock_quantity < 0:
            stock.stock_quantity = Decimal('0.000')
        stock.save()

        movement = StockMovement.objects.create(
            business=product.business,
            product=product,
            qty_changed=qty_changed,
            movement_type=movement_type,
            reason=reason
        )
        return stock, movement

    @staticmethod
    def get_low_stock_items(business):
        """
        Returns products where stock_quantity <= min_stock.
        """
        return Product.objects.filter(
            business=business,
            inventory_stock__stock_quantity__lte=models.F('min_stock')
        ).select_related('category', 'brand', 'inventory_stock')
