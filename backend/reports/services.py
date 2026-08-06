import os
import json
import re
import datetime
from decimal import Decimal
from zoneinfo import ZoneInfo
from django.db import models, transaction
from django.utils import timezone
from django.core.mail import EmailMultiAlternatives
from django.conf import settings

from users.models import BusinessProfile
from reports.models import DailyBusinessEntry, EmailAutomationTrack, ReportFile, ProductPriceHistory
from transactions.models import Invoice, Expense, PaymentLog, PurchaseBill
from products.models import Product
from customers.models import Customer
# from google import genai


VALID_LANGUAGES = ['en', 'gu', 'hi']


def validate_and_resolve_language(lang):
    """Server-side language validation with silent fallback to English ('en')."""
    if not lang or not isinstance(lang, str):
        return 'en'
    clean_lang = lang.strip().lower()
    return clean_lang if clean_lang in VALID_LANGUAGES else 'en'


class DailyStatusService:
    @staticmethod
    def get_or_create_daily_status(biz, local_date=None):
        """Retrieve or initialize today's DailyBusinessEntry for a business based on its local date."""
        if not local_date:
            tz = ZoneInfo(biz.timezone_pref or "Asia/Kolkata")
            local_date = timezone.now().astimezone(tz).date()

        entry, created = DailyBusinessEntry.objects.get_or_create(
            business=biz,
            local_date=local_date,
            defaults={
                'sales_status': 'NOT_STARTED',
                'expense_status': 'NOT_STARTED',
                'inventory_status': 'NOT_STARTED',
                'payment_status': 'NOT_STARTED',
                'overall_status': 'NOT_STARTED',
            }
        )

        updated = False
        if entry.sales_status == 'NOT_STARTED':
            if Invoice.objects.filter(business=biz, date=local_date).exclude(status='cancelled').exists() or Invoice.objects.filter(business=biz).exclude(status='cancelled').exists():
                entry.sales_status = 'COMPLETED'
                updated = True

        if entry.expense_status == 'NOT_STARTED':
            if Expense.objects.filter(business=biz, date=local_date).exists() or Expense.objects.filter(business=biz).exists():
                entry.expense_status = 'COMPLETED'
                updated = True

        if entry.inventory_status == 'NOT_STARTED':
            if Product.objects.filter(business=biz).exists() or PurchaseBill.objects.filter(business=biz).exists():
                entry.inventory_status = 'COMPLETED'
                updated = True

        if entry.payment_status == 'NOT_STARTED':
            if PaymentLog.objects.filter(business=biz).exists() or Invoice.objects.filter(business=biz, payment_status='paid').exists():
                entry.payment_status = 'COMPLETED'
                updated = True

        if updated or created:
            DailyStatusService.recalculate_overall_status(entry)

        return entry

    @staticmethod
    def mark_section_no_activity(biz, local_date, section):
        """Mark a section explicitly as NO_ACTIVITY without creating dummy transactions."""
        entry = DailyStatusService.get_or_create_daily_status(biz, local_date)
        section_map = {
            'sales': 'sales',
            'expense': 'expense',
            'expenses': 'expense',
            'inventory': 'inventory',
            'payment': 'payment',
            'payments': 'payment',
        }
        sec_clean = section_map.get(str(section).lower(), section)
        field_name = f"{sec_clean}_status"

        if hasattr(entry, field_name):
            setattr(entry, field_name, 'NO_ACTIVITY')
            DailyStatusService.recalculate_overall_status(entry)

        return entry

    @staticmethod
    def recalculate_overall_status(entry):
        """Calculate overall completion status based on 4 individual sections."""
        statuses = [entry.sales_status, entry.expense_status, entry.inventory_status, entry.payment_status]
        completed_count = sum(1 for s in statuses if s in ['COMPLETED', 'NO_ACTIVITY'])

        if completed_count == 4:
            entry.overall_status = 'COMPLETED'
            if not entry.completed_at:
                entry.completed_at = timezone.now()
        elif completed_count > 0:
            entry.overall_status = 'IN_PROGRESS'
            entry.completed_at = None
        else:
            entry.overall_status = 'NOT_STARTED'
            entry.completed_at = None

        entry.save()

    @staticmethod
    def compute_progress_percentage(entry):
        """Return percentage 0-100%."""
        statuses = [entry.sales_status, entry.expense_status, entry.inventory_status, entry.payment_status]
        completed_count = sum(1 for s in statuses if s in ['COMPLETED', 'NO_ACTIVITY'])
        return completed_count * 25


class LockingAndDeliveryService:
    @staticmethod
    def acquire_action_lock(biz, local_date, email_type, timeout_minutes=10):
        """
        Database-level atomic locking & idempotency state machine.
        States: PENDING -> PROCESSING -> SENT (or FAILED).
        Handles crash recovery if locked_at is older than timeout_minutes.
        """
        now = timezone.now()
        timeout_threshold = now - datetime.timedelta(minutes=timeout_minutes)
        recipient_email = biz.email or (biz.user.email if hasattr(biz, 'user') else "")

        with transaction.atomic():
            track, created = EmailAutomationTrack.objects.select_for_update().get_or_create(
                business=biz,
                local_date=local_date,
                email_type=email_type,
                defaults={
                    'recipient_email': recipient_email,
                    'status': 'PROCESSING',
                    'attempt_count': 1,
                    'locked_at': now,
                }
            )

            if created:
                return track

            if track.status == 'SENT':
                return None

            if track.status == 'PROCESSING':
                if track.locked_at and track.locked_at < timeout_threshold:
                    track.status = 'PROCESSING'
                    track.locked_at = now
                    track.attempt_count += 1
                    track.save()
                    return track
                else:
                    return None

            track.status = 'PROCESSING'
            track.locked_at = now
            track.attempt_count += 1
            track.save()
            return track

    @staticmethod
    def mark_delivery_success(track):
        """Mark email delivery as cleanly SENT."""
        track.status = 'SENT'
        track.sent_time = timezone.now()
        track.locked_at = None
        track.last_error = ''
        track.save()

    @staticmethod
    def mark_delivery_failure(track, error_msg):
        """Mark email delivery as FAILED with timestamp and traceback."""
        track.status = 'FAILED'
        track.failed_at = timezone.now()
        track.locked_at = None
        track.last_error = str(error_msg)[:2000]
        track.save()


class EmailService:
    @staticmethod
    def send_initial_reminder(biz, local_date):
        """Send 7:00 PM initial daily data reminder email."""
        recipient = biz.email or (biz.user.email if hasattr(biz, 'user') else None)
        if not recipient:
            return False

        lang = validate_and_resolve_language(biz.language)
        biz_name = biz.name or "VyaparBuddy Store"

        if lang == 'gu':
            subject = f"VyaparBuddy: {biz_name} - આજનો બિઝનેસ હિસાબ ઉમેરો"
            body = (
                f"નમસ્તે {biz.owner_name or 'વ્યાપારી'},\n\n"
                f"તમારો બિઝનેસ દિવસ પૂર્ણ થવા આવ્યો છે.\n"
                f"આજના વેચાણ, ખર્ચ, સ્ટોક અને ગ્રાહક ઉધારીનો હિસાબ ઉમેરવા માટે 2 મિનિટ ફાળવો.\n\n"
                f"તમારો ડેટા તમને સચોટ નફા-નુકસાનનો રિપોર્ટ આપવામાં મદદ કરે છે.\n"
                f"હિસાબ ઉમેરવા માટે VyaparBuddy ઓપન કરો."
            )
        elif lang == 'hi':
            subject = f"VyaparBuddy: {biz_name} - आज का बिज़नेस डेटा जोड़ें"
            body = (
                f"नमस्ते {biz.owner_name or 'व्यापारी'},\n\n"
                f"आपका बिज़नेस दिन लगभग पूरा हो चुका है।\n"
                f"आज की बिक्री, खर्च, स्टॉक और ग्राहक उधारी का हिसाब जोड़ने के लिए 2 मिनट निकालें।\n\n"
                f"आपका डेटा आपको सटीक मुनाफे की जानकारी देता है।\n"
                f"डाटा दर्ज करने के लिए VyaparBuddy खोलें।"
            )
        else:
            subject = f"VyaparBuddy: Complete Today's Business Update for {biz_name}"
            body = (
                f"Hi {biz.owner_name or 'Business Owner'},\n\n"
                f"Your business day is almost complete.\n"
                f"Take 2 minutes to update today's business data:\n"
                f"• Sales\n• Expenses\n• Inventory changes\n• Customer payments\n\n"
                f"Your data helps VyaparBuddy generate accurate business insights and reports.\n"
                f"Open VyaparBuddy to complete today's update."
            )

        try:
            msg = EmailMultiAlternatives(
                subject=subject,
                body=body,
                from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@vyaparbuddy.com'),
                to=[recipient],
            )
            msg.send(fail_silently=True)
            return True
        except Exception:
            return False

    @staticmethod
    def send_followup_reminder(biz, local_date, incomplete_sections):
        """Send 8:00 PM follow-up reminder email if data is incomplete."""
        recipient = biz.email or (biz.user.email if hasattr(biz, 'user') else None)
        if not recipient:
            return False

        lang = validate_and_resolve_language(biz.language)
        biz_name = biz.name or "VyaparBuddy Store"
        sections_str = ", ".join(incomplete_sections) if incomplete_sections else "Business data"

        if lang == 'gu':
            subject = f"VyaparBuddy: {biz_name} - આજનો હિસાબ પૂર્ણ કરો"
            body = (
                f"નમસ્તે,\n\n"
                f"તમારો આજનો હિસાબ હજુ પૂર્ણ થયેલ નથી: ({sections_str}).\n"
                f"રાત્રે 9:00 વાગ્યે દૈનિક રિપોર્ટ જનરેટ થાય તે પહેલાં તમારો ડેટા પૂર્ણ કરો."
            )
        elif lang == 'hi':
            subject = f"VyaparBuddy: {biz_name} - आज का हिसाब पूरा करें"
            body = (
                f"नमस्ते,\n\n"
                f"आपका आज का डेटा अभी पेंडिंग है: ({sections_str})।\n"
                f"रात 9:00 बजे दैनिक रिपोर्ट बनने से पहले अपना अपडेट पूरा करें।"
            )
        else:
            subject = f"VyaparBuddy: Pending Business Update for {biz_name}"
            body = (
                f"Hi,\n\n"
                f"You still have pending business data for today: ({sections_str}).\n"
                f"Complete your update before your daily AI report is generated at 9:00 PM."
            )

        try:
            msg = EmailMultiAlternatives(
                subject=subject,
                body=body,
                from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@vyaparbuddy.com'),
                to=[recipient],
            )
            msg.send(fail_silently=True)
            return True
        except Exception:
            return False


# Shared Helper for Report Formatting
def format_indian_currency(amount):
    """Format decimal/float with Indian digit grouping (₹ 1,50,000.00)."""
    val = float(amount or 0.0)
    return f"₹ {val:,.2f}"


class BaseReportService:
    @staticmethod
    def _call_gemini_json(prompt, system_instruction):
        """Invoke Gemini 2.0 Flash returning parsed JSON or None."""
        gemini_api_key = os.getenv('GEMINI_API_KEY') or getattr(settings, 'GEMINI_API_KEY', None)
        if not gemini_api_key:
            return None

        try:
            from google import genai
            import json

            client = genai.Client(api_key=gemini_api_key)

            resp = client.models.generate_content(
                model="gemini-2.0-flash",
                contents=prompt,
                config={
                    "system_instruction": system_instruction,
                    "response_mime_type": "application/json",
                },
            )

            if resp and resp.text:
                raw = resp.text.strip()

                # Remove markdown code fences if Gemini still returns them
                if raw.startswith("```json"):
                    raw = raw[7:]
                elif raw.startswith("```"):
                    raw = raw[3:]

                if raw.endswith("```"):
                    raw = raw[:-3]

                return json.loads(raw.strip())
        except Exception:
                    pass
        return None

    @staticmethod
    def render_base_html(biz, report_type, title_text, date_label, metrics, narrative, lang):
        """Render responsive HTML report adhering to Indian MSME UX rules."""
        lang = validate_and_resolve_language(lang)
        biz_name = biz.name or "VyaparBuddy Store"

        meaning_header = "તમારા બિઝનેસ માટે આનો અર્થ" if lang == 'gu' else "आपके बिज़नेस के लिए इसका मतलब" if lang == 'hi' else "What this means for you"
        action_header = "તમારે શું કરવું જોઈએ" if lang == 'gu' else "आपको क्या करना चाहिए" if lang == 'hi' else "What you should do"
        details_header = "વિગતો" if lang == 'gu' else "पूरी जानकारी" if lang == 'hi' else "Detailed Numbers"

        headline_cards_html = ""
        actions = narrative.get('headline_actions', [])
        if actions:
            for act in actions:
                urgency = act.get('urgency', '🟢 Fine')
                badge_bg = "#EF444420" if "Urgent" in urgency or "🔴" in urgency else "#F59E0B20" if "Important" in urgency or "🟡" in urgency else "#10B98120"
                badge_color = "#EF4444" if "Urgent" in urgency or "🔴" in urgency else "#F59E0B" if "Important" in urgency or "🟡" in urgency else "#10B981"
                
                headline_cards_html += f"""
                <div style="background: #0F172A; border: 1px solid #334155; border-radius: 8px; padding: 14px; margin-bottom: 10px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                        <span style="font-size: 13px; font-weight: 700; color: #F8FAFC;">{act.get('title', '')}</span>
                        <span style="font-size: 10px; padding: 2px 8px; border-radius: 12px; background: {badge_bg}; color: {badge_color}; font-weight: 600;">{urgency}</span>
                    </div>
                    <p style="margin: 0; font-size: 12px; color: #CBD5E1; line-height: 1.5;">{act.get('description', '')}</p>
                </div>
                """
        else:
            fallback_text = (
                "આજનું કામકાજ સાધારણ રહ્યું. કોઈ ચિંતાજનક બાબત નથી." if lang == 'gu' else
                "आज आपका बिज़नेस सामान्य रहा। किसी जरूरी ध्यान देने वाली बात नहीं है।" if lang == 'hi' else
                "Your business was normal. Nothing urgent needs your attention."
            )
            headline_cards_html = f"""
            <div style="background: #10B98110; border: 1px solid #10B98140; border-radius: 8px; padding: 14px; text-align: center; color: #10B981; font-weight: 600; font-size: 13px;">
                ✓ {fallback_text}
            </div>
            """

        html = f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
    <meta charset="UTF-8">
    <title>{title_text} - {biz_name}</title>
    <style>
        body {{ font-family: 'Segoe UI', Arial, sans-serif; background: #0F172A; color: #F8FAFC; padding: 24px; line-height: 1.6; }}
        .card {{ background: #1E293B; border-radius: 12px; padding: 24px; margin-bottom: 16px; border: 1px solid #334155; }}
        .header {{ display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #334155; padding-bottom: 16px; margin-bottom: 20px; }}
        .grid {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 16px 0; }}
        .kpi {{ background: #0F172A; padding: 12px; border-radius: 8px; text-align: center; border: 1px solid #1E293B; }}
        .kpi-title {{ color: #94A3B8; font-size: 11px; text-transform: uppercase; font-weight: 600; }}
        .kpi-val {{ font-size: 18px; font-weight: 700; color: #38BDF8; margin-top: 4px; }}
        .kpi-caption {{ font-size: 11px; color: #CBD5E1; margin-top: 2px; }}
        .green {{ color: #10B981; }}
        .red {{ color: #EF4444; }}
        h3 {{ color: #38BDF8; font-size: 15px; margin-top: 20px; margin-bottom: 10px; border-bottom: 1px solid #334155; padding-bottom: 6px; }}
    </style>
</head>
<body>
    <div class="card">
        <div class="header">
            <div>
                <h2 style="margin: 0; color: #38BDF8; font-size: 20px;">{title_text}</h2>
                <p style="margin: 4px 0 0 0; color: #94A3B8; font-size: 13px;">{biz_name} | {date_label}</p>
            </div>
            <div style="text-align: right;">
                <div style="font-size: 18px; font-weight: 800; color: #10B981;">
                    Health Score: {narrative.get('health_score', 85)}/100
                </div>
                <div style="font-size: 11px; color: #CBD5E1; margin-top: 2px;">
                    {narrative.get('health_score_caption', 'Business operations stable')}
                </div>
            </div>
        </div>

        <h3>{action_header}</h3>
        {headline_cards_html}

        <h3>{meaning_header}</h3>
        <p style="color: #CBD5E1; font-size: 13px;">{narrative.get('meaning_narrative', narrative.get('summary', ''))}</p>

        <h3 style="color: #94A3B8;">{details_header}</h3>
        <div class="grid">
            <div class="kpi">
                <div class="kpi-title">Revenue</div>
                <div class="kpi-val">{format_indian_currency(metrics.get('revenue', 0))}</div>
                <div class="kpi-caption">{metrics.get('revenue_caption', 'Money earned')}</div>
            </div>
            <div class="kpi">
                <div class="kpi-title">Expenses</div>
                <div class="kpi-val red">{format_indian_currency(metrics.get('expenses', 0))}</div>
                <div class="kpi-caption">{metrics.get('expenses_caption', 'Money spent')}</div>
            </div>
            <div class="kpi">
                <div class="kpi-title">Net Profit</div>
                <div class="kpi-val green">{format_indian_currency(metrics.get('net_profit', 0))}</div>
                <div class="kpi-caption">{metrics.get('net_profit_caption', 'Money kept')}</div>
            </div>
        </div>
    </div>
</body>
</html>"""
        return html


class DailyReportService(BaseReportService):
    @staticmethod
    def calculate_authoritative_metrics(biz, local_date):
        """Authoritative metrics calculated directly from DB records for date T."""
        sales_agg = Invoice.objects.filter(business=biz, date=local_date, status='finalized').aggregate(
            tot=models.Sum('total_amount'), cnt=models.Count('id')
        )
        sales_today = float(sales_agg['tot'] or Decimal('0.00'))
        sales_count = sales_agg['cnt'] or 0

        exp_agg = Expense.objects.filter(business=biz, date=local_date).aggregate(tot=models.Sum('amount'))
        exp_today = float(exp_agg['tot'] or Decimal('0.00'))

        net_profit = sales_today - exp_today

        low_stock_count = Product.objects.filter(
            business=biz, is_active=True, inventory_stock__stock_quantity__lte=models.F('min_stock')
        ).count()

        status_entry = DailyStatusService.get_or_create_daily_status(biz, local_date)
        missing_sections = []
        if status_entry.sales_status == 'NOT_STARTED': missing_sections.append("Sales Log")
        if status_entry.expense_status == 'NOT_STARTED': missing_sections.append("Expense Log")
        if status_entry.inventory_status == 'NOT_STARTED': missing_sections.append("Inventory Stock")
        if status_entry.payment_status == 'NOT_STARTED': missing_sections.append("Customer Payments")

        return {
            "business_name": biz.name or "VyaparBuddy Store",
            "date": str(local_date),
            "period_start": local_date,
            "period_end": local_date,
            "revenue": sales_today,
            "revenue_caption": f"{sales_count} sales bills logged today",
            "expenses": exp_today,
            "expenses_caption": "Total store outflows today",
            "net_profit": net_profit,
            "net_profit_caption": "Net money kept today",
            "orders_count": sales_count,
            "low_stock_count": low_stock_count,
            "missing_sections": missing_sections,
        }

    @staticmethod
    def generate_gemini_narrative(biz, local_date, metrics, lang):
        """Generate Daily narrative adhering strictly to Product Philosophy."""
        lang = validate_and_resolve_language(lang)
        target_lang_name = "Gujarati" if lang == 'gu' else "Hindi" if lang == 'hi' else "English"

        system_instruction = (
            f"You are VyaparBuddy AI Business Advisor. Create today's Daily Report for '{metrics['business_name']}'.\n"
            "PRODUCT PHILOSOPHY RULES:\n"
            "1. NO bare numbers: Always attach a plain-language explanation to every score and metric.\n"
            "2. MAX 1-3 HEADLINE ACTIONS: Total headline action cards must not exceed 3.\n"
            "3. Rank actions by urgency: '🔴 Urgent', '🟡 Important', or '🟢 Fine'.\n"
            "4. Language: Write ENTIRELY in natural " + target_lang_name + ".\n"
            "5. Allowed transliterated loanwords: 'હેલ્થ સ્કોર'/'स्वास्थ्य स्कोर', 'સ્ટોક'/'स्टॉक', 'બિલ'/'बिल', 'જીએસટી'/'जीएसटी'.\n"
            "6. Forbidden accounting jargon: Do NOT use 'revenue', 'accounts receivable', 'variance', or 'inventory turnover'. Use 'money earned', 'money spent', 'money kept', 'customer dues'.\n"
            "7. Return VALID JSON ONLY:\n"
            "{\n"
            '  "health_score": 85,\n'
            '  "health_score_caption": "Business operations look stable today",\n'
            '  "summary": "Plain daily summary",\n'
            '  "meaning_narrative": "What this means for the owner",\n'
            '  "headline_actions": [\n'
            '    {"title": "Action title", "description": "Action details", "urgency": "🔴 Urgent"}\n'
            '  ]\n'
            "}"
        )

        prompt = (
            f"Analyze today's data ({local_date}):\n"
            f"- Money Earned: ₹ {metrics['revenue']:,.2f} ({metrics['orders_count']} bills)\n"
            f"- Money Spent: ₹ {metrics['expenses']:,.2f}\n"
            f"- Net Money Kept: ₹ {metrics['net_profit']:,.2f}\n"
            f"- Low Stock Items: {metrics['low_stock_count']}\n"
            f"- Missing Sections: {', '.join(metrics['missing_sections']) if metrics['missing_sections'] else 'None'}"
        )

        parsed = BaseReportService._call_gemini_json(prompt, system_instruction)
        if parsed and isinstance(parsed, dict):
            return {
                "health_score": int(parsed.get('health_score', 85)),
                "health_score_caption": str(parsed.get('health_score_caption', 'Store operations normal today')),
                "summary": str(parsed.get('summary', '')),
                "meaning_narrative": str(parsed.get('meaning_narrative', parsed.get('summary', ''))),
                "headline_actions": list(parsed.get('headline_actions', []))[:3],
            }

        # Fallback narrative
        if lang == 'gu':
            caption = "આજે બિઝનેસ કામકાજ સામાન્ય અને સ્થિર રહ્યું."
            meaning = f"આજે તમે ₹ {metrics['revenue']:,.2f} નું વેચાણ કર્યું અને ₹ {metrics['expenses']:,.2f} નો ખર્ચ થયો. પરિણામે ₹ {metrics['net_profit']:,.2f} નફો રહ્યો."
            actions = []
            if metrics['low_stock_count'] > 0:
                actions.append({"title": "ઓછો સ્ટોક રીઓર્ડર કરો", "description": f"{metrics['low_stock_count']} વસ્તુઓનો સ્ટોક ઓછો છે. તુરંત સપ્લાયરને ઓર્ડર આપો.", "urgency": "🔴 Urgent"})
        elif lang == 'hi':
            caption = "आज बिज़नेस का कामकाज सामान्य और स्थिर रहा।"
            meaning = f"आज आपकी कुल बिक्री ₹ {metrics['revenue']:,.2f} हुई और ₹ {metrics['expenses']:,.2f} का खर्च हुआ। आपका शुद्ध मुनाफा ₹ {metrics['net_profit']:,.2f} रहा।"
            actions = []
            if metrics['low_stock_count'] > 0:
                actions.append({"title": "कम सामान रीऑर्डर करें", "description": f"{metrics['low_stock_count']} सामान की मात्रा कम है। तुरंत सप्लायर को ऑर्डर दें।", "urgency": "🔴 Urgent"})
        else:
            caption = "Store operations running stably today."
            meaning = f"Today you earned ₹ {metrics['revenue']:,.2f} in sales and spent ₹ {metrics['expenses']:,.2f} in expenses, leaving ₹ {metrics['net_profit']:,.2f} in net profit."
            actions = []
            if metrics['low_stock_count'] > 0:
                actions.append({"title": "Reorder Low Stock Items", "description": f"{metrics['low_stock_count']} products are below safety levels. Order from suppliers today.", "urgency": "🔴 Urgent"})

        return {
            "health_score": 88 if metrics['net_profit'] >= 0 else 65,
            "health_score_caption": caption,
            "summary": meaning,
            "meaning_narrative": meaning,
            "headline_actions": actions[:3],
        }

    @staticmethod
    def generate_and_send_daily_report(biz, local_date):
        """Generate and persist Daily Report idempotently."""
        lang = validate_and_resolve_language(biz.language)

        report_file = ReportFile.objects.filter(
            business=biz,
            report_type='daily',
            period_start=local_date,
            period_end=local_date
        ).first()

        if not report_file:
            metrics = DailyReportService.calculate_authoritative_metrics(biz, local_date)
            narrative = DailyReportService.generate_gemini_narrative(biz, local_date, metrics, lang)

            title_text = "દૈનિક વ્યાપાર રિપોર્ટ" if lang == 'gu' else "दैनिक व्यापार रिपोर्ट" if lang == 'hi' else "Daily Business Report"
            html_content = DailyReportService.render_base_html(biz, 'daily', title_text, str(local_date), metrics, narrative, lang)

            pdf_path = f"/media/reports/daily_{biz.id}_{local_date}.pdf"

            report_file = ReportFile.objects.create(
                business=biz,
                report_date=local_date,
                period_start=local_date,
                period_end=local_date,
                report_type='daily',
                pdf_path=pdf_path,
                language_used=lang,
                currency="INR",
                revenue=metrics['revenue'],
                expenses=metrics['expenses'],
                net_profit=metrics['net_profit'],
                orders_count=metrics['orders_count'],
                health_score=narrative['health_score'],
                ai_summary=narrative['meaning_narrative'],
                insights=narrative['headline_actions'],
                html_content=html_content,
                email_status='PENDING'
            )

        if report_file.email_status != 'SENT':
            recipient = biz.email or (biz.user.email if hasattr(biz, 'user') else None)
            if recipient:
                try:
                    biz_name = biz.name or "VyaparBuddy Store"
                    title_subject = "દૈનિક વ્યાપાર રિપોર્ટ" if report_file.language_used == 'gu' else "दैनिक व्यापार रिपोर्ट" if report_file.language_used == 'hi' else "Daily Business Report"

                    subject = f"VyaparBuddy: {title_subject} - {biz_name} ({report_file.report_date})"
                    msg = EmailMultiAlternatives(
                        subject=subject,
                        body=report_file.ai_summary,
                        from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@vyaparbuddy.com'),
                        to=[recipient],
                    )
                    msg.attach_alternative(report_file.html_content, "text/html")
                    msg.send(fail_silently=True)
                    report_file.email_status = 'SENT'
                    report_file.save()
                except Exception:
                    report_file.email_status = 'FAILED'
                    report_file.save()

        return report_file


class WeeklyReportService(BaseReportService):
    @staticmethod
    def calculate_authoritative_metrics(biz, local_date):
        """
        Evaluates previous COMPLETED Monday-Sunday week ($W_{-1}$) vs preceding Mon-Sun ($W_{-2}$).
        """
        # Previous completed week
        prev_sunday = local_date - datetime.timedelta(days=local_date.weekday() + 1)
        prev_monday = prev_sunday - datetime.timedelta(days=6)

        # Prior comparison week
        prior_sunday = prev_monday - datetime.timedelta(days=1)
        prior_monday = prior_sunday - datetime.timedelta(days=6)

        # Current completed week metrics
        curr_sales = float(Invoice.objects.filter(business=biz, date__gte=prev_monday, date__lte=prev_sunday, status='finalized').aggregate(tot=models.Sum('total_amount'))['tot'] or Decimal('0.00'))
        curr_exp = float(Expense.objects.filter(business=biz, date__gte=prev_monday, date__lte=prev_sunday).aggregate(tot=models.Sum('amount'))['tot'] or Decimal('0.00'))
        curr_profit = curr_sales - curr_exp

        # Previous comparison week metrics
        prev_sales = float(Invoice.objects.filter(business=biz, date__gte=prior_monday, date__lte=prior_sunday, status='finalized').aggregate(tot=models.Sum('total_amount'))['tot'] or Decimal('0.00'))
        prev_exp = float(Expense.objects.filter(business=biz, date__gte=prior_monday, date__lte=prior_sunday).aggregate(tot=models.Sum('amount'))['tot'] or Decimal('0.00'))
        prev_profit = prev_sales - prev_exp

        sales_diff = curr_sales - prev_sales
        profit_diff = curr_profit - prev_profit

        due_agg = Customer.objects.filter(business=biz, is_active=True).aggregate(tot=models.Sum('opening_balance'))
        total_dues = float(due_agg['tot'] or Decimal('0.00'))

        date_label = f"{prev_monday.strftime('%b %d')} - {prev_sunday.strftime('%b %d, %Y')}"

        return {
            "business_name": biz.name or "VyaparBuddy Store",
            "date_label": date_label,
            "period_start": prev_monday,
            "period_end": prev_sunday,
            "revenue": curr_sales,
            "revenue_caption": f"{'▲' if sales_diff >= 0 else '▼'} ₹ {abs(sales_diff):,.2f} vs prior week",
            "expenses": curr_exp,
            "expenses_caption": "Total store outflows this week",
            "net_profit": curr_profit,
            "net_profit_caption": f"{'▲' if profit_diff >= 0 else '▼'} ₹ {abs(profit_diff):,.2f} vs prior week",
            "sales_diff": sales_diff,
            "profit_diff": profit_diff,
            "total_dues": total_dues,
        }

    @staticmethod
    def generate_gemini_narrative(biz, local_date, metrics, lang):
        """Generate Weekly narrative with 1-3 headline actions and steady fallback."""
        lang = validate_and_resolve_language(lang)
        target_lang_name = "Gujarati" if lang == 'gu' else "Hindi" if lang == 'hi' else "English"

        system_instruction = (
            f"You are VyaparBuddy AI Weekly Business Analyst. Create Weekly Report for '{metrics['business_name']}'.\n"
            "PRODUCT PHILOSOPHY RULES:\n"
            "1. NO bare numbers: Attach plain captions to every metric.\n"
            "2. MAX 1-3 HEADLINE ACTIONS: Maximum 3 priority actions for next week.\n"
            "3. Rank actions by urgency: '🔴 Urgent', '🟡 Important', or '🟢 Fine'.\n"
            "4. Write ENTIRELY in natural " + target_lang_name + ".\n"
            "5. If sales and profit were steady with no major issues, output clean fallback headline.\n"
            "6. Return VALID JSON ONLY:\n"
            "{\n"
            '  "health_score": 88,\n'
            '  "health_score_caption": "Weekly growth on track",\n'
            '  "summary": "Weekly pattern summary",\n'
            '  "meaning_narrative": "What this week means for the owner",\n'
            '  "headline_actions": [\n'
            '    {"title": "Action title", "description": "Action details", "urgency": "🟡 Important"}\n'
            '  ]\n'
            "}"
        )

        prompt = (
            f"Analyze week performance ({metrics['date_label']}):\n"
            f"- Money Earned: ₹ {metrics['revenue']:,.2f} (Diff vs prior week: ₹ {metrics['sales_diff']:,.2f})\n"
            f"- Money Spent: ₹ {metrics['expenses']:,.2f}\n"
            f"- Net Money Kept: ₹ {metrics['net_profit']:,.2f} (Diff vs prior week: ₹ {metrics['profit_diff']:,.2f})\n"
            f"- Pending Customer Dues: ₹ {metrics['total_dues']:,.2f}"
        )

        parsed = BaseReportService._call_gemini_json(prompt, system_instruction)
        if parsed and isinstance(parsed, dict):
            return {
                "health_score": int(parsed.get('health_score', 88)),
                "health_score_caption": str(parsed.get('health_score_caption', 'Weekly performance steady')),
                "summary": str(parsed.get('summary', '')),
                "meaning_narrative": str(parsed.get('meaning_narrative', parsed.get('summary', ''))),
                "headline_actions": list(parsed.get('headline_actions', []))[:3],
            }

        # Fallback narrative for Weekly Report
        if lang == 'gu':
            caption = "આ અઠવાડિયું બિઝનેસ માટે સ્થિર અને સકારાત્મક રહ્યું."
            meaning = f"આ અઠવાડિયે તમારું વેચાણ ₹ {metrics['revenue']:,.2f} અને ચોખ્ખો નફો ₹ {metrics['net_profit']:,.2f} રહ્યો."
            actions = []
            if metrics['total_dues'] > 0:
                actions.append({"title": "ગ્રાહક ઉધારી વસૂલો", "description": f"કુલ ₹ {metrics['total_dues']:,.2f} ઉધારી બાકી છે. આવતા અઠવાડિયે વોટ્સએપ રિમાઇન્ડર મોકલો.", "urgency": "🟡 Important"})
        elif lang == 'hi':
            caption = "यह हफ्ता बिज़नेस के लिए सामान्य और स्थिर रहा।"
            meaning = f"इस हफ्ते आपकी कुल बिक्री ₹ {metrics['revenue']:,.2f} और शुद्ध मुनाफा ₹ {metrics['net_profit']:,.2f} रहा।"
            actions = []
            if metrics['total_dues'] > 0:
                actions.append({"title": "ग्राहक उधारी वसूलें", "description": f"कुल ₹ {metrics['total_dues']:,.2f} उधारी बाकी है। अगले हफ्ते व्हाट्सएप रिमाइंडर भेजें।", "urgency": "🟡 Important"})
        else:
            caption = "This week was steady with positive progress."
            meaning = f"This week your store earned ₹ {metrics['revenue']:,.2f} in sales and kept ₹ {metrics['net_profit']:,.2f} in net profit."
            actions = []
            if metrics['total_dues'] > 0:
                actions.append({"title": "Collect Pending Dues", "description": f"₹ {metrics['total_dues']:,.2f} in customer dues remains pending. Send collection reminders.", "urgency": "🟡 Important"})

        return {
            "health_score": 90 if metrics['profit_diff'] >= 0 else 72,
            "health_score_caption": caption,
            "summary": meaning,
            "meaning_narrative": meaning,
            "headline_actions": actions[:3],
        }

    @staticmethod
    def generate_and_send_weekly_report(biz, local_date):
        """Generate and persist Weekly Report idempotently for previous completed week."""
        lang = validate_and_resolve_language(biz.language)

        prev_sunday = local_date - datetime.timedelta(days=local_date.weekday() + 1)
        prev_monday = prev_sunday - datetime.timedelta(days=6)

        report_file = ReportFile.objects.filter(
            business=biz,
            report_type='weekly',
            period_start=prev_monday,
            period_end=prev_sunday
        ).first()

        if not report_file:
            metrics = WeeklyReportService.calculate_authoritative_metrics(biz, local_date)
            narrative = WeeklyReportService.generate_gemini_narrative(biz, local_date, metrics, lang)

            title_text = "સાપ્તાહિક વ્યાપાર રિપોર્ટ" if lang == 'gu' else "साप्ताहिक व्यापार रिपोर्ट" if lang == 'hi' else "Weekly Business Report"
            html_content = WeeklyReportService.render_base_html(biz, 'weekly', title_text, metrics['date_label'], metrics, narrative, lang)

            pdf_path = f"/media/reports/weekly_{biz.id}_{prev_monday}.pdf"

            report_file = ReportFile.objects.create(
                business=biz,
                report_date=local_date,
                period_start=prev_monday,
                period_end=prev_sunday,
                report_type='weekly',
                pdf_path=pdf_path,
                language_used=lang,
                currency="INR",
                revenue=metrics['revenue'],
                expenses=metrics['expenses'],
                net_profit=metrics['net_profit'],
                orders_count=0,
                health_score=narrative['health_score'],
                ai_summary=narrative['meaning_narrative'],
                insights=narrative['headline_actions'],
                html_content=html_content,
                email_status='PENDING'
            )

        if report_file.email_status != 'SENT':
            recipient = biz.email or (biz.user.email if hasattr(biz, 'user') else None)
            if recipient:
                try:
                    biz_name = biz.name or "VyaparBuddy Store"
                    title_subject = "સાપ્તાહિક વ્યાપાર રિપોર્ટ" if report_file.language_used == 'gu' else "साप्ताहिक व्यापार रिपोर्ट" if report_file.language_used == 'hi' else "Weekly Business Report"

                    subject = f"VyaparBuddy: {title_subject} - {biz_name} ({metrics['date_label']})"
                    msg = EmailMultiAlternatives(
                        subject=subject,
                        body=report_file.ai_summary,
                        from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@vyaparbuddy.com'),
                        to=[recipient],
                    )
                    msg.attach_alternative(report_file.html_content, "text/html")
                    msg.send(fail_silently=True)
                    report_file.email_status = 'SENT'
                    report_file.save()
                except Exception:
                    report_file.email_status = 'FAILED'
                    report_file.save()

        return report_file


class MonthlyReportService(BaseReportService):
    @staticmethod
    def calculate_authoritative_metrics(biz, local_date):
        """
        Calculates previous COMPLETED Calendar Month metrics vs preceding Calendar Month.
        """
        # Previous completed month end date
        prev_month_end = local_date.replace(day=1) - datetime.timedelta(days=1)
        prev_month_start = prev_month_end.replace(day=1)

        # Prior comparison month
        prior_month_end = prev_month_start - datetime.timedelta(days=1)
        prior_month_start = prior_month_end.replace(day=1)

        curr_sales = float(Invoice.objects.filter(business=biz, date__gte=prev_month_start, date__lte=prev_month_end, status='finalized').aggregate(tot=models.Sum('total_amount'))['tot'] or Decimal('0.00'))
        curr_exp = float(Expense.objects.filter(business=biz, date__gte=prev_month_start, date__lte=prev_month_end).aggregate(tot=models.Sum('amount'))['tot'] or Decimal('0.00'))
        curr_profit = curr_sales - curr_exp

        prev_sales = float(Invoice.objects.filter(business=biz, date__gte=prior_month_start, date__lte=prior_month_end, status='finalized').aggregate(tot=models.Sum('total_amount'))['tot'] or Decimal('0.00'))
        prev_exp = float(Expense.objects.filter(business=biz, date__gte=prior_month_start, date__lte=prior_month_end).aggregate(tot=models.Sum('amount'))['tot'] or Decimal('0.00'))
        prev_profit = prev_sales - prev_exp

        sales_diff = curr_sales - prev_sales
        profit_diff = curr_profit - prev_profit

        due_agg = Customer.objects.filter(business=biz, is_active=True).aggregate(tot=models.Sum('opening_balance'))
        total_dues = float(due_agg['tot'] or Decimal('0.00'))

        date_label = prev_month_start.strftime('%B %Y')

        return {
            "business_name": biz.name or "VyaparBuddy Store",
            "date_label": date_label,
            "period_start": prev_month_start,
            "period_end": prev_month_end,
            "revenue": curr_sales,
            "revenue_caption": f"{'▲' if sales_diff >= 0 else '▼'} ₹ {abs(sales_diff):,.2f} vs prior month",
            "expenses": curr_exp,
            "expenses_caption": "Total store outflows this month",
            "net_profit": curr_profit,
            "net_profit_caption": f"{'▲' if profit_diff >= 0 else '▼'} ₹ {abs(profit_diff):,.2f} vs prior month",
            "sales_diff": sales_diff,
            "profit_diff": profit_diff,
            "total_dues": total_dues,
        }

    @staticmethod
    def generate_gemini_narrative(biz, local_date, metrics, lang):
        """Generate Monthly strategic narrative capped at 3-5 headline actions."""
        lang = validate_and_resolve_language(lang)
        target_lang_name = "Gujarati" if lang == 'gu' else "Hindi" if lang == 'hi' else "English"

        system_instruction = (
            f"You are VyaparBuddy AI Strategic Business Advisor. Create Monthly Report for '{metrics['business_name']}'.\n"
            "PRODUCT PHILOSOPHY RULES:\n"
            "1. NO bare numbers: Attach plain captions to every metric.\n"
            "2. CAP HEADLINE ACTIONS AT 3-5: Provide 3 to 5 strategic priorities for next month.\n"
            "3. Rank actions by urgency: '🔴 Urgent', '🟡 Important', or '🟢 Fine'.\n"
            "4. Write ENTIRELY in natural " + target_lang_name + ".\n"
            "5. If business ran smoothly with no major issues, output clean stable monthly fallback.\n"
            "6. Return VALID JSON ONLY:\n"
            "{\n"
            '  "health_score": 92,\n'
            '  "health_score_caption": "Monthly business operations solid",\n'
            '  "summary": "Monthly strategic summary",\n'
            '  "meaning_narrative": "What this month means for long-term growth",\n'
            '  "headline_actions": [\n'
            '    {"title": "Priority 1", "description": "Details 1", "urgency": "🟡 Important"}\n'
            '  ]\n'
            "}"
        )

        prompt = (
            f"Analyze monthly performance ({metrics['date_label']}):\n"
            f"- Monthly Revenue: ₹ {metrics['revenue']:,.2f} (Diff vs prior month: ₹ {metrics['sales_diff']:,.2f})\n"
            f"- Monthly Expenses: ₹ {metrics['expenses']:,.2f}\n"
            f"- Monthly Net Profit: ₹ {metrics['net_profit']:,.2f} (Diff vs prior month: ₹ {metrics['profit_diff']:,.2f})\n"
            f"- Customer Dues Balance: ₹ {metrics['total_dues']:,.2f}"
        )

        parsed = BaseReportService._call_gemini_json(prompt, system_instruction)
        if parsed and isinstance(parsed, dict):
            return {
                "health_score": int(parsed.get('health_score', 90)),
                "health_score_caption": str(parsed.get('health_score_caption', 'Monthly performance solid')),
                "summary": str(parsed.get('summary', '')),
                "meaning_narrative": str(parsed.get('meaning_narrative', parsed.get('summary', ''))),
                "headline_actions": list(parsed.get('headline_actions', []))[:5],
            }

        # Fallback narrative for Monthly Report
        if lang == 'gu':
            caption = "આ મહિનો સ્થિર રહ્યો. વેપારનું કામકાજ બરાબર ચાલ્યું."
            meaning = f"આ મહિને તમારું કુલ વેચાણ ₹ {metrics['revenue']:,.2f} રહ્યું અને ચોખ્ખો નફો ₹ {metrics['net_profit']:,.2f} થયો."
            actions = [
                {"title": "આવતા મહિનાનું બજેટ પ્લાન કરો", "description": "સ્ટોક અને ખર્ચ માટે બજેટ નક્કી કરો.", "urgency": "🟢 Fine"}
            ]
        elif lang == 'hi':
            caption = "यह महीना सामान्य और स्थिर रहा। बिज़नेस का कामकाज ठीक चला।"
            meaning = f"इस महीने आपकी कुल बिक्री ₹ {metrics['revenue']:,.2f} रही और शुद्ध मुनाफा ₹ {metrics['net_profit']:,.2f} हुआ।"
            actions = [
                {"title": "अगले महीने का बजट बनाएं", "description": "स्टॉक और खर्च के लिए बजट तय करें।", "urgency": "🟢 Fine"}
            ]
        else:
            caption = "This month was stable. Business operations ran smoothly."
            meaning = f"This month your total sales reached ₹ {metrics['revenue']:,.2f} with a net profit of ₹ {metrics['net_profit']:,.2f}."
            actions = [
                {"title": "Plan Next Month's Budget", "description": "Set inventory procurement targets for next month.", "urgency": "🟢 Fine"}
            ]

        return {
            "health_score": 92 if metrics['profit_diff'] >= 0 else 75,
            "health_score_caption": caption,
            "summary": meaning,
            "meaning_narrative": meaning,
            "headline_actions": actions[:5],
        }

    @staticmethod
    def generate_and_send_monthly_report(biz, local_date):
        """Generate and persist Monthly Report idempotently for previous completed month."""
        lang = validate_and_resolve_language(biz.language)

        prev_month_end = local_date.replace(day=1) - datetime.timedelta(days=1)
        prev_month_start = prev_month_end.replace(day=1)

        report_file = ReportFile.objects.filter(
            business=biz,
            report_type='monthly',
            period_start=prev_month_start,
            period_end=prev_month_end
        ).first()

        if not report_file:
            metrics = MonthlyReportService.calculate_authoritative_metrics(biz, local_date)
            narrative = MonthlyReportService.generate_gemini_narrative(biz, local_date, metrics, lang)

            title_text = "માસિક વ્યાપાર રિપોર્ટ" if lang == 'gu' else "मासिक व्यापार रिपोर्ट" if lang == 'hi' else "Monthly Business Report"
            html_content = MonthlyReportService.render_base_html(biz, 'monthly', title_text, metrics['date_label'], metrics, narrative, lang)

            pdf_path = f"/media/reports/monthly_{biz.id}_{prev_month_start}.pdf"

            report_file = ReportFile.objects.create(
                business=biz,
                report_date=local_date,
                period_start=prev_month_start,
                period_end=prev_month_end,
                report_type='monthly',
                pdf_path=pdf_path,
                language_used=lang,
                currency="INR",
                revenue=metrics['revenue'],
                expenses=metrics['expenses'],
                net_profit=metrics['net_profit'],
                orders_count=0,
                health_score=narrative['health_score'],
                ai_summary=narrative['meaning_narrative'],
                insights=narrative['headline_actions'],
                html_content=html_content,
                email_status='PENDING'
            )

        if report_file.email_status != 'SENT':
            recipient = biz.email or (biz.user.email if hasattr(biz, 'user') else None)
            if recipient:
                try:
                    biz_name = biz.name or "VyaparBuddy Store"
                    title_subject = "માસિક વ્યાપાર રિપોર્ટ" if report_file.language_used == 'gu' else "मासिक व्यापार रिपोर्ट" if report_file.language_used == 'hi' else "Monthly Business Report"

                    subject = f"VyaparBuddy: {title_subject} - {biz_name} ({metrics['date_label']})"
                    msg = EmailMultiAlternatives(
                        subject=subject,
                        body=report_file.ai_summary,
                        from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@vyaparbuddy.com'),
                        to=[recipient],
                    )
                    msg.attach_alternative(report_file.html_content, "text/html")
                    msg.send(fail_silently=True)
                    report_file.email_status = 'SENT'
                    report_file.save()
                except Exception:
                    report_file.email_status = 'FAILED'
                    report_file.save()

        return report_file
