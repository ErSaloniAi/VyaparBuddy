from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    InvoiceViewSet, PurchaseBillViewSet, ExpenseViewSet, 
    PaymentLogViewSet, StockMovementViewSet, ReturnTransactionViewSet, DailyCashEntryViewSet
)

router = DefaultRouter()
router.register(r'invoices', InvoiceViewSet, basename='invoice')
router.register(r'bills', PurchaseBillViewSet, basename='purchasebill')
router.register(r'expenses', ExpenseViewSet, basename='expense')
router.register(r'payments', PaymentLogViewSet, basename='paymentlog')
router.register(r'stock-movements', StockMovementViewSet, basename='stockmovement')
router.register(r'returns', ReturnTransactionViewSet, basename='returntransaction')
router.register(r'daily-cash', DailyCashEntryViewSet, basename='dailycashentry')

urlpatterns = [
    path('', include(router.urls)),
]