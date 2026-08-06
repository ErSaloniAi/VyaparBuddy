from django.contrib import admin
from django.urls import include, path
from django.db import connection
from django.http import JsonResponse

def health_check(request):
    try:
        connection.ensure_connection()
        return JsonResponse({"status": "healthy", "database": "up"})
    except Exception as e:
        return JsonResponse({"status": "unhealthy", "error": str(e)}, status=500)

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health_check"),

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