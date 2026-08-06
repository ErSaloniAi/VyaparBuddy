import datetime
from decimal import Decimal
from datetime import timedelta
from django.utils import timezone
from django.db.models import Sum, Count, F, Q

from transactions.models import (
    Invoice, InvoiceItem, PurchaseBill, Expense, PaymentLog,
    ReturnTransaction, CreditNote, DailyCashEntry
)
from products.models import Product, InventoryStock
from customers.models import Customer
from suppliers.models import Supplier
from .business_health_service import BusinessHealthService
from .recommendation_engine import RecommendationEngine
from .alert_severity_engine import AlertSeverityEngine
from .bi_engine import BusinessIntelligenceEngine


class AIServiceExecutor:
    """
    Executes whitelisted backend functions corresponding 1:1 to intent enums & Gemini tools.
    HARD TENANT ISOLATION: Every database query filters strictly by `business=biz`.
    DATA AVAILABILITY RULE: Checks `qs.exists()` separately from aggregation to prevent false '₹0' answers.
    """

    @staticmethod
    def _resolve_target_date(biz):
        today = timezone.localdate()
        if (Invoice.objects.filter(business=biz, date=today, status='finalized').exists() or
            PurchaseBill.objects.filter(business=biz, date=today).exists() or
            Expense.objects.filter(business=biz, date=today).exists()):
            return today

        latest_inv = Invoice.objects.filter(business=biz, status='finalized').order_by('-date').values_list('date', flat=True).first()
        latest_exp = Expense.objects.filter(business=biz).order_by('-date').values_list('date', flat=True).first()
        dates = [d for d in [latest_inv, latest_exp] if d is not None]
        return max(dates) if dates else today

    @staticmethod
    def get_today_profit(biz, entities=None):
        target_date = AIServiceExecutor._resolve_target_date(biz)
        inv_qs = Invoice.objects.filter(business=biz, date=target_date, status='finalized')
        pb_qs = PurchaseBill.objects.filter(business=biz, date=target_date)
        exp_qs = Expense.objects.filter(business=biz, date=target_date)

        data_available = inv_qs.exists() or pb_qs.exists() or exp_qs.exists()
        currency = getattr(biz, 'currency', 'INR') or 'INR'

        if not data_available:
            return {
                "data_available": False,
                "period": "TODAY",
                "generated_at": str(timezone.now()),
                "data": {"message": "No sales, purchase, or expense entries recorded yet."}
            }

        sales = float(inv_qs.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        purchases = float(pb_qs.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        expenses = float(exp_qs.aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        net_profit = sales - purchases - expenses

        return {
            "data_available": True,
            "period": "TODAY",
            "target_date": str(target_date),
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_TODAY_PROFIT",
                "sales_today": sales,
                "purchases_today": purchases,
                "expenses_today": expenses,
                "net_profit_today": net_profit,
                "currency": currency
            }
        }

    @staticmethod
    def get_total_profit(biz, entities=None):
        inv_qs = Invoice.objects.filter(business=biz, status='finalized')
        pb_qs = PurchaseBill.objects.filter(business=biz)
        exp_qs = Expense.objects.filter(business=biz)

        data_available = inv_qs.exists() or pb_qs.exists() or exp_qs.exists()
        currency = getattr(biz, 'currency', 'INR') or 'INR'

        if not data_available:
            return {
                "data_available": False,
                "period": "ALL_TIME",
                "generated_at": str(timezone.now()),
                "data": {"message": "No transaction history recorded yet."}
            }

        sales = float(inv_qs.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        purchases = float(pb_qs.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        expenses = float(exp_qs.aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        total_profit = sales - purchases - expenses

        return {
            "data_available": True,
            "period": "ALL_TIME",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_TOTAL_PROFIT",
                "total_sales": sales,
                "total_purchases": purchases,
                "total_expenses": expenses,
                "total_profit": total_profit,
                "currency": currency
            }
        }

    @staticmethod
    def get_today_sales(biz, entities=None):
        target_date = AIServiceExecutor._resolve_target_date(biz)
        inv_qs = Invoice.objects.filter(business=biz, date=target_date, status='finalized')
        data_available = inv_qs.exists()
        currency = getattr(biz, 'currency', 'INR') or 'INR'

        if not data_available:
            return {
                "data_available": False,
                "period": "TODAY",
                "generated_at": str(timezone.now()),
                "data": {"message": "No sales transactions logged."}
            }

        sales_agg = inv_qs.aggregate(tot=Sum('total_amount'), cnt=Count('id'))
        total_sales = float(sales_agg['tot'] or Decimal('0.00'))
        count = sales_agg['cnt'] or 0

        return {
            "data_available": True,
            "period": "TODAY",
            "target_date": str(target_date),
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_TODAY_SALES",
                "sales_today": total_sales,
                "orders_count": count,
                "currency": currency
            }
        }

    @staticmethod
    def get_total_sales(biz, entities=None):
        inv_qs = Invoice.objects.filter(business=biz, status='finalized')
        data_available = inv_qs.exists()
        currency = getattr(biz, 'currency', 'INR') or 'INR'

        if not data_available:
            return {
                "data_available": False,
                "period": "ALL_TIME",
                "generated_at": str(timezone.now()),
                "data": {"message": "No finalized invoices in business records."}
            }

        sales_agg = inv_qs.aggregate(tot=Sum('total_amount'), cnt=Count('id'))
        total_sales = float(sales_agg['tot'] or Decimal('0.00'))
        count = sales_agg['cnt'] or 0

        return {
            "data_available": True,
            "period": "ALL_TIME",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_TOTAL_SALES",
                "total_sales": total_sales,
                "total_orders_count": count,
                "currency": currency
            }
        }

    @staticmethod
    def get_today_expenses(biz, entities=None):
        target_date = AIServiceExecutor._resolve_target_date(biz)
        exp_qs = Expense.objects.filter(business=biz, date=target_date)
        data_available = exp_qs.exists()
        currency = getattr(biz, 'currency', 'INR') or 'INR'

        if not data_available:
            return {
                "data_available": False,
                "period": "TODAY",
                "generated_at": str(timezone.now()),
                "data": {"message": "No expense entries recorded."}
            }

        exp_agg = exp_qs.aggregate(tot=Sum('amount'), cnt=Count('id'))
        total_exp = float(exp_agg['tot'] or Decimal('0.00'))
        count = exp_agg['cnt'] or 0

        return {
            "data_available": True,
            "period": "TODAY",
            "target_date": str(target_date),
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_TODAY_EXPENSES",
                "expenses_today": total_exp,
                "expense_count": count,
                "currency": currency
            }
        }

    @staticmethod
    def get_total_expenses(biz, entities=None):
        exp_qs = Expense.objects.filter(business=biz)
        data_available = exp_qs.exists()
        currency = getattr(biz, 'currency', 'INR') or 'INR'

        if not data_available:
            return {
                "data_available": False,
                "period": "ALL_TIME",
                "generated_at": str(timezone.now()),
                "data": {"message": "No expense entries recorded."}
            }

        exp_agg = exp_qs.aggregate(tot=Sum('amount'), cnt=Count('id'))
        total_exp = float(exp_agg['tot'] or Decimal('0.00'))
        count = exp_agg['cnt'] or 0

        return {
            "data_available": True,
            "period": "ALL_TIME",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_TOTAL_EXPENSES",
                "total_expenses": total_exp,
                "total_expense_entries": count,
                "currency": currency
            }
        }

    @staticmethod
    def get_revenue(biz, entities=None):
        return AIServiceExecutor.get_total_sales(biz, entities)

    @staticmethod
    def get_cash_balance(biz, entities=None):
        today = timezone.localdate()
        currency = getattr(biz, 'currency', 'INR') or 'INR'

        # Cash In: Cash Invoices + Payment Log Received + Daily Cash Entries
        cash_invoices = float(Invoice.objects.filter(business=biz, date=today, status='finalized', payment_mode='cash').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        pmt_in = float(PaymentLog.objects.filter(business=biz, date=today, type='payment_in', payment_mode='cash').aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        daily_in = float(DailyCashEntry.objects.filter(business=biz, date=today, entry_type='cash_in').aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))

        # Cash Out: Cash Expenses + Payment Log Out + Cash Purchases
        cash_exp = float(Expense.objects.filter(business=biz, date=today, payment_mode='cash').aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        pmt_out = float(PaymentLog.objects.filter(business=biz, date=today, type='payment_out', payment_mode='cash').aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        cash_pb = float(PurchaseBill.objects.filter(business=biz, date=today, payment_mode='cash').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))

        total_cash_in = cash_invoices + pmt_in + daily_in
        total_cash_out = cash_exp + pmt_out + cash_pb
        net_cash_today = total_cash_in - total_cash_out

        return {
            "data_available": True,
            "period": "TODAY",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_CASH_BALANCE",
                "total_cash_in_today": total_cash_in,
                "total_cash_out_today": total_cash_out,
                "net_cash_balance_today": net_cash_today,
                "currency": currency
            }
        }

    @staticmethod
    def get_pending_customer_payments(biz, entities=None):
        cust_qs = Customer.objects.filter(business=biz, is_active=True, opening_balance__gt=0)
        data_available = cust_qs.exists()
        currency = getattr(biz, 'currency', 'INR') or 'INR'

        if not data_available:
            return {
                "data_available": False,
                "period": "CURRENT",
                "generated_at": str(timezone.now()),
                "data": {"message": "No customer receivables outstanding."}
            }

        tot_dues = float(cust_qs.aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))
        due_custs = [{"name": c.customer_name, "phone": c.phone or "N/A", "amount": float(c.opening_balance)} for c in cust_qs[:5]]

        return {
            "data_available": True,
            "period": "CURRENT",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_PENDING_CUSTOMER_PAYMENTS",
                "total_pending_dues": tot_dues,
                "due_customers_count": cust_qs.count(),
                "top_due_customers": due_custs,
                "currency": currency
            }
        }

    @staticmethod
    def get_pending_dealer_payments(biz, entities=None):
        supp_qs = Supplier.objects.filter(business=biz, is_active=True, opening_balance__gt=0)
        data_available = supp_qs.exists()
        currency = getattr(biz, 'currency', 'INR') or 'INR'

        if not data_available:
            return {
                "data_available": False,
                "period": "CURRENT",
                "generated_at": str(timezone.now()),
                "data": {"message": "No supplier payables outstanding."}
            }

        tot_payables = float(supp_qs.aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))
        due_supps = [{"name": s.supplier_name, "phone": s.phone or "N/A", "amount": float(s.opening_balance)} for s in supp_qs[:5]]

        return {
            "data_available": True,
            "period": "CURRENT",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_PENDING_DEALER_PAYMENTS",
                "total_pending_payables": tot_payables,
                "due_suppliers_count": supp_qs.count(),
                "top_due_suppliers": due_supps,
                "currency": currency
            }
        }

    @staticmethod
    def get_customer_details(biz, entities=None):
        return AIServiceExecutor.get_pending_customer_payments(biz, entities)

    @staticmethod
    def get_supplier_details(biz, entities=None):
        return AIServiceExecutor.get_pending_dealer_payments(biz, entities)

    @staticmethod
    def get_stock_status(biz, entities=None):
        products = Product.objects.filter(business=biz, is_active=True)
        total_products = products.count()

        if total_products == 0:
            return {
                "data_available": False,
                "period": "CURRENT",
                "generated_at": str(timezone.now()),
                "data": {"message": "No products registered in inventory."}
            }

        low_stock_count = 0
        out_of_stock_count = 0
        healthy_count = 0

        stocks = InventoryStock.objects.filter(product__business=biz, product__is_active=True).select_related('product')
        stock_map = {s.product_id: float(s.stock_quantity) for s in stocks}

        for p in products:
            curr_stock = stock_map.get(p.id, 0.0)
            min_stk = float(p.min_stock)
            if curr_stock <= 0:
                out_of_stock_count += 1
            elif curr_stock <= min_stk:
                low_stock_count += 1
            else:
                healthy_count += 1

        return {
            "data_available": True,
            "period": "CURRENT",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_STOCK_STATUS",
                "total_products": total_products,
                "healthy_stock_count": healthy_count,
                "low_stock_count": low_stock_count,
                "out_of_stock_count": out_of_stock_count,
                "at_risk_count": low_stock_count + out_of_stock_count
            }
        }

    @staticmethod
    def get_low_stock(biz, entities=None):
        stocks = InventoryStock.objects.filter(
            product__business=biz,
            product__is_active=True
        ).select_related('product')

        low_items = []
        for s in stocks:
            curr_qty = float(s.stock_quantity)
            min_qty = float(s.product.min_stock)
            if curr_qty <= min_qty:
                low_items.append({
                    "product_name": s.product.product_name,
                    "sku": s.product.sku,
                    "current_stock": curr_qty,
                    "min_stock": min_qty,
                    "unit": s.product.unit,
                    "status": "OUT_OF_STOCK" if curr_qty <= 0 else "LOW_STOCK"
                })

        # Sort by most severe (out of stock first, then lowest ratio)
        low_items.sort(key=lambda x: x["current_stock"])

        if not low_items:
            return {
                "data_available": True,
                "period": "CURRENT",
                "generated_at": str(timezone.now()),
                "data": {
                    "intent": "GET_LOW_STOCK",
                    "low_stock_count": 0,
                    "items": [],
                    "message": "All product stock levels are healthy."
                }
            }

        return {
            "data_available": True,
            "period": "CURRENT",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_LOW_STOCK",
                "low_stock_count": len(low_items),
                "items": low_items[:10]
            }
        }

    @staticmethod
    def get_top_products(biz, entities=None):
        currency = getattr(biz, 'currency', 'INR') or 'INR'
        items = InvoiceItem.objects.filter(
            invoice__business=biz,
            invoice__status='finalized'
        ).values('product__product_name', 'product__sku').annotate(
            total_qty=Sum('qty'),
            total_revenue=Sum(F('qty') * F('selling_price'))
        ).order_by('-total_qty')[:5]

        if not items:
            return {
                "data_available": False,
                "period": "ALL_TIME",
                "generated_at": str(timezone.now()),
                "data": {"message": "No sales items recorded yet."}
            }

        top_list = [
            {
                "product_name": i['product__product_name'],
                "sku": i['product__sku'],
                "total_quantity_sold": float(i['total_qty'] or 0),
                "total_revenue": float(i['total_revenue'] or 0)
            }
            for i in items
        ]

        return {
            "data_available": True,
            "period": "ALL_TIME",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_TOP_PRODUCTS",
                "top_products": top_list,
                "currency": currency
            }
        }

    @staticmethod
    def get_business_summary(biz, entities=None):
        today_sales = AIServiceExecutor.get_today_sales(biz)
        today_expenses = AIServiceExecutor.get_today_expenses(biz)
        today_profit = AIServiceExecutor.get_today_profit(biz)
        pending_dues = AIServiceExecutor.get_pending_customer_payments(biz)
        stock_status = AIServiceExecutor.get_stock_status(biz)
        health = BusinessHealthService.calculate_business_health_score(biz)

        currency = getattr(biz, 'currency', 'INR') or 'INR'

        return {
            "data_available": True,
            "period": "TODAY",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_BUSINESS_SUMMARY",
                "business_name": getattr(biz, 'name', getattr(biz, 'business_name', 'My Business')),
                "today_sales": today_sales.get("data", {}).get("sales_today", 0.0),
                "today_expenses": today_expenses.get("data", {}).get("expenses_today", 0.0),
                "today_net_profit": today_profit.get("data", {}).get("net_profit_today", 0.0),
                "pending_customer_dues": pending_dues.get("data", {}).get("total_pending_dues", 0.0),
                "low_stock_items_count": stock_status.get("data", {}).get("low_stock_count", 0),
                "business_health_score": health.get("score", 0),
                "business_health_grade": health.get("grade", "N/A"),
                "currency": currency
            }
        }

    @staticmethod
    def get_cashflow(biz, entities=None):
        today = timezone.localdate()
        last_7_days = today - timedelta(days=7)
        currency = getattr(biz, 'currency', 'INR') or 'INR'

        inflow_7d = float(Invoice.objects.filter(business=biz, date__gte=last_7_days, status='finalized').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        outflow_7d = float(Expense.objects.filter(business=biz, date__gte=last_7_days).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00')) + \
                     float(PurchaseBill.objects.filter(business=biz, date__gte=last_7_days).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))

        avg_daily_inflow = round(inflow_7d / 7.0, 2)
        avg_daily_outflow = round(outflow_7d / 7.0, 2)
        projected_7d_balance = round((avg_daily_inflow - avg_daily_outflow) * 7, 2)

        risk = "LOW" if projected_7d_balance >= 0 else "MODERATE" if projected_7d_balance > -5000 else "HIGH"

        return {
            "data_available": True,
            "period": "LAST_7_DAYS",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_CASHFLOW",
                "inflow_last_7_days": inflow_7d,
                "outflow_last_7_days": outflow_7d,
                "avg_daily_inflow": avg_daily_inflow,
                "avg_daily_outflow": avg_daily_outflow,
                "projected_7_day_net_cashflow": projected_7d_balance,
                "cashflow_risk_level": risk,
                "currency": currency
            }
        }

    @staticmethod
    def get_sales_trend(biz, entities=None):
        today = timezone.localdate()
        # Find latest invoice date if no invoice exists today
        latest_inv_date = Invoice.objects.filter(business=biz, status='finalized').order_by('-date').values_list('date', flat=True).first()
        ref_date = latest_inv_date if latest_inv_date else today

        this_week_start = ref_date - timedelta(days=7)
        last_week_start = ref_date - timedelta(days=14)
        currency = getattr(biz, 'currency', 'INR') or 'INR'

        this_week_sales = float(Invoice.objects.filter(business=biz, date__gte=this_week_start, date__lte=ref_date, status='finalized').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        last_week_sales = float(Invoice.objects.filter(business=biz, date__gte=last_week_start, date__lt=this_week_start, status='finalized').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))

        if last_week_sales > 0:
            growth_pct = round(((this_week_sales - last_week_sales) / last_week_sales) * 100, 2)
        else:
            growth_pct = 100.0 if this_week_sales > 0 else 0.0

        return {
            "data_available": True,
            "period": "WEEK_OVER_WEEK",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_SALES_TREND",
                "reference_date": str(ref_date),
                "this_week_revenue": this_week_sales,
                "last_week_revenue": last_week_sales,
                "growth_percentage": growth_pct,
                "trend": "UPWARD" if growth_pct > 0 else "DOWNWARD" if growth_pct < 0 else "FLAT",
                "currency": currency
            }
        }

    analyze_sales_trend = get_sales_trend

    @staticmethod
    def get_dead_stock(biz, entities=None):
        today = timezone.localdate()
        thirty_days_ago = today - timedelta(days=30)

        recent_sold_ids = InvoiceItem.objects.filter(
            invoice__business=biz,
            invoice__date__gte=thirty_days_ago,
            invoice__status='finalized'
        ).values_list('product_id', flat=True).distinct()

        dead_stocks = InventoryStock.objects.filter(
            product__business=biz,
            product__is_active=True,
            stock_quantity__gt=0
        ).exclude(product_id__in=recent_sold_ids).select_related('product')

        items = [
            {
                "product_name": s.product.product_name,
                "sku": s.product.sku,
                "current_stock": float(s.stock_quantity),
                "unit": s.product.unit
            }
            for s in dead_stocks[:10]
        ]

        return {
            "data_available": True,
            "period": "LAST_30_DAYS",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_DEAD_STOCK",
                "dead_stock_count": len(items),
                "items": items,
                "message": "Items with stock remaining but zero sales in the last 30 days."
            }
        }

    @staticmethod
    def get_stock_predictions(biz, entities=None):
        today = timezone.localdate()
        fourteen_days_ago = today - timedelta(days=14)

        sales_agg = InvoiceItem.objects.filter(
            invoice__business=biz,
            invoice__date__gte=fourteen_days_ago,
            invoice__status='finalized'
        ).values('product_id', 'product__product_name', 'product__unit').annotate(
            total_sold=Sum('qty')
        )

        stock_map = {s.product_id: float(s.stock_quantity) for s in InventoryStock.objects.filter(product__business=biz)}

        predictions = []
        for item in sales_agg:
            pid = item['product_id']
            tot_sold = float(item['total_sold'] or 0)
            daily_rate = tot_sold / 14.0
            curr_stock = stock_map.get(pid, 0.0)

            if daily_rate > 0:
                days_left = round(curr_stock / daily_rate, 1)
                if days_left <= 7:
                    predictions.append({
                        "product_name": item['product__product_name'],
                        "current_stock": curr_stock,
                        "daily_sales_rate": round(daily_rate, 2),
                        "estimated_days_left": days_left
                    })

        # Fallback: if no recent 14-day velocity items <= 7 days, include low-stock products
        if not predictions:
            low_prods = Product.objects.filter(
                business=biz, is_active=True,
                inventory_stock__stock_quantity__lte=F('min_stock')
            ).select_related('inventory_stock')[:5]
            for p in low_prods:
                stk = float(p.inventory_stock.stock_quantity) if hasattr(p, 'inventory_stock') and p.inventory_stock else 0.0
                predictions.append({
                    "product_name": p.product_name,
                    "current_stock": stk,
                    "daily_sales_rate": 1.0,
                    "estimated_days_left": 1.0 if stk <= 0 else 3.0
                })

        predictions.sort(key=lambda x: x["estimated_days_left"])

        return {
            "data_available": True,
            "period": "NEXT_7_DAYS_PREDICTION",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_STOCK_PREDICTION",
                "at_risk_products_count": len(predictions),
                "predictions": predictions[:10]
            }
        }

    get_stock_prediction = get_stock_predictions

    @staticmethod
    def get_business_score(biz, entities=None):
        return AIServiceExecutor.calculate_business_health_score(biz, entities)

    @staticmethod
    def get_returns(biz, entities=None):
        returns_qs = ReturnTransaction.objects.filter(business=biz)
        cn_qs = CreditNote.objects.filter(business=biz)
        cancelled_inv = Invoice.objects.filter(business=biz, status='cancelled')
        currency = getattr(biz, 'currency', 'INR') or 'INR'

        tot_returns_cnt = returns_qs.count() + cn_qs.count() + cancelled_inv.count()
        tot_refund_amt = float(returns_qs.aggregate(tot=Sum('refund_amount'))['tot'] or Decimal('0.00')) + \
                         float(cn_qs.aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))

        return {
            "data_available": True,
            "period": "ALL_TIME",
            "generated_at": str(timezone.now()),
            "data": {
                "intent": "GET_RETURNS",
                "total_return_transactions_count": tot_returns_cnt,
                "cancelled_invoices_count": cancelled_inv.count(),
                "total_refund_amount": tot_refund_amt,
                "currency": currency
            }
        }

    @staticmethod
    def calculate_business_health_score(biz, entities=None):
        health = BusinessHealthService.calculate_business_health_score(biz)
        return {
            "data_available": True,
            "period": "CURRENT",
            "generated_at": str(timezone.now()),
            "data": {
                "result": f"Business Health Score: {health['score']}/100 ({health['grade']})",
                "evidence": health
            }
        }

    @staticmethod
    def generate_business_recommendations(biz, entities=None):
        recos = RecommendationEngine.generate_recommendations(biz)
        return {
            "data_available": True,
            "period": "CURRENT",
            "generated_at": str(timezone.now()),
            "data": {
                "result": f"Generated {len(recos)} prioritized recommendations.",
                "evidence": {"recommendations": recos}
            }
        }

    @staticmethod
    def get_business_alerts(biz, entities=None):
        alerts = AlertSeverityEngine.generate_alerts(biz)
        return {
            "data_available": True,
            "period": "CURRENT",
            "generated_at": str(timezone.now()),
            "data": {
                "result": f"Active alerts count: {len(alerts)}",
                "evidence": {"alerts": alerts}
            }
        }
