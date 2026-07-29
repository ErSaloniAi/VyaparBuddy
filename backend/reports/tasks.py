import datetime
from zoneinfo import ZoneInfo
from django.utils import timezone

from users.models import BusinessProfile
from reports.services import (
    DailyStatusService, LockingAndDeliveryService, EmailService,
    DailyReportService, WeeklyReportService, MonthlyReportService
)

try:
    from celery import shared_task
except ImportError:
    def shared_task(func=None, **kwargs):
        if func is None:
            return lambda f: f
        def wrapper(*args, **kw):
            return func(*args, **kw)
        func.delay = wrapper
        return func


@shared_task
def evaluate_and_schedule_daily_business_actions():
    """
    Celery Beat periodic task running every 15 minutes.
    Evaluates each business profile's local date and local time using zoneinfo.
    Corrected Schedule Windows:
    - 7:00 PM (19:00 - 19:14): Initial Data Entry Reminder
    - 8:00 PM (20:00 - 20:14): Follow-up Data Entry Reminder
    - 9:00 PM (21:00 - 21:14): Daily Business Report for today's local date
    - Monday 09:00 AM (09:00 - 09:14): Weekly Business Report for PREVIOUS completed Mon-Sun week
    - 1st of Month 09:15 AM (09:15 - 09:29): Monthly Business Report for PREVIOUS completed month (Staggered to prevent rate spikes)
    """
    now_utc = timezone.now()
    businesses = BusinessProfile.objects.all()

    for biz in businesses:
        try:
            tz = ZoneInfo(biz.timezone_pref or "Asia/Kolkata")
        except Exception:
            tz = ZoneInfo("Asia/Kolkata")

        local_now = now_utc.astimezone(tz)
        local_date = local_now.date()
        local_time = local_now.time()

        status_entry = DailyStatusService.get_or_create_daily_status(biz, local_date)

        # 1. Initial Reminder (7:00 PM - 7:14 PM)
        if biz.daily_reminder_enabled and datetime.time(19, 0) <= local_time < datetime.time(19, 15):
            if status_entry.overall_status != 'COMPLETED':
                if hasattr(send_initial_reminder_task, 'delay'):
                    send_initial_reminder_task.delay(biz.id, str(local_date))
                else:
                    send_initial_reminder_task(biz.id, str(local_date))

        # 2. Follow-up Reminder (8:00 PM - 8:14 PM)
        if biz.daily_reminder_enabled and datetime.time(20, 0) <= local_time < datetime.time(20, 15):
            if status_entry.overall_status != 'COMPLETED':
                if hasattr(send_followup_reminder_task, 'delay'):
                    send_followup_reminder_task.delay(biz.id, str(local_date))
                else:
                    send_followup_reminder_task(biz.id, str(local_date))

        # 3. Daily Report (9:00 PM - 9:14 PM)
        if biz.daily_report_enabled and datetime.time(21, 0) <= local_time < datetime.time(21, 15):
            if hasattr(generate_and_send_daily_report_task, 'delay'):
                generate_and_send_daily_report_task.delay(biz.id, str(local_date))
            else:
                generate_and_send_daily_report_task(biz.id, str(local_date))

        # 4. Weekly Report (Monday 09:00 AM - 09:14 AM for previous Mon-Sun week)
        if local_date.weekday() == 0 and datetime.time(9, 0) <= local_time < datetime.time(9, 15):
            if hasattr(generate_and_send_weekly_report_task, 'delay'):
                generate_and_send_weekly_report_task.delay(biz.id, str(local_date))
            else:
                generate_and_send_weekly_report_task(biz.id, str(local_date))

        # 5. Monthly Report (1st day of month 09:15 AM - 09:29 AM for previous month)
        if local_date.day == 1 and datetime.time(9, 15) <= local_time < datetime.time(9, 30):
            if hasattr(generate_and_send_monthly_report_task, 'delay'):
                generate_and_send_monthly_report_task.delay(biz.id, str(local_date))
            else:
                generate_and_send_monthly_report_task(biz.id, str(local_date))


@shared_task
def send_initial_reminder_task(business_id, local_date_str):
    """Worker task to send initial 7:00 PM daily reminder with database locking & idempotency."""
    try:
        biz = BusinessProfile.objects.get(id=business_id)
        local_date = datetime.date.fromisoformat(local_date_str)
    except Exception:
        return

    track = LockingAndDeliveryService.acquire_action_lock(biz, local_date, 'DAILY_INITIAL_REMINDER')
    if not track:
        return

    try:
        success = EmailService.send_initial_reminder(biz, local_date)
        if success:
            LockingAndDeliveryService.mark_delivery_success(track)
        else:
            LockingAndDeliveryService.mark_delivery_failure(track, "Recipient email unavailable")
    except Exception as e:
        LockingAndDeliveryService.mark_delivery_failure(track, str(e))


@shared_task
def send_followup_reminder_task(business_id, local_date_str):
    """Worker task to send 8:00 PM follow-up reminder with database locking & idempotency."""
    try:
        biz = BusinessProfile.objects.get(id=business_id)
        local_date = datetime.date.fromisoformat(local_date_str)
    except Exception:
        return

    track = LockingAndDeliveryService.acquire_action_lock(biz, local_date, 'DAILY_FOLLOW_UP_REMINDER')
    if not track:
        return

    try:
        status_entry = DailyStatusService.get_or_create_daily_status(biz, local_date)
        if status_entry.overall_status == 'COMPLETED':
            LockingAndDeliveryService.mark_delivery_success(track)
            return

        incomplete_sections = []
        if status_entry.sales_status == 'NOT_STARTED': incomplete_sections.append("Sales")
        if status_entry.expense_status == 'NOT_STARTED': incomplete_sections.append("Expenses")
        if status_entry.inventory_status == 'NOT_STARTED': incomplete_sections.append("Inventory")
        if status_entry.payment_status == 'NOT_STARTED': incomplete_sections.append("Customer Payments")

        success = EmailService.send_followup_reminder(biz, local_date, incomplete_sections)
        if success:
            LockingAndDeliveryService.mark_delivery_success(track)
        else:
            LockingAndDeliveryService.mark_delivery_failure(track, "Recipient email unavailable")
    except Exception as e:
        LockingAndDeliveryService.mark_delivery_failure(track, str(e))


@shared_task
def generate_and_send_daily_report_task(business_id, local_date_str):
    """Worker task to generate and email 9:00 PM Gemini AI daily report with database locking & idempotency."""
    try:
        biz = BusinessProfile.objects.get(id=business_id)
        local_date = datetime.date.fromisoformat(local_date_str)
    except Exception:
        return

    track = LockingAndDeliveryService.acquire_action_lock(biz, local_date, 'DAILY_REPORT')
    if not track:
        return

    try:
        DailyReportService.generate_and_send_daily_report(biz, local_date)
        LockingAndDeliveryService.mark_delivery_success(track)
    except Exception as e:
        LockingAndDeliveryService.mark_delivery_failure(track, str(e))


@shared_task
def generate_and_send_weekly_report_task(business_id, local_date_str):
    """Worker task to generate and email Monday 09:00 AM Weekly report with database locking & idempotency."""
    try:
        biz = BusinessProfile.objects.get(id=business_id)
        local_date = datetime.date.fromisoformat(local_date_str)
    except Exception:
        return

    track = LockingAndDeliveryService.acquire_action_lock(biz, local_date, 'WEEKLY_REPORT')
    if not track:
        return

    try:
        WeeklyReportService.generate_and_send_weekly_report(biz, local_date)
        LockingAndDeliveryService.mark_delivery_success(track)
    except Exception as e:
        LockingAndDeliveryService.mark_delivery_failure(track, str(e))


@shared_task
def generate_and_send_monthly_report_task(business_id, local_date_str):
    """Worker task to generate and email 1st-of-month 09:15 AM Monthly report with database locking & idempotency."""
    try:
        biz = BusinessProfile.objects.get(id=business_id)
        local_date = datetime.date.fromisoformat(local_date_str)
    except Exception:
        return

    track = LockingAndDeliveryService.acquire_action_lock(biz, local_date, 'MONTHLY_REPORT')
    if not track:
        return

    try:
        MonthlyReportService.generate_and_send_monthly_report(biz, local_date)
        LockingAndDeliveryService.mark_delivery_success(track)
    except Exception as e:
        LockingAndDeliveryService.mark_delivery_failure(track, str(e))
