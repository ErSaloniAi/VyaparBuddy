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

        # ─── SMART DATE RESOLUTION ─────────────────────────────────────────────
        # If no transactions (sales, purchases, or expenses) exist for today,
        # use the most recent date with actual data.
        import calendar as _cal
        has_data_today = (
            Invoice.objects.filter(business=business, date=today).exclude(status='cancelled').exists() or
            Expense.objects.filter(business=business, date=today).exists() or
            PurchaseBill.objects.filter(business=business, date=today).exists()
        )

        if has_data_today:
            active_date = today
        else:
            latest_inv = Invoice.objects.filter(business=business).exclude(status='cancelled').order_by('-date').values_list('date', flat=True).first()
            latest_exp = Expense.objects.filter(business=business).order_by('-date').values_list('date', flat=True).first()
            latest_pb = PurchaseBill.objects.filter(business=business).order_by('-date').values_list('date', flat=True).first()
            dates = [d for d in [latest_inv, latest_exp, latest_pb] if d is not None]
            active_date = max(dates) if dates else today

        # Month range: full calendar month of active_date, capped at today
        start_of_month = active_date.replace(day=1)
        last_day = _cal.monthrange(active_date.year, active_date.month)[1]
        month_end = min(active_date.replace(day=last_day), today)

        # ─── CARD 1: REVENUE (ACTIVE DATE & MONTH-TO-DATE) ────────────────────
        valid_invoices_today = Invoice.objects.filter(
            business=business,
            date=active_date
        ).exclude(status='cancelled')

        invoice_gross_today = valid_invoices_today.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')
        invoice_discounts_today = valid_invoices_today.aggregate(tot=Sum('discount'))['tot'] or Decimal('0.0000')
        tax_today = valid_invoices_today.aggregate(tot=Sum('tax_amount'))['tot'] or Decimal('0.0000')

        # Credit Notes (Returns) for active date
        returns_today = CreditNote.objects.filter(
            business=business,
            created_at__date=active_date
        ).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')

        # Net Revenue (active date)
        revenue_today = max(Decimal('0.0000'), invoice_gross_today - invoice_discounts_today - returns_today)

        # Month to Date Revenue Aggregation
        valid_invoices_month = Invoice.objects.filter(
            business=business,
            date__gte=start_of_month,
            date__lte=month_end
        ).exclude(status='cancelled')

        invoice_gross_month = valid_invoices_month.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')
        invoice_discounts_month = valid_invoices_month.aggregate(tot=Sum('discount'))['tot'] or Decimal('0.0000')
        returns_month = CreditNote.objects.filter(
            business=business,
            created_at__date__gte=start_of_month,
            created_at__date__lte=month_end
        ).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')

        revenue_this_month = max(Decimal('0.0000'), invoice_gross_month - invoice_discounts_month - returns_month)

        # Sales Mode Breakdown (active date)
        cash_sales_today = valid_invoices_today.filter(payment_mode='cash').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')
        credit_sales_today = valid_invoices_today.filter(payment_status='unpaid').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')
        upi_bank_sales_today = valid_invoices_today.filter(payment_mode__in=['upi', 'bank']).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')

        # ─── CARD 2: COST OF GOODS SOLD (COGS) & NET PROFIT ──────────────────
        cogs_expr = ExpressionWrapper(F('qty') * F('product__cost_price'), output_field=DecimalField(max_digits=15, decimal_places=4))
        cogs_today = InvoiceItem.objects.filter(
            invoice__business=business,
            invoice__date=active_date
        ).exclude(invoice__status='cancelled').aggregate(tot=Sum(cogs_expr))['tot'] or Decimal('0.0000')

        # Expenses (active date)
        exp_qs = Expense.objects.filter(business=business, date=active_date)
        expenses_today = exp_qs.aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')

        # Purchases (active date)
        purchases_today = PurchaseBill.objects.filter(business=business, date=active_date).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')

        # Accounting Net Profit Formula: Revenue - COGS - Expenses
        gross_profit = revenue_today - cogs_today
        net_profit = gross_profit - expenses_today

        gross_margin_pct = float(round((gross_profit / revenue_today * 100), 2)) if revenue_today > 0 else 0.0
        net_margin_pct = float(round((net_profit / revenue_today * 100), 2)) if revenue_today > 0 else 0.0

        # Expense Breakdown
        expense_by_cat = list(exp_qs.values('category').annotate(total=Sum('amount')).order_by('-total'))

        # ─── CARD 3: CASH & BANK LIQUIDITY (all-time net position) ───────────────
        # No opening_cash_balance field on BusinessProfile. Compute net position
        # as: all cash inflows (sales + PaymentLog in) - outflows (expenses + PaymentLog out)
        # Uses case-insensitive payment_mode matching ('Cash'/'cash'/'CASH' all match)
        all_inv_qs = Invoice.objects.filter(business=business).exclude(status='cancelled')
        all_exp_qs_full = Expense.objects.filter(business=business)

        total_cash_sales_all   = all_inv_qs.filter(payment_mode__iexact='cash').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')
        total_upi_sales_all    = all_inv_qs.filter(payment_mode__in=['upi','bank','UPI','Bank','BANK','UPI/QR']).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')
        total_cash_exp_all     = all_exp_qs_full.filter(payment_mode__iexact='cash').aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')
        total_bank_exp_all     = all_exp_qs_full.filter(payment_mode__in=['bank','upi','Bank','UPI','BANK']).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')

        all_pay_in  = PaymentLog.objects.filter(business=business, type='payment_in')
        all_pay_out = PaymentLog.objects.filter(business=business, type='payment_out')
        cash_in_all  = all_pay_in.filter(payment_mode__iexact='cash').aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')
        cash_out_all = all_pay_out.filter(payment_mode__iexact='cash').aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')
        bank_in_all  = all_pay_in.filter(payment_mode__in=['bank','upi','Bank','UPI','BANK']).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')
        bank_out_all = all_pay_out.filter(payment_mode__in=['bank','upi','Bank','UPI','BANK']).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.0000')

        cash_balance    = total_cash_sales_all + cash_in_all - cash_out_all - total_cash_exp_all
        bank_balance    = total_upi_sales_all + bank_in_all - bank_out_all - total_bank_exp_all
        total_liquidity = cash_balance + bank_balance


        # ─── BUSINESS HEALTH SCORE (0–100) ────────────────────────────────────
        rev_score = min(100, int((revenue_this_month / Decimal('50000.00')) * 100)) if revenue_this_month > 0 else (50 if revenue_today > 0 else 30)
        prof_score = min(100, max(0, int(net_margin_pct * 2 + 50))) if net_profit >= 0 else 20
        cash_score = 100 if total_liquidity > 0 else 40

        health_score = int(round(
            (rev_score * 0.40) +
            (prof_score * 0.40) +
            (cash_score * 0.20)
        ))

        health_band = "Excellent" if health_score >= 95 else ("Healthy" if health_score >= 80 else ("Warning" if health_score >= 60 else ("Poor" if health_score >= 40 else "Critical")))

        # ─── DATA SCIENCE: 7-DAY ROLLING TREND & MOVING AVERAGE ────────────────
        # Trend is built relative to active_date so it always shows real data
        trend_days = [active_date - timedelta(days=i) for i in range(6, -1, -1)]
        rolling_trend = []
        for d in trend_days:
            rev_d = Invoice.objects.filter(business=business, date=d).exclude(status='cancelled').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.0000')
            rolling_trend.append({"date": d.strftime("%a"), "revenue": float(rev_d)})

        total_7d_rev = sum(item["revenue"] for item in rolling_trend)
        moving_avg_7d = float(round(total_7d_rev / 7.0, 2))

        return {
            "success": True,
            "business_id": str(business.id),
            "date": str(active_date),
            "data_date": str(active_date),
            "today": str(today),

            "revenue_today": float(revenue_today),
            "sales_today": float(revenue_today),
            "revenue_this_month": float(revenue_this_month),
            "sales_this_month": float(revenue_this_month),

            "cogs_today": float(cogs_today),
            "net_profit": float(net_profit),
            "net_profit_today": float(net_profit),
            "net_cash_flow": float(net_profit),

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

            "business_health_score": health_score,
            "health_band": health_band,

            "gross_margin_pct": gross_margin_pct,
            "net_margin_pct": net_margin_pct,
            "rolling_revenue_trend": rolling_trend,
            "moving_avg_7d": moving_avg_7d,
            "expense_by_category": expense_by_cat,
        }

    @staticmethod
    def _get_empty_metrics():
        return {
            "success": False,
            "revenue_today": 0.0,
            "sales_today": 0.0,
            "revenue_this_month": 0.0,
            "sales_this_month": 0.0,
            "cogs_today": 0.0,
            "net_profit": 0.0,
            "net_profit_today": 0.0,
            "net_cash_flow": 0.0,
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
            "business_health_score": 100,
            "health_band": "Healthy",
            "gross_margin_pct": 0.0,
            "net_margin_pct": 0.0,
            "rolling_revenue_trend": [],
            "moving_avg_7d": 0.0,
            "expense_by_category": [],
        }
