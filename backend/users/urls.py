from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    BusinessProfileViewSet, UserBusinessMembershipViewSet, EmployeeViewSet, EmployeeLogViewSet, SalaryPaymentViewSet,
    CustomTokenRefreshView, LoginView, LogoutView, MeView, RegisterView, SwitchBusinessView, UserLanguageView
)

router = DefaultRouter()
router.register("business", BusinessProfileViewSet, basename="business")
router.register("memberships", UserBusinessMembershipViewSet, basename="membership")
router.register("employees", EmployeeViewSet, basename="employee")
router.register("employee-logs", EmployeeLogViewSet, basename="employeelog")
router.register("salary-payments", SalaryPaymentViewSet, basename="salarypayment")

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("login/", LoginView.as_view(), name="login"),
    path("token/refresh/", CustomTokenRefreshView.as_view(), name="token_refresh"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("me/", MeView.as_view(), name="me"),
    path("switch-business/", SwitchBusinessView.as_view(), name="switch-business"),
    path("language/", UserLanguageView.as_view(), name="user-language"),
    path("user/language/", UserLanguageView.as_view(), name="user-language-alias"),
    path("", include(router.urls)),
]