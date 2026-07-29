from decimal import Decimal
from datetime import timedelta
from zoneinfo import ZoneInfo
from django.utils import timezone
from django.db import models
from django.db.models import Sum, Count, F, Q, ExpressionWrapper, DecimalField
from transactions.models import Invoice, InvoiceItem, PurchaseBill, Expense, PaymentLog, CreditNote
from products.models import Product, InventoryStock
from customers.models import Customer
from suppliers.models import Supplier

class DashboardService:
    @staticmethod
    def get_ai_low_stock_recommendations(business):
        if not business:
            return []

        low_stock_prods = Product.objects.filter(
            business=business,
            is_active=True,
            inventory_stock__stock_quantity__lte=F('min_stock')
        ).select_related('inventory_stock')[:5]

        recs = []
        for p in low_stock_prods:
            qty = float(p.inventory_stock.stock_quantity) if hasattr(p, 'inventory_stock') and p.inventory_stock else 0.0
            min_stk = float(p.min_stock or 5.0)
            suggested_reorder = max(10, int((min_stk - qty) * 2 + 5))
            severity = "CRITICAL" if qty <= 0 else "WARNING"

            msg = f"AI Forecast: Out of stock! Reorder at least {suggested_reorder} {p.unit or 'pcs'} immediately." if qty <= 0 \
                  else f"AI Forecast: Reorder at least {suggested_reorder} {p.unit or 'pcs'} to prevent stockout."

            recs.append({
                "id": str(p.id),
                "product_name": p.product_name,
                "sku": p.sku or "N/A",
                "stock_quantity": qty,
                "min_stock": min_stk,
                "unit": p.unit or "pcs",
                "severity": severity,
                "suggested_reorder_qty": suggested_reorder,
                "ai_recommendation": msg
            })

        return recs

    @staticmethod
    def get_ai_action_items(business, revenue_today=0, expenses_today=0):
        if not business:
            return []

        ai_actions = []

        # 1. Overdue Receivables Recommendations
        overdue_custs = Customer.objects.filter(
            business=business, is_active=True, opening_balance__gt=0
        ).order_by('-opening_balance')[:3]

        for c in overdue_custs:
            amt = float(c.opening_balance or 0)
            ai_actions.append({
                "id": f"ai-rec-cust-{c.id}",
                "title": f"Collect ₹{amt:,.0f} pending due from {c.customer_name or 'Customer'}",
                "type": "collection",
                "priority": "HIGH" if amt >= 5000 else "MEDIUM",
                "due": "Overdue",
                "action_type": "whatsapp_reminder",
                "action_payload": {
                    "phone": c.phone or "",
                    "name": c.customer_name or "",
                    "amount": amt
                }
            })

        # 2. Low Stock & Reorder Alerts
        low_stock_prods = Product.objects.filter(
            business=business, is_active=True,
            inventory_stock__stock_quantity__lte=F('min_stock')
        ).select_related('inventory_stock')[:3]

        for p in low_stock_prods:
            qty = float(p.inventory_stock.stock_quantity) if hasattr(p, 'inventory_stock') and p.inventory_stock else 0.0
            ai_actions.append({
                "id": f"ai-rec-prod-{p.id}",
                "title": f"Restock {p.product_name} (Only {qty:g} {p.unit or 'pcs'} remaining)",
                "type": "inventory",
                "priority": "CRITICAL" if qty <= 0 else "HIGH",
                "due": "Low Stock Alert",
                "action_type": "switch_tab_products",
                "action_payload": {
                    "product_name": p.product_name
                }
            })

        # 3. Supplier Payables Recommendations
        supps = Supplier.objects.filter(
            business=business, is_active=True, opening_balance__gt=0
        ).order_by('-opening_balance')[:2]

        for s in supps:
            amt = float(s.opening_balance or 0)
            ai_actions.append({
                "id": f"ai-rec-supp-{s.id}",
                "title": f"Pay supplier invoice for {s.supplier_name} (₹{amt:,.0f} due)",
                "type": "payment",
                "priority": "MEDIUM",
                "due": "Payment Due",
                "action_type": "open_drawer_purchase",
                "action_payload": {
                    "supplier_name": s.supplier_name
                }
            })

        # 4. Daily Sales Nudge (if 0 sales today)
        if revenue_today <= 0:
            ai_actions.append({
                "id": "ai-rec-sale-today",
                "title": "Record today's counter cash sales or create invoices",
                "type": "sale",
                "priority": "HIGH",
                "due": "Action Required",
                "action_type": "open_drawer_sale",
                "action_payload": {}
            })

        # 5. Expense Review Nudge
        if expenses_today > 0:
            ai_actions.append({
                "id": "ai-rec-exp-today",
                "title": f"Review today's logged expenses (₹{float(expenses_today):,.0f} total)",
                "type": "expense",
                "priority": "LOW",
                "due": "Review",
                "action_type": "open_drawer_expense",
                "action_payload": {}
            })

        return ai_actions

    @staticmethod
    def get_today_kpis(business):
        if not business:
            return DashboardService._get_empty_metrics()

        # 1. Timezone-aware date handling
        tz_str = getattr(business, 'timezone_pref', None) or "Asia/Kolkata"
        try:
            tz = ZoneInfo(tz_str)
            today = timezone.now().astimezone(tz).date()
        except Exception:
            today = timezone.localdate()

        # ─── CARD 1: REVENUE (TODAY) ──────────────────────────────────────────
        valid_invoices_today = Invoice.objects.filter(
            business=business,
            date=today
        ).exclude(status='cancelled')

        invoice_gross_today = valid_invoices_today.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')
        invoice_discounts_today = valid_invoices_today.aggregate(tot=Sum('discount'))['tot'] or Decimal('0.0000')
        tax_today = valid_invoices_today.aggregate(tot=Sum('tax_amount'))['tot'] or Decimal('0.0000')

        # Credit Notes (Returns) created today
        returns_today = CreditNote.objects.filter(
            business=business,
            created_at__date=today
        ).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')

        # Net Revenue Today
        revenue_today = max(Decimal('0.0000'), invoice_gross_today - invoice_discounts_today - returns_today)

        # Sales Mode Breakdown
        cash_sales_today = valid_invoices_today.filter(payment_mode='cash').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')
        credit_sales_today = valid_invoices_today.filter(payment_status='unpaid').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')
        upi_bank_sales_today = valid_invoices_today.filter(payment_mode__in=['upi', 'bank']).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')

        # ─── CARD 2: COST OF GOODS SOLD (COGS) & NET PROFIT ──────────────────
        cogs_expr = ExpressionWrapper(F('qty') * F('product__cost_price'), output_field=DecimalField(max_digits=15, decimal_places=4))
        cogs_today = InvoiceItem.objects.filter(
            invoice__business=business,
            invoice__date=today
        ).exclude(invoice__status='cancelled').aggregate(tot=Sum(cogs_expr))['tot'] or Decimal('0.0000')

        # Expenses Today
        exp_qs = Expense.objects.filter(business=business, date=today)
        expenses_today = exp_qs.aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')

        # Purchases Today
        purchases_today = PurchaseBill.objects.filter(business=business, date=today).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')

        # Accounting Net Profit Formula: Revenue - COGS - Expenses - Returns
        gross_profit = revenue_today - cogs_today
        net_profit = gross_profit - expenses_today

        gross_margin_pct = float(round((gross_profit / revenue_today * 100), 2)) if revenue_today > 0 else 0.0
        net_margin_pct = float(round((net_profit / revenue_today * 100), 2)) if revenue_today > 0 else 0.0

        # Expense Breakdown
        expense_by_cat = list(exp_qs.values('category').annotate(total=Sum('amount')).order_by('-total'))

        # ─── CARD 4: CASH & BANK LIQUIDITY ────────────────────────────────────
        opening_cash = Decimal(str(getattr(business, 'opening_cash_balance', 0) or 0))
        opening_bank = Decimal(str(getattr(business, 'opening_bank_balance', 0) or 0))

        collections_today = PaymentLog.objects.filter(business=business, date=today, type='payment_in')
        payouts_today = PaymentLog.objects.filter(business=business, date=today, type='payment_out')

        cash_in = collections_today.filter(payment_mode='cash').aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')
        cash_out = payouts_today.filter(payment_mode='cash').aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')
        cash_exp = exp_qs.filter(payment_mode='cash').aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')

        bank_in = collections_today.filter(payment_mode__in=['bank', 'upi']).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')
        bank_out = payouts_today.filter(payment_mode__in=['bank', 'upi']).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')
        bank_exp = exp_qs.filter(payment_mode__in=['bank', 'upi']).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')

        cash_balance = opening_cash + cash_sales_today + cash_in - cash_out - cash_exp
        bank_balance = opening_bank + upi_bank_sales_today + bank_in - bank_out - bank_exp
        total_liquidity = cash_balance + bank_balance

        # ─── CARD 5: PENDING RECEIVABLES & TOP 5 OVERDUE ──────────────────────
        cust_opening_due = Customer.objects.filter(business=business, is_active=True).aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.0000')
        unpaid_invoices_due = Invoice.objects.filter(
            business=business,
            payment_status__in=['unpaid', 'partial']
        ).exclude(status='cancelled').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')

        total_receivables = cust_opening_due + unpaid_invoices_due

        top_overdue_customers = list(
            Customer.objects.filter(business=business, is_active=True, opening_balance__gt=0)
            .order_by('-opening_balance')[:5]
            .values('id', 'customer_name', 'phone', 'opening_balance')
        )
        formatted_top_overdue = [
            {
                "id": str(c["id"]),
                "name": c["customer_name"] or "Unnamed",
                "phone": c["phone"] or "N/A",
                "amount": float(c["opening_balance"] or 0)
            }
            for c in top_overdue_customers
        ]

        # ─── CARD 6: INVENTORY HEALTH SCORE (0–100) ───────────────────────────
        all_products = Product.objects.filter(business=business, is_active=True)
        total_products = all_products.count()

        if total_products > 0:
            in_stock_count = all_products.filter(inventory_stock__stock_quantity__gt=0).count()
            low_stock_count = all_products.filter(inventory_stock__stock_quantity__lte=F('min_stock')).count()
            out_of_stock_count = all_products.filter(
                Q(inventory_stock__stock_quantity__lte=0) | Q(inventory_stock__isnull=True)
            ).count()

            stock_avail_ratio = (in_stock_count / total_products) * 100
            reorder_ratio = ((total_products - low_stock_count) / total_products) * 100
            inventory_health_score = int(round((stock_avail_ratio * 0.6) + (reorder_ratio * 0.4)))
        else:
            in_stock_count = 0
            low_stock_count = 0
            out_of_stock_count = 0
            inventory_health_score = 100

        inventory_status = "Healthy" if inventory_health_score >= 90 else ("Low Stock" if inventory_health_score >= 60 else "Critical")

        # ─── BUSINESS HEALTH SCORE (0–100) ────────────────────────────────────
        rev_score = min(100, int((revenue_today / Decimal('10000.00')) * 100)) if revenue_today > 0 else 50
        prof_score = min(100, max(0, int(net_margin_pct * 2 + 50))) if net_profit >= 0 else 20
        cash_score = 100 if total_liquidity > 0 else 30
        rec_score = max(0, 100 - int((total_receivables / Decimal('50000.00')) * 50)) if total_receivables > 0 else 100
        inv_score = inventory_health_score
        exp_score = max(0, 100 - int(float(expenses_today / revenue_today * 100))) if revenue_today > 0 else 70

        health_score = int(round(
            (rev_score * 0.20) +
            (prof_score * 0.25) +
            (cash_score * 0.20) +
            (rec_score * 0.15) +
            (inv_score * 0.10) +
            (exp_score * 0.10)
        ))

        health_band = "Excellent" if health_score >= 95 else ("Healthy" if health_score >= 80 else ("Warning" if health_score >= 60 else ("Poor" if health_score >= 40 else "Critical")))

        # ─── DATA SCIENCE: 7-DAY ROLLING TREND & MOVING AVERAGE ──────────────
        trend_days = [today - timedelta(days=i) for i in range(6, -1, -1)]
        rolling_trend = []
        for d in trend_days:
            rev_d = Invoice.objects.filter(business=business, date=d).exclude(status='cancelled').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')
            rolling_trend.append({"date": d.strftime("%a"), "revenue": float(rev_d)})

        total_7d_rev = sum(item["revenue"] for item in rolling_trend)
        moving_avg_7d = float(round(total_7d_rev / 7.0, 2))

        # ─── AI-RECOMMENDED ACTION ITEMS & LOW STOCK FORECASTS ────────────────
        ai_action_items = DashboardService.get_ai_action_items(business, revenue_today, expenses_today)
        ai_low_stock_recs = DashboardService.get_ai_low_stock_recommendations(business)

        return {
            "success": True,
            "business_id": str(business.id),
            "date": str(today),

            "revenue_today": float(revenue_today),
            "cogs_today": float(cogs_today),
            "net_profit": float(net_profit),
            "expenses_today": float(expenses_today),
            "purchases_today": float(purchases_today),

            "cash_sales_today": float(cash_sales_today),
            "credit_sales_today": float(credit_sales_today),
            "upi_bank_sales_today": float(upi_bank_sales_today),
            "tax_today": float(tax_today),
            "returns_today": float(returns_today),

            "cash_balance": float(cash_balance),
            "bank_balance": float(bank_balance),
            "total_liquidity": float(total_liquidity),

            "total_receivables": float(total_receivables),
            "top_overdue_customers": formatted_top_overdue,

            "inventory_health_score": inventory_health_score,
            "inventory_status": inventory_status,
            "total_products": total_products,
            "in_stock_count": in_stock_count,
            "low_stock_count": low_stock_count,
            "out_of_stock_count": out_of_stock_count,

            "business_health_score": health_score,
            "health_band": health_band,

            "gross_margin_pct": gross_margin_pct,
            "net_margin_pct": net_margin_pct,
            "rolling_revenue_trend": rolling_trend,
            "moving_avg_7d": moving_avg_7d,
            "expense_by_category": expense_by_cat,
            "ai_action_items": ai_action_items,
            "ai_low_stock_recommendations": ai_low_stock_recs
        }

    @staticmethod
    def _get_empty_metrics():
        return {
            "success": False,
            "revenue_today": 0.0,
            "cogs_today": 0.0,
            "net_profit": 0.0,
            "expenses_today": 0.0,
            "purchases_today": 0.0,
            "cash_sales_today": 0.0,
            "credit_sales_today": 0.0,
            "upi_bank_sales_today": 0.0,
            "tax_today": 0.0,
            "returns_today": 0.0,
            "cash_balance": 0.0,
            "bank_balance": 0.0,
            "total_liquidity": 0.0,
            "total_receivables": 0.0,
            "top_overdue_customers": [],
            "inventory_health_score": 100,
            "inventory_status": "Healthy",
            "total_products": 0,
            "in_stock_count": 0,
            "low_stock_count": 0,
            "out_of_stock_count": 0,
            "business_health_score": 100,
            "health_band": "Healthy",
            "gross_margin_pct": 0.0,
            "net_margin_pct": 0.0,
            "rolling_revenue_trend": [],
            "moving_avg_7d": 0.0,
            "expense_by_category": [],
            "ai_action_items": [],
            "ai_low_stock_recommendations": []
        }
