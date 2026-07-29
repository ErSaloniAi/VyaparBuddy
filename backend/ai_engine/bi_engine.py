from decimal import Decimal
from datetime import timedelta
from django.utils import timezone
from django.db.models import Sum, Count, F, Q, ExpressionWrapper, DecimalField

from transactions.models import Invoice, InvoiceItem, PurchaseBill, Expense, PaymentLog, CreditNote
from products.models import Product, InventoryStock
from customers.models import Customer
from suppliers.models import Supplier


class BusinessIntelligenceEngine:
    """
    Production AI Business Decision Engine for VyaparBuddy.
    Analyzes PostgreSQL business transactional data and generates proactive insights,
    stockout predictions, dead stock alerts, payment collection priorities, 7-day cashflow forecasts,
    a 100-point business health score, and structured action recommendations.
    """

    @classmethod
    def analyze_sales(cls, biz):
        today = timezone.localdate()
        date_7d_ago = today - timedelta(days=7)
        date_14d_ago = today - timedelta(days=14)
        date_30d_ago = today - timedelta(days=30)

        # Base Invoice Query
        valid_invoices = Invoice.objects.filter(business=biz).exclude(status='cancelled')

        # Time Period Sales
        rev_today = float(valid_invoices.filter(date=today).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        rev_this_week = float(valid_invoices.filter(date__gte=date_7d_ago).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        rev_last_week = float(valid_invoices.filter(date__gte=date_14d_ago, date__lt=date_7d_ago).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        rev_30d = float(valid_invoices.filter(date__gte=date_30d_ago).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))

        orders_30d = valid_invoices.filter(date__gte=date_30d_ago).count()
        avg_bill_value = float(round(rev_30d / orders_30d, 2)) if orders_30d > 0 else (rev_today if rev_today > 0 else 0.0)

        # Growth Percentage (This week vs Last week)
        if rev_last_week > 0:
            growth_pct = float(round(((rev_this_week - rev_last_week) / rev_last_week) * 100.0, 2))
        elif rev_this_week > 0:
            growth_pct = 100.0
        else:
            growth_pct = 0.0

        # Top 5 Best Selling Products (by quantity sold in last 30 days)
        top_items_qs = InvoiceItem.objects.filter(
            invoice__business=biz,
            invoice__date__gte=date_30d_ago
        ).exclude(invoice__status='cancelled').values('product__product_name', 'product__sku').annotate(
            total_qty=Sum('qty'),
            total_revenue=Sum(ExpressionWrapper(F('qty') * F('selling_price'), output_field=DecimalField(max_digits=15, decimal_places=4)))
        ).order_by('-total_qty')[:5]

        top_products = [
            {
                "name": item['product__product_name'] or "Unknown Item",
                "sku": item['product__sku'] or "N/A",
                "qty_sold": float(item['total_qty'] or 0),
                "revenue": float(item['total_revenue'] or 0)
            }
            for item in top_items_qs
        ]

        # Top 5 Slowest / Worst Selling Products (active products with lowest quantity sold in last 30 days)
        worst_items_qs = InvoiceItem.objects.filter(
            invoice__business=biz,
            invoice__date__gte=date_30d_ago
        ).exclude(invoice__status='cancelled').values('product__product_name', 'product__sku').annotate(
            total_qty=Sum('qty')
        ).order_by('total_qty')[:5]

        worst_products = [
            {
                "name": item['product__product_name'] or "Unknown Item",
                "sku": item['product__sku'] or "N/A",
                "qty_sold": float(item['total_qty'] or 0)
            }
            for item in worst_items_qs
        ]

        return {
            "revenue_today": rev_today,
            "revenue_this_week": rev_this_week,
            "revenue_last_week": rev_last_week,
            "revenue_30_days": rev_30d,
            "weekly_growth_pct": growth_pct,
            "average_bill_value": avg_bill_value,
            "orders_count_30d": orders_30d,
            "top_selling_products": top_products,
            "slow_moving_products": worst_products
        }

    @classmethod
    def analyze_profit(cls, biz):
        today = timezone.localdate()
        date_30d_ago = today - timedelta(days=30)

        # Revenue 30d
        sales_30d = float(Invoice.objects.filter(business=biz, date__gte=date_30d_ago).exclude(status='cancelled').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))

        # COGS 30d
        cogs_expr = ExpressionWrapper(F('qty') * F('product__cost_price'), output_field=DecimalField(max_digits=15, decimal_places=4))
        cogs_30d = float(InvoiceItem.objects.filter(
            invoice__business=biz,
            invoice__date__gte=date_30d_ago
        ).exclude(invoice__status='cancelled').aggregate(tot=Sum(cogs_expr))['tot'] or Decimal('0.00'))

        # Expenses 30d
        expenses_30d = float(Expense.objects.filter(business=biz, date__gte=date_30d_ago).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))

        # Net Profit & Margins
        gross_profit_30d = sales_30d - cogs_30d
        net_profit_30d = gross_profit_30d - expenses_30d
        net_margin_pct = float(round((net_profit_30d / sales_30d * 100.0), 2)) if sales_30d > 0 else 0.0

        # Expense anomaly detection (Compare this week expenses vs previous week)
        date_7d_ago = today - timedelta(days=7)
        date_14d_ago = today - timedelta(days=14)
        exp_this_week = float(Expense.objects.filter(business=biz, date__gte=date_7d_ago).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        exp_last_week = float(Expense.objects.filter(business=biz, date__gte=date_14d_ago, date__lt=date_7d_ago).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        exp_surge = (exp_this_week > exp_last_week * 1.25) and (exp_this_week > 1000)

        return {
            "revenue_30d": sales_30d,
            "cogs_30d": cogs_30d,
            "expenses_30d": expenses_30d,
            "gross_profit_30d": gross_profit_30d,
            "net_profit_30d": net_profit_30d,
            "net_margin_pct": net_margin_pct,
            "expense_surge_detected": exp_surge,
            "expenses_this_week": exp_this_week,
            "expenses_last_week": exp_last_week
        }

    @classmethod
    def analyze_inventory(cls, biz):
        today = timezone.localdate()
        date_30d_ago = today - timedelta(days=30)

        all_products = Product.objects.filter(business=biz, is_active=True).select_related('inventory_stock')
        stock_predictions = []
        dead_stock_items = []
        low_stock_count = 0
        out_of_stock_count = 0

        for prod in all_products:
            curr_stock = float(getattr(getattr(prod, 'inventory_stock', None), 'stock_quantity', 0))
            min_stk = float(prod.min_stock or 5.0)

            if curr_stock <= 0:
                out_of_stock_count += 1
            elif curr_stock <= min_stk:
                low_stock_count += 1

            # Total quantity sold in past 30 days
            sold_30d = float(InvoiceItem.objects.filter(
                invoice__business=biz,
                invoice__date__gte=date_30d_ago,
                product=prod
            ).exclude(invoice__status='cancelled').aggregate(tot=Sum('qty'))['tot'] or Decimal('0.00'))

            avg_daily_sales = sold_30d / 30.0

            # Predict Stockout Days
            if avg_daily_sales > 0:
                days_remaining = int(round(curr_stock / avg_daily_sales))
            else:
                days_remaining = 999  # No recent sales

            if days_remaining <= 7 or curr_stock <= min_stk:
                suggested_reorder = max(10, int(round((min_stk - curr_stock) * 2 + (avg_daily_sales * 14))))
                severity = "CRITICAL" if (days_remaining <= 3 or curr_stock <= 0) else "HIGH"
                stock_predictions.append({
                    "id": str(prod.id),
                    "product_name": prod.product_name,
                    "sku": prod.sku or "N/A",
                    "current_stock": curr_stock,
                    "min_stock": min_stk,
                    "avg_daily_sales": round(avg_daily_sales, 2),
                    "days_remaining": days_remaining if days_remaining != 999 else 0,
                    "severity": severity,
                    "suggested_reorder_qty": suggested_reorder,
                    "unit": prod.unit or "pcs"
                })

            # Dead Stock Detection: Products with stock > 0 and 0 sales in past 30 days
            if curr_stock > 0 and sold_30d == 0:
                dead_stock_items.append({
                    "id": str(prod.id),
                    "product_name": prod.product_name,
                    "sku": prod.sku or "N/A",
                    "current_stock": curr_stock,
                    "unit": prod.unit or "pcs",
                    "capital_tied_up": float(round(Decimal(str(curr_stock)) * prod.cost_price, 2)),
                    "inactive_days": 30
                })

        return {
            "total_products": len(all_products),
            "low_stock_count": low_stock_count,
            "out_of_stock_count": out_of_stock_count,
            "stock_predictions": stock_predictions,
            "dead_stock_items": dead_stock_items
        }

    @classmethod
    def analyze_receivables(cls, biz):
        due_customers = Customer.objects.filter(
            business=biz, is_active=True, opening_balance__gt=0
        ).order_by('-opening_balance')

        total_pending = float(Customer.objects.filter(business=biz, is_active=True).aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))
        
        # Add unpaid invoice totals
        unpaid_invoices_due = float(Invoice.objects.filter(
            business=biz, payment_status__in=['unpaid', 'partial']
        ).exclude(status='cancelled').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))

        total_receivables = total_pending + unpaid_invoices_due

        alerts = []
        for c in due_customers[:5]:
            amt = float(c.opening_balance or 0)
            priority = "CRITICAL" if amt >= 10000 else ("HIGH" if amt >= 2500 else "MEDIUM")
            alerts.append({
                "id": str(c.id),
                "customer_name": c.customer_name or "Unnamed Customer",
                "phone": c.phone or "N/A",
                "pending_amount": amt,
                "priority": priority,
                "delay_days": 30  # Standard billing cycle
            })

        return {
            "total_receivables": total_receivables,
            "due_customers_count": due_customers.count(),
            "payment_alerts": alerts
        }

    @classmethod
    def analyze_payables(cls, biz):
        due_suppliers = Supplier.objects.filter(
            business=biz, is_active=True, opening_balance__gt=0
        ).order_by('-opening_balance')

        total_payables = float(Supplier.objects.filter(business=biz, is_active=True).aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))

        alerts = []
        for s in due_suppliers[:5]:
            amt = float(s.opening_balance or 0)
            alerts.append({
                "id": str(s.id),
                "supplier_name": s.supplier_name or "Unnamed Supplier",
                "phone": s.phone or "N/A",
                "pending_amount": amt,
                "priority": "HIGH" if amt >= 10000 else "MEDIUM"
            })

        return {
            "total_payables": total_payables,
            "due_suppliers_count": due_suppliers.count(),
            "supplier_alerts": alerts
        }

    @classmethod
    def predict_cashflow(cls, biz):
        today = timezone.localdate()
        date_14d_ago = today - timedelta(days=14)

        # Inflows 14d
        sales_14d = float(Invoice.objects.filter(business=biz, date__gte=date_14d_ago).exclude(status='cancelled').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        col_14d = float(PaymentLog.objects.filter(business=biz, date__gte=date_14d_ago, type='payment_in').aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        avg_daily_inflow = (sales_14d + col_14d) / 14.0

        # Outflows 14d
        purch_14d = float(PurchaseBill.objects.filter(business=biz, date__gte=date_14d_ago).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        exp_14d = float(Expense.objects.filter(business=biz, date__gte=date_14d_ago).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        pay_14d = float(PaymentLog.objects.filter(business=biz, date__gte=date_14d_ago, type='payment_out').aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        avg_daily_outflow = (purch_14d + exp_14d + pay_14d) / 14.0

        daily_net = avg_daily_inflow - avg_daily_outflow

        # Current liquidity
        opening_cash = float(getattr(biz, 'opening_cash_balance', 0) or 0)
        opening_bank = float(getattr(biz, 'opening_bank_balance', 0) or 0)
        curr_liquidity = opening_cash + opening_bank + sales_14d + col_14d - purch_14d - exp_14d - pay_14d

        next_7_days = []
        proj_bal = curr_liquidity
        for i in range(1, 8):
            future_date = today + timedelta(days=i)
            proj_bal += daily_net
            next_7_days.append({
                "day": future_date.strftime("%a"),
                "date": str(future_date),
                "projected_inflow": round(avg_daily_inflow, 2),
                "projected_outflow": round(avg_daily_outflow, 2),
                "projected_balance": round(proj_bal, 2)
            })

        risk_level = "HIGH" if proj_bal < 0 else ("MEDIUM" if proj_bal < 5000 else "LOW")

        return {
            "current_liquidity": round(curr_liquidity, 2),
            "avg_daily_inflow": round(avg_daily_inflow, 2),
            "avg_daily_outflow": round(avg_daily_outflow, 2),
            "projected_7d_balance": round(proj_bal, 2),
            "risk_level": risk_level,
            "forecast_days": next_7_days
        }

    @classmethod
    def calculate_business_score(cls, biz):
        sales_analysis = cls.analyze_sales(biz)
        profit_analysis = cls.analyze_profit(biz)
        inventory_analysis = cls.analyze_inventory(biz)
        receivables_analysis = cls.analyze_receivables(biz)

        total_prods = inventory_analysis["total_products"]
        if total_prods == 0 and sales_analysis["revenue_30_days"] == 0:
            return {
                "business_score": 100,
                "score_band": "Setup Phase",
                "score_breakdown": {
                    "profit_health": {"score": 100, "weight": "40%", "reason": "Complete initial inventory & billing setup to activate live analytics."},
                    "sales_growth": {"score": 100, "weight": "25%", "reason": "No sales recorded yet. Log counter entries to track growth."},
                    "inventory_health": {"score": 100, "weight": "20%", "reason": "Inventory catalog empty."},
                    "payment_health": {"score": 100, "weight": "15%", "reason": "No customer receivables logged."}
                }
            }

        # 1. Profit Health (40% Weight)
        margin = profit_analysis["net_margin_pct"]
        if margin >= 20.0: prof_score = 100
        elif margin >= 10.0: prof_score = 80
        elif margin >= 0.0: prof_score = 60
        else: prof_score = 30
        prof_reason = f"Net profit margin is {margin:.1f}% over the last 30 days."

        # 2. Sales Growth (25% Weight)
        growth = sales_analysis["weekly_growth_pct"]
        if growth >= 10.0: sales_score = 100
        elif growth >= 0.0: sales_score = 80
        elif growth >= -10.0: sales_score = 60
        else: sales_score = 40
        sales_reason = f"Weekly sales growth is {growth:+.1f}% compared to last week."

        # 3. Inventory Health (20% Weight)
        low_stk = inventory_analysis["low_stock_count"]
        out_stk = inventory_analysis["out_of_stock_count"]
        if total_prods > 0:
            healthy_pct = max(0, 100 - int(((low_stk + out_stk) / float(total_prods)) * 100.0))
        else:
            healthy_pct = 100
        inv_score = healthy_pct
        inv_reason = f"{healthy_pct}% of catalog items are in healthy stock margins ({low_stk} low, {out_stk} out of stock)."

        # 4. Payment Health (15% Weight)
        rec = receivables_analysis["total_receivables"]
        rev_30d = sales_analysis["revenue_30_days"]
        if rev_30d > 0:
            rec_ratio = (rec / rev_30d) * 100.0
            if rec_ratio <= 15.0: pay_score = 100
            elif rec_ratio <= 30.0: pay_score = 80
            elif rec_ratio <= 50.0: pay_score = 60
            else: pay_score = 40
        else:
            pay_score = 75 if rec > 0 else 100
        pay_reason = f"Pending customer dues total ₹{rec:,.0f}."

        # Overall Business Score (Weighted)
        total_score = int(round(
            (prof_score * 0.40) +
            (sales_score * 0.25) +
            (inv_score * 0.20) +
            (pay_score * 0.15)
        ))

        band = "Excellent" if total_score >= 85 else ("Healthy" if total_score >= 70 else ("Warning" if total_score >= 50 else "Critical"))

        return {
            "business_score": total_score,
            "score_band": band,
            "score_breakdown": {
                "profit_health": {"score": prof_score, "weight": "40%", "reason": prof_reason},
                "sales_growth": {"score": sales_score, "weight": "25%", "reason": sales_reason},
                "inventory_health": {"score": inv_score, "weight": "20%", "reason": inv_reason},
                "payment_health": {"score": pay_score, "weight": "15%", "reason": pay_reason}
            }
        }

    @classmethod
    def generate_today_actions(cls, biz, language='en'):
        sales_analysis = cls.analyze_sales(biz)
        profit_analysis = cls.analyze_profit(biz)
        inventory_analysis = cls.analyze_inventory(biz)
        receivables_analysis = cls.analyze_receivables(biz)
        payables_analysis = cls.analyze_payables(biz)

        actions = []

        # 1. Stockout Predictions (CRITICAL / HIGH)
        for pred in inventory_analysis["stock_predictions"]:
            p_name = pred["product_name"]
            days = pred["days_remaining"]
            suggested = pred["suggested_reorder_qty"]
            unit = pred["unit"]

            if language == 'gu':
                title = f"{p_name} નો સ્ટોક પૂરો થવાના આરે છે ({days} દિવસ બાકી)"
                reason = f"હાલનો સ્ટોક: {pred['current_stock']} {unit}, સરેરાશ દૈનિક વેચાણ: {pred['avg_daily_sales']} {unit}"
                rec = f"તરત જ સપ્લાયર પાસે {suggested} {unit} ઓર્ડર કરો."
            elif language == 'hi':
                title = f"{p_name} का स्टॉक खत्म होने वाला है ({days} दिन शेष)"
                reason = f"वर्तमान स्टॉक: {pred['current_stock']} {unit}, औसत दैनिक बिक्री: {pred['avg_daily_sales']} {unit}"
                rec = f"तुरंत सप्लायर से {suggested} {unit} ऑर्डर करें।"
            else:
                title = f"Restock {p_name} — stock finishes in {days} days"
                reason = f"Current stock: {pred['current_stock']} {unit}, avg daily sales: {pred['avg_daily_sales']} {unit}"
                rec = f"Order {suggested} {unit} from supplier immediately."

            actions.append({
                "priority": pred["severity"],
                "category": "INVENTORY",
                "title": title,
                "reason": reason,
                "recommended_action": rec
            })

        # 2. Overdue Payment Collections (CRITICAL / HIGH)
        for p_alert in receivables_analysis["payment_alerts"]:
            c_name = p_alert["customer_name"]
            amt = p_alert["pending_amount"]

            if language == 'gu':
                title = f"{c_name} પાસેથી ₹{amt:,.0f} ની ઉધારી વસૂલ કરો"
                reason = f"બાકી રકમ ₹{amt:,.0f} 30+ દિવસથી ચૂકવવામાં આવી નથી."
                rec = f"{c_name} ને WhatsApp પેમેન્ટ રિમાઇન્ડર મોકલો."
            elif language == 'hi':
                title = f"{c_name} से ₹{amt:,.0f} का बकाया भुगतान लें"
                reason = f"बकाया राशि ₹{amt:,.0f} 30+ दिनों से लंबित है।"
                rec = f"{c_name} को WhatsApp पेमेंट रिमाइंडर भेजें।"
            else:
                title = f"Collect ₹{amt:,.0f} pending due from {c_name}"
                reason = f"Outstanding amount ₹{amt:,.0f} has been overdue for >30 days."
                rec = f"Send a WhatsApp collection reminder to {c_name}."

            actions.append({
                "priority": p_alert["priority"],
                "category": "RECEIVABLES",
                "title": title,
                "reason": reason,
                "recommended_action": rec
            })

        # 3. Dead Stock Promotion (MEDIUM)
        for d_item in inventory_analysis["dead_stock_items"][:2]:
            p_name = d_item["product_name"]
            tied_up = d_item["capital_tied_up"]

            if language == 'gu':
                title = f"{p_name} નો સ્ટોક છેલ્લા 30 દિવસથી વેચાયો નથી"
                reason = f"આ પ્રોડક્ટમાં ₹{tied_up:,.0f} ની મૂડી રોકાયેલી છે."
                rec = f"સ્ટોક ખાલી કરવા 15% ડિસ્કાઉન્ટ ઓફર શરૂ કરો."
            elif language == 'hi':
                title = f"{p_name} का स्टॉक पिछले 30 दिनों से निष्क्रिय है"
                reason = f"इस आइटम में ₹{tied_up:,.0f} की पूंजी फंसी हुई है।"
                rec = f"स्टॉक निकालने के लिए 15% डिस्काउंट अभियान शुरू करें।"
            else:
                title = f"{p_name} has been inactive for 30+ days"
                reason = f"₹{tied_up:,.0f} of capital is locked in unsold inventory."
                rec = f"Create a 15% discount clearance offer to free up cash."

            actions.append({
                "priority": "MEDIUM",
                "category": "DEAD_STOCK",
                "title": title,
                "reason": reason,
                "recommended_action": rec
            })

        # 4. Expense Surge Warning (HIGH)
        if profit_analysis["expense_surge_detected"]:
            this_wk = profit_analysis["expenses_this_week"]
            last_wk = profit_analysis["expenses_last_week"]
            if language == 'gu':
                title = f"આ અઠવાડિયે ખર્ચમાં {int(((this_wk - last_wk)/last_wk)*100)}% નો વધારો થયો છે"
                reason = f"આ અઠવાડિયાનો ખર્ચ ₹{this_wk:,.0f} (ગયા અઠવાડિયે ₹{last_wk:,.0f} હતો)."
                rec = "ખર્ચના કેટેગરી રિવ્યૂ કરો અને બિનજરૂરી ખર્ચ ઘટાડો."
            elif language == 'hi':
                title = f"इस सप्ताह खर्चों में {int(((this_wk - last_wk)/last_wk)*100)}% की वृद्धि हुई है"
                reason = f"इस सप्ताह का खर्च ₹{this_wk:,.0f} (पिछले सप्ताह ₹{last_wk:,.0f} था)।"
                rec = "खर्च कैटेगरी की समीक्षा करें और अनावश्यक खर्च कम करें।"
            else:
                title = f"Expenses surged by {int(((this_wk - last_wk)/last_wk)*100)}% this week"
                reason = f"This week's expenses total ₹{this_wk:,.0f} vs ₹{last_wk:,.0f} last week."
                rec = "Review recent expense logs and trim non-essential overheads."

            actions.append({
                "priority": "HIGH",
                "category": "EXPENSES",
                "title": title,
                "reason": reason,
                "recommended_action": rec
            })

        # Sort priority order: CRITICAL > HIGH > MEDIUM > LOW
        p_order = {"CRITICAL": 1, "HIGH": 2, "MEDIUM": 3, "LOW": 4}
        actions.sort(key=lambda a: p_order.get(a["priority"], 5))

        return actions

    @classmethod
    def get_full_intelligence(cls, biz, language='en'):
        sales = cls.analyze_sales(biz)
        profit = cls.analyze_profit(biz)
        inventory = cls.analyze_inventory(biz)
        receivables = cls.analyze_receivables(biz)
        payables = cls.analyze_payables(biz)
        cashflow = cls.predict_cashflow(biz)
        score_data = cls.calculate_business_score(biz)
        actions = cls.generate_today_actions(biz, language)

        return {
            "success": True,
            "business_id": str(biz.id),
            "business_name": getattr(biz, 'name', 'Your Business') or 'Your Business',
            "language": language,
            "timestamp": timezone.now().isoformat(),
            "business_score": score_data["business_score"],
            "score_band": score_data["score_band"],
            "score_breakdown": score_data["score_breakdown"],
            "today_actions": actions,
            "sales_intelligence": sales,
            "profit_intelligence": profit,
            "inventory_intelligence": inventory,
            "payment_receivables": receivables,
            "supplier_payables": payables,
            "cashflow_prediction": cashflow
        }
