from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),

    # Authentication
    path("api/auth/", include("users.urls")),

    # Business
    # path("api/business/", include("business.urls")),

    # Products
    path("api/products/", include("products.urls")),

    # Customers
    path("api/customers/", include("customers.urls")),

    # Suppliers
    path("api/suppliers/", include("suppliers.urls")),

    # Transactions
    path("api/transactions/", include("transactions.urls")),

    # Dashboard & Timeline
    path("api/dashboard/", include("dashboard.urls")),
    path("api/timeline/", include("dashboard.urls")),


    # Reports
    path("api/reports/", include("reports.urls")),

    # AI
    path("api/ai/", include("ai_engine.urls")),

    # Audit
    path("api/audit/", include("audit.urls")),
]