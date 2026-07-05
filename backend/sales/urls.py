from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import *

router = DefaultRouter()

router.register("customers", CustomerViewSet)
router.register("sales", SaleTransactionViewSet)
router.register("expenses", ExpenseTransactionViewSet)
router.register("fixed-expenses", FixedMonthlyExpenseViewSet)
router.register("payments", PaymentRecordViewSet)
router.register("targets", MonthlyTargetViewSet)

urlpatterns = [
    path("", include(router.urls)),
    path("onboarding/", DashboardOnboardingAPIView.as_view(), name="sales_onboarding"),
]

