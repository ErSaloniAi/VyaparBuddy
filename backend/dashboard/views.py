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



class MigrateLocalDataView(TodayKPIsView):
    def post(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No active business profile found."}, status=status.HTTP_404_NOT_FOUND)
        
        business_id = biz.id
        from django.db import transaction
        from products.models import Product, Category, InventoryStock
        from customers.models import Customer
        from suppliers.models import Supplier
        from transactions.models import Expense, Invoice, InvoiceItem, PurchaseBill, PaymentLog
        from decimal import Decimal

        data = request.data
        products_data = data.get("products", [])
        customers_data = data.get("customers", [])
        suppliers_data = data.get("suppliers", [])
        expenses_data = data.get("expenses", [])
        invoices_data = data.get("invoices", [])
        purchases_data = data.get("purchases", [])
        payments_data = data.get("payments", [])
        stock_movements_data = data.get("stock_movements", [])
        cashflow_data = data.get("cashflow", [])

        try:
            def norm_mode(m):
                """Normalize payment mode to lowercase model choice value."""
                if not m:
                    return 'cash'
                ml = str(m).strip().lower()
                if ml in ('upi', 'upi/qr', 'gpay', 'phonepe', 'paytm', 'online', 'digital'):
                    return 'upi'
                if ml in ('bank', 'neft', 'rtgs', 'imps', 'cheque', 'transfer', 'bank transfer'):
                    return 'bank'
                return 'cash'

            def parse_date(d_str):
                """Safely parse dates of various formats to YYYY-MM-DD."""
                if not d_str:
                    return timezone.localdate()
                d_str = str(d_str).strip()
                if not d_str:
                    return timezone.localdate()
                
                # Check for standard YYYY-MM-DD
                import re
                if re.match(r"^\d{4}-\d{2}-\d{2}$", d_str):
                    return d_str
                
                # Check other common formats
                for fmt in ("%d/%m/%Y", "%m/%d/%Y", "%d-%m-%Y", "%Y/%m/%d"):
                    try:
                        import datetime
                        dt = datetime.datetime.strptime(d_str, fmt)
                        return dt.date().strftime("%Y-%m-%d")
                    except ValueError:
                        continue
                return d_str

            with transaction.atomic():
                # 1. Migrate products
                for p in products_data:
                    cat_name = p.get("category") or "General"
                    cat, _ = Category.objects.get_or_create(business=biz, name=cat_name)
                    stock_qty = float(p.get("stock_quantity") or 0)
                    
                    prod, _ = Product.objects.get_or_create(
                        business=biz,
                        sku=p.get("sku") or f"SKU-{uuid.uuid4().hex[:6]}",
                        defaults={
                            "product_name": p.get("product_name") or "Unnamed Item",
                            "barcode": p.get("barcode", ""),
                            "category": cat,
                            "unit": p.get("unit", "pcs"),
                            "cost_price": float(p.get("cost_price") or 0),
                            "selling_price": float(p.get("selling_price") or 0),
                            "min_stock": float(p.get("min_stock") or 5)
                        }
                    )
                    inv_stock, created = InventoryStock.objects.get_or_create(
                        product=prod,
                        defaults={
                            "business": biz,
                            "stock_quantity": Decimal(str(stock_qty))
                        }
                    )
                    if not created:
                        inv_stock.stock_quantity = Decimal(str(stock_qty))
                        inv_stock.save()

                # 2. Migrate customers
                for c in customers_data:
                    Customer.objects.get_or_create(
                        business=biz,
                        phone=c.get("phone") or f"000{uuid.uuid4().hex[:7]}",
                        defaults={
                            "customer_name": c.get("customer_name") or "Unnamed Customer",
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
                        business=biz,
                        phone=s.get("phone") or f"000{uuid.uuid4().hex[:7]}",
                        defaults={
                            "supplier_name": s.get("supplier_name") or "Unnamed Supplier",
                            "email": s.get("email", ""),
                            "address": s.get("address", ""),
                            "gstin": s.get("gstin", ""),
                            "opening_balance": float(s.get("opening_balance") or 0)
                        }
                    )

                # 4. Migrate expenses
                for e in expenses_data:
                    exp_date = e.get("date") or (e.get("created_at")[:10] if e.get("created_at") else None)
                    Expense.objects.create(
                        business=biz,
                        category=e.get("category", "Other"),
                        amount=float(e.get("amount") or 0),
                        description=e.get("description", ""),
                        date=parse_date(exp_date),
                        payment_mode=norm_mode(e.get("payment_mode"))
                    )

                # 5. Migrate Purchases
                for pb in purchases_data:
                    bill_num = pb.get("invoice_number") or pb.get("bill_number") or f"PB-{uuid.uuid4().hex[:6]}"
                    if PurchaseBill.objects.filter(business=biz, bill_number=bill_num).exists():
                        continue
                    
                    sup_name = pb.get("supplier_name")
                    sup = Supplier.objects.filter(business=biz, supplier_name=sup_name).first() if sup_name else None
                    pb_date = pb.get("date") or (pb.get("created_at")[:10] if pb.get("created_at") else None)
                    PurchaseBill.objects.create(
                        business=biz,
                        bill_number=bill_num,
                        supplier=sup,
                        total_amount=float(pb.get("total_amount") or 0),
                        date=parse_date(pb_date),
                        payment_mode=norm_mode(pb.get("payment_mode")),
                        payment_status="paid"
                    )

                # 6. Migrate Invoices (Sales)
                for inv in invoices_data:
                    inv_num = inv.get("invoice_number") or f"INV-{uuid.uuid4().hex[:6]}"
                    if Invoice.objects.filter(business=biz, invoice_number=inv_num).exists():
                        continue
                    
                    cust_name = inv.get("customer_name")
                    cust = Customer.objects.filter(business=biz, customer_name=cust_name).first() if cust_name else None
                    
                    prod_name = inv.get("product_name")
                    qty = float(inv.get("qty") or 1)
                    selling_price = float(inv.get("selling_price") or inv.get("total_amount") or 0)
                    total_amt = float(inv.get("total_amount") or (qty * selling_price))
                    
                    invoice_obj = Invoice.objects.create(
                        business=biz,
                        invoice_number=inv_num,
                        customer=cust,
                        total_amount=total_amt,
                        discount=float(inv.get("discount") or 0),
                        tax_amount=(float(inv.get("tax_rate") or 18) * total_amt / 100.0) if inv.get("tax_rate") else 0,
                        payment_status=inv.get("payment_status", "paid"),
                        payment_mode=norm_mode(inv.get("payment_mode")),
                        status="finalized"
                    )

                    inv_date = inv.get("date") or (inv.get("created_at")[:10] if inv.get("created_at") else None)
                    if inv_date:
                        Invoice.objects.filter(id=invoice_obj.id).update(date=parse_date(inv_date))

                    if prod_name:
                        cat, _ = Category.objects.get_or_create(business=biz, name="General")
                        prod, _ = Product.objects.get_or_create(
                            business=biz,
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
                            business=biz,
                            invoice=invoice_obj,
                            product=prod,
                            qty=qty,
                            selling_price=selling_price,
                            discount=float(inv.get("discount") or 0),
                            tax_rate=float(inv.get("tax_rate") or 18)
                        )

                # 7. Migrate Payments
                for p in payments_data:
                    pmt_date = p.get("date") or (p.get("created_at")[:10] if p.get("created_at") else None)
                    PaymentLog.objects.create(
                        business=biz,
                        date=parse_date(pmt_date),
                        party_name=p.get("party_name") or "General Party",
                        type=p.get("type", "payment_in"),
                        amount=float(p.get("amount") or 0),
                        payment_mode=norm_mode(p.get("payment_mode")),
                        ref_number=p.get("ref_number", "")
                    )

                # 8. Migrate Stock Movements
                from transactions.models import StockMovement
                for sm in stock_movements_data:
                    sku_code = sm.get("sku")
                    prod = Product.objects.filter(business=biz, sku=sku_code).first()
                    if not prod:
                        prod = Product.objects.filter(business=biz, product_name=sm.get("product_name", "")).first()
                    
                    if prod:
                        sm_date = sm.get("date") or (sm.get("created_at")[:10] if sm.get("created_at") else None)
                        StockMovement.objects.create(
                            business=biz,
                            product=prod,
                            date=parse_date(sm_date),
                            qty_changed=Decimal(str(sm.get("qty") or 0)),
                            movement_type=sm.get("type") or "Corrected",
                            reason=sm.get("reason", "Imported")
                        )

                # 9. Migrate Cashflow (DailyCashEntry)
                from transactions.models import DailyCashEntry
                for cf in cashflow_data:
                    cf_date = cf.get("date") or (cf.get("created_at")[:10] if cf.get("created_at") else None)
                    p_date = parse_date(cf_date)
                    entry_type = cf.get("entry_type") or cf.get("type") or "cash_in"
                    if DailyCashEntry.objects.filter(business=biz, date=p_date, entry_type=entry_type).exists():
                        continue
                    
                    DailyCashEntry.objects.create(
                        business=biz,
                        date=p_date,
                        entry_type=entry_type,
                        amount=Decimal(str(cf.get("amount") or 0)),
                        notes=cf.get("notes") or cf.get("reason") or "Imported"
                    )

            return Response({"success": True, "message": "Bulk import saved successfully"})
        except Exception as err:
            return Response({"error": str(err)}, status=status.HTTP_400_BAD_REQUEST)
