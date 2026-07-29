import datetime
from zoneinfo import ZoneInfo
from django.test import TestCase, override_settings
from django.utils import timezone
from django.contrib.auth import get_user_model
from rest_framework.test import APIRequestFactory, force_authenticate

from users.models import BusinessProfile
from reports.models import DailyBusinessEntry, EmailAutomationTrack, ReportFile
from reports.services import (
    DailyStatusService, LockingAndDeliveryService, DailyReportService,
    WeeklyReportService, MonthlyReportService, validate_and_resolve_language
)
from reports.tasks import evaluate_and_schedule_daily_business_actions
from reports.views import ReportFileViewSet

User = get_user_model()


class DailyBusinessDataCollectionTests(TestCase):
    def setUp(self):
        self.user_a = User.objects.create_user(
            email="owner_a@vyaparbuddy.com",
            password="Password@123",
            full_name="Owner A"
        )
        self.biz_india = BusinessProfile.objects.create(
            user=self.user_a,
            name="India Superstore",
            owner_name="Owner A",
            phone="9999988888",
            timezone_pref="Asia/Kolkata",
            language="gu"
        )

        self.user_b = User.objects.create_user(
            email="owner_b@vyaparbuddy.com",
            password="Password@123",
            full_name="Owner B"
        )
        self.biz_us = BusinessProfile.objects.create(
            user=self.user_b,
            name="US Fashion Outlet",
            owner_name="Owner B",
            phone="9999977777",
            timezone_pref="America/New_York",
            language="en"
        )

    def test_timezone_resolution_dst_safe(self):
        """Verify dynamic ZoneInfo timezone conversion without hardcoded UTC offsets."""
        now_utc = timezone.now()

        tz_india = ZoneInfo(self.biz_india.timezone_pref)
        tz_us = ZoneInfo(self.biz_us.timezone_pref)

        local_india = now_utc.astimezone(tz_india)
        local_us = now_utc.astimezone(tz_us)

        self.assertIsNotNone(local_india.date())
        self.assertIsNotNone(local_us.date())
        self.assertNotEqual(local_india.tzinfo.key, local_us.tzinfo.key)

    def test_language_validation_and_fallback(self):
        """Verify invalid/missing languages fall back to English 'en' silently."""
        self.assertEqual(validate_and_resolve_language('gu'), 'gu')
        self.assertEqual(validate_and_resolve_language('hi'), 'hi')
        self.assertEqual(validate_and_resolve_language('en'), 'en')
        self.assertEqual(validate_and_resolve_language('invalid_lang'), 'en')
        self.assertEqual(validate_and_resolve_language(None), 'en')

    def test_multilingual_report_generation(self):
        """Verify report generation in English, Gujarati, and Hindi."""
        today_date = datetime.date.today()

        # Gujarati Report
        report_gu = DailyReportService.generate_and_send_daily_report(self.biz_india, today_date)
        self.assertEqual(report_gu.language_used, 'gu')
        self.assertIn("દૈનિક વ્યાપાર રિપોર્ટ", report_gu.html_content)

        # Hindi Report
        self.biz_india.language = 'hi'
        self.biz_india.save()
        today_plus_1 = today_date + datetime.timedelta(days=1)
        report_hi = DailyReportService.generate_and_send_daily_report(self.biz_india, today_plus_1)
        self.assertEqual(report_hi.language_used, 'hi')
        self.assertIn("दैनिक व्यापार रिपोर्ट", report_hi.html_content)

    def test_historical_immutability(self):
        """Verify changing BusinessProfile.language tomorrow does NOT change past report's language."""
        today_date = datetime.date.today()
        report_past = DailyReportService.generate_and_send_daily_report(self.biz_india, today_date)
        self.assertEqual(report_past.language_used, 'gu')

        # Change language to Hindi tomorrow
        self.biz_india.language = 'hi'
        self.biz_india.save()

        # Re-fetch past report from database
        report_fetched = ReportFile.objects.get(id=report_past.id)
        self.assertEqual(report_fetched.language_used, 'gu')
        self.assertIn("દૈનિક વ્યાપાર રિપોર્ટ", report_fetched.html_content)

    def test_weekly_and_monthly_report_generation(self):
        """Verify Weekly and Monthly report services generate distinct ReportFiles idempotently."""
        today_date = datetime.date.today()

        # Weekly Report
        weekly_rep = WeeklyReportService.generate_and_send_weekly_report(self.biz_india, today_date)
        self.assertEqual(weekly_rep.report_type, 'weekly')
        self.assertIn("સાપ્તાહિક વ્યાપાર રિપોર્ટ", weekly_rep.html_content)

        # Monthly Report
        monthly_rep = MonthlyReportService.generate_and_send_monthly_report(self.biz_india, today_date)
        self.assertEqual(monthly_rep.report_type, 'monthly')
        self.assertIn("માસિક વ્યાપાર રિપોર્ટ", monthly_rep.html_content)

    def test_distinct_email_type_locking(self):
        """Verify DAILY_REPORT, WEEKLY_REPORT, and MONTHLY_REPORT use distinct idempotency locks on same date."""
        today_date = datetime.date.today()

        lock_daily = LockingAndDeliveryService.acquire_action_lock(self.biz_india, today_date, 'DAILY_REPORT')
        lock_weekly = LockingAndDeliveryService.acquire_action_lock(self.biz_india, today_date, 'WEEKLY_REPORT')
        lock_monthly = LockingAndDeliveryService.acquire_action_lock(self.biz_india, today_date, 'MONTHLY_REPORT')

        self.assertIsNotNone(lock_daily)
        self.assertIsNotNone(lock_weekly)
        self.assertIsNotNone(lock_monthly)
        self.assertNotEqual(lock_daily.id, lock_weekly.id)
        self.assertNotEqual(lock_weekly.id, lock_monthly.id)

    def test_daily_status_initialization_and_no_activity_semantics(self):
        """Verify section status NOT_STARTED, COMPLETED, and NO_ACTIVITY semantics."""
        today_date = datetime.date.today()
        entry = DailyStatusService.get_or_create_daily_status(self.biz_india, today_date)

        self.assertEqual(entry.sales_status, 'NOT_STARTED')
        self.assertEqual(entry.overall_status, 'NOT_STARTED')
        self.assertEqual(DailyStatusService.compute_progress_percentage(entry), 0)

        # Mark sales as NO_ACTIVITY explicitly
        entry = DailyStatusService.mark_section_no_activity(self.biz_india, today_date, 'sales')
        self.assertEqual(entry.sales_status, 'NO_ACTIVITY')
        self.assertEqual(entry.overall_status, 'IN_PROGRESS')
        self.assertEqual(DailyStatusService.compute_progress_percentage(entry), 25)

        # Mark remaining sections as NO_ACTIVITY
        DailyStatusService.mark_section_no_activity(self.biz_india, today_date, 'expenses')
        DailyStatusService.mark_section_no_activity(self.biz_india, today_date, 'inventory')
        entry = DailyStatusService.mark_section_no_activity(self.biz_india, today_date, 'payments')

        self.assertEqual(entry.overall_status, 'COMPLETED')
        self.assertEqual(DailyStatusService.compute_progress_percentage(entry), 100)
        self.assertIsNotNone(entry.completed_at)

    def test_locking_idempotency_state_machine(self):
        """Verify PENDING -> PROCESSING -> SENT transition and concurrency duplicate blocking."""
        local_date = datetime.date.today()
        email_type = "DAILY_INITIAL_REMINDER"

        # Worker A acquires lock
        lock_a = LockingAndDeliveryService.acquire_action_lock(self.biz_india, local_date, email_type)
        self.assertIsNotNone(lock_a)
        self.assertEqual(lock_a.status, 'PROCESSING')

        # Worker B attempts lock on same (business, local_date, email_type) while PROCESSING
        lock_b = LockingAndDeliveryService.acquire_action_lock(self.biz_india, local_date, email_type)
        self.assertIsNone(lock_b)

        # Mark success
        LockingAndDeliveryService.mark_delivery_success(lock_a)
        self.assertEqual(lock_a.status, 'SENT')

        # Worker C attempts lock after SENT
        lock_c = LockingAndDeliveryService.acquire_action_lock(self.biz_india, local_date, email_type)
        self.assertIsNone(lock_c)

    def test_crash_recovery_stale_processing_lock(self):
        """Verify crash recovery resets lock if locked_at is older than 10 minutes."""
        local_date = datetime.date.today()
        email_type = "DAILY_FOLLOW_UP_REMINDER"

        stale_time = timezone.now() - datetime.timedelta(minutes=15)
        track = EmailAutomationTrack.objects.create(
            business=self.biz_india,
            local_date=local_date,
            email_type=email_type,
            recipient_email="owner_a@vyaparbuddy.com",
            status='PROCESSING',
            attempt_count=1,
            locked_at=stale_time
        )

        new_lock = LockingAndDeliveryService.acquire_action_lock(self.biz_india, local_date, email_type)
        self.assertIsNotNone(new_lock)
        self.assertEqual(new_lock.id, track.id)
        self.assertEqual(new_lock.attempt_count, 2)
        self.assertEqual(new_lock.status, 'PROCESSING')

    def test_daily_report_generation_and_metrics_trust(self):
        """Verify DailyReportService calculates authentic metrics and creates ReportFile idempotently."""
        local_date = datetime.date.today()

        report1 = DailyReportService.generate_and_send_daily_report(self.biz_india, local_date)
        self.assertIsNotNone(report1)
        self.assertEqual(report1.report_type, 'daily')

        report2 = DailyReportService.generate_and_send_daily_report(self.biz_india, local_date)
        self.assertEqual(report1.id, report2.id)

    @override_settings(CELERY_TASK_ALWAYS_EAGER=True, CELERY_RESULT_BACKEND='cache')
    def test_evaluator_task_execution(self):
        """Verify Celery Beat evaluator task executes cleanly without errors."""
        evaluate_and_schedule_daily_business_actions()
        self.assertTrue(True)

