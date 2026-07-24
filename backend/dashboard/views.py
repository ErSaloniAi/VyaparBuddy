import uuid
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from users.permissions import HasBusinessPermission
from .services import DashboardService

class TodayKPIsView(APIView):
    permission_classes = [IsAuthenticated, HasBusinessPermission]

    def get(self, request):
        business_id = request.auth.get('business_id') if request.auth else None
        from users.models import BusinessProfile
        biz = BusinessProfile.objects.filter(id=business_id).first()
        stats = DashboardService.get_today_kpis(biz)
        return Response(stats)


class MigrateLocalDataView(APIView):
    permission_classes = [IsAuthenticated, HasBusinessPermission]

    def post(self, request):
        business_id = request.auth.get('business_id') if request.auth else None
        if not business_id:
            return Response({"error": "No active business claim in JWT token"}, status=status.HTTP_400_BAD_REQUEST)
        
        from django.db import transaction
        from products.models import Product, Category
        from customers.models import Customer
        from suppliers.models import Supplier
        from transactions.models import Expense, Invoice

        data = request.data
        products_data = data.get("products", [])
        customers_data = data.get("customers", [])
        suppliers_data = data.get("suppliers", [])
        expenses_data = data.get("expenses", [])
        invoices_data = data.get("invoices", [])

        try:
            with transaction.atomic():
                # 1. Migrate products
                for p in products_data:
                    cat_name = p.get("category", "General")
                    cat, _ = Category.objects.get_or_create(business_id=business_id, name=cat_name)
                    
                    Product.objects.get_or_create(
                        business_id=business_id,
                        sku=p.get("sku"),
                        defaults={
                            "product_name": p.get("product_name"),
                            "barcode": p.get("barcode", ""),
                            "category": cat,
                            "unit": p.get("unit", "pcs"),
                            "cost_price": float(p.get("cost_price") or 0),
                            "selling_price": float(p.get("selling_price") or 0),
                            "min_stock": float(p.get("min_stock") or 5)
                        }
                    )

                # 2. Migrate customers
                for c in customers_data:
                    Customer.objects.get_or_create(
                        business_id=business_id,
                        phone=c.get("phone"),
                        defaults={
                            "customer_name": c.get("customer_name"),
                            "email": c.get("email", ""),
                            "address": c.get("address", ""),
                            "gstin": c.get("gstin", ""),
                            "credit_limit": float(c.get("credit_limit") or 100000),
                            "opening_balance": float(c.get("opening_balance") or 0)
                        }
                    )

                # 3. Migrate suppliers
                for s in suppliers_data:
                    Supplier.objects.get_or_create(
                        business_id=business_id,
                        phone=s.get("phone"),
                        defaults={
                            "supplier_name": s.get("supplier_name"),
                            "email": s.get("email", ""),
                            "address": s.get("address", ""),
                            "gstin": s.get("gstin", ""),
                            "opening_balance": float(s.get("opening_balance") or 0)
                        }
                    )

                # 4. Migrate expenses
                for e in expenses_data:
                    Expense.objects.create(
                        business_id=business_id,
                        category=e.get("category", "Other"),
                        amount=float(e.get("amount") or 0),
                        description=e.get("description", ""),
                        date=e.get("date") or (e.get("created_at")[:10] if e.get("created_at") else None)
                    )

                # 5. Migrate Invoices
                for inv in invoices_data:
                    cust = Customer.objects.filter(business_id=business_id, customer_name=inv.get("customer_name")).first()
                    Invoice.objects.create(
                        business_id=business_id,
                        invoice_number=inv.get("invoice_number") or f"INV-{uuid.uuid4().hex[:6]}",
                        customer=cust,
                        total_amount=float(inv.get("total_amount") or 0),
                        payment_status=inv.get("payment_status", "paid"),
                        payment_mode=inv.get("payment_mode", "cash")
                    )

            return Response({"success": True, "message": "Bulk migration completed successfully"})
        except Exception as err:
            return Response({"error": str(err)}, status=status.HTTP_400_BAD_REQUEST)
