import uuid
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from users.permissions import HasBusinessPermission
from .services import DashboardService

class TodayKPIsView(APIView):
    permission_classes = [IsAuthenticated]

    def _resolve_business(self, request):
        business_id = request.headers.get('X-Business-Id') or request.headers.get('x-business-id')
        if not business_id and request.auth and hasattr(request.auth, 'get'):
            business_id = request.auth.get('business_id')

        if business_id:
            from users.models import BusinessProfile
            biz = BusinessProfile.objects.filter(id=business_id).first()
            if biz:
                return biz

        if hasattr(request.user, 'business_profiles'):
            return request.user.business_profiles.first()
        return None

    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)

        stats = DashboardService.get_today_kpis(biz)
        return Response(stats)


class RevenueTodayView(TodayKPIsView):
    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)
        stats = DashboardService.get_today_kpis(biz)
        return Response({"revenue_today": stats["revenue_today"]})


class NetProfitView(TodayKPIsView):
    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)
        stats = DashboardService.get_today_kpis(biz)
        return Response({"net_profit_today": stats["net_profit"]})


class ExpensesTodayView(TodayKPIsView):
    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)
        stats = DashboardService.get_today_kpis(biz)
        return Response({"expenses_today": stats["expenses_today"]})


class CashBankView(TodayKPIsView):
    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)
        stats = DashboardService.get_today_kpis(biz)
        return Response({
            "cash_balance": stats["cash_balance"],
            "bank_balance": stats["bank_balance"],
            "total_liquidity": stats["total_liquidity"]
        })


class PendingReceivablesView(TodayKPIsView):
    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)
        stats = DashboardService.get_today_kpis(biz)
        return Response({
            "pending_receivables": stats["total_receivables"],
            "top_overdue_customers": stats["top_overdue_customers"]
        })


class InventoryHealthView(TodayKPIsView):
    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)
        stats = DashboardService.get_today_kpis(biz)
        return Response({
            "inventory_health_score": stats["inventory_health_score"],
            "inventory_status": stats["inventory_status"],
            "low_stock_count": stats["low_stock_count"],
            "out_of_stock_count": stats["out_of_stock_count"]
        })


class TimelineActionsView(TodayKPIsView):
    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)
        stats = DashboardService.get_today_kpis(biz)
        return Response({
            "actions": stats["ai_action_items"],
            "low_stock_recommendations": stats["ai_low_stock_recommendations"]
        })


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
        from transactions.models import Expense, Invoice, InvoiceItem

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
                    cust_name = inv.get("customer_name")
                    cust = Customer.objects.filter(business_id=business_id, customer_name=cust_name).first() if cust_name else None
                    
                    prod_name = inv.get("product_name")
                    qty = float(inv.get("qty") or 1)
                    selling_price = float(inv.get("selling_price") or inv.get("total_amount") or 0)
                    total_amt = float(inv.get("total_amount") or (qty * selling_price))
                    
                    invoice_obj = Invoice.objects.create(
                        business_id=business_id,
                        invoice_number=inv.get("invoice_number") or f"INV-{uuid.uuid4().hex[:6]}",
                        customer=cust,
                        total_amount=total_amt,
                        discount=float(inv.get("discount") or 0),
                        tax_amount=(float(inv.get("tax_rate") or 18) * total_amt / 100.0) if inv.get("tax_rate") else 0,
                        payment_status=inv.get("payment_status", "paid"),
                        payment_mode=inv.get("payment_mode", "cash"),
                        status="finalized"
                    )

                    if prod_name:
                        cat, _ = Category.objects.get_or_create(business_id=business_id, name="General")
                        prod, _ = Product.objects.get_or_create(
                            business_id=business_id,
                            product_name=prod_name,
                            defaults={
                                "sku": f"SKU-{uuid.uuid4().hex[:6]}",
                                "category": cat,
                                "cost_price": selling_price * 0.7,
                                "selling_price": selling_price,
                                "min_stock": 5.0
                            }
                        )
                        InvoiceItem.objects.create(
                            business_id=business_id,
                            invoice=invoice_obj,
                            product=prod,
                            qty=qty,
                            selling_price=selling_price,
                            discount=float(inv.get("discount") or 0),
                            tax_rate=float(inv.get("tax_rate") or 18)
                        )

            return Response({"success": True, "message": "Bulk migration completed successfully"})
        except Exception as err:
            return Response({"error": str(err)}, status=status.HTTP_400_BAD_REQUEST)
