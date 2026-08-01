from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),

    # Authentication & User Management
    path("api/auth/", include("users.urls")),

    # Core Directories & Operations
    path("api/products/", include("products.urls")),
    path("api/customers/", include("customers.urls")),
    path("api/suppliers/", include("suppliers.urls")),

    # Transactions & Ledgers Engine
    path("api/transactions/", include("transactions.urls")),

    # Dashboard Analytics & Timeline Feeds
    path("api/dashboard/", include("dashboard.urls")),
    path("api/timeline/", include("dashboard.urls")),  # Alias for backward-compatible feed queries

    # Financial & Tax Reports
    path("api/reports/", include("reports.urls")),

    # AI Engine
    path("api/ai/", include("ai_engine.urls")),

    # Audit & Security Logs
    path("api/audit/", include("audit.urls")),
]