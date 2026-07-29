import datetime
from django.core.management.base import BaseCommand
from users.models import BusinessProfile
from reports.services import DailyReportService, WeeklyReportService, MonthlyReportService


class Command(BaseCommand):
    help = "Manually trigger Daily, Weekly, or Monthly report generation for a business."

    def add_arguments(self, parser):
        parser.add_argument('--business_id', type=int, help='ID of the business profile')
        parser.add_argument('--type', type=str, choices=['daily', 'weekly', 'monthly'], default='daily', help='Report type to generate')
        parser.add_argument('--date', type=str, help='ISO Date (YYYY-MM-DD), defaults to today')

    def handle(self, *args, **options):
        biz_id = options.get('business_id')
        rep_type = options.get('type')
        date_str = options.get('date')

        if biz_id:
            biz = BusinessProfile.objects.filter(id=biz_id).first()
        else:
            biz = BusinessProfile.objects.first()

        if not biz:
            self.stdout.write(self.style.ERROR("No BusinessProfile found."))
            return

        target_date = datetime.date.fromisoformat(date_str) if date_str else datetime.date.today()

        self.stdout.write(f"Generating {rep_type.upper()} report for {biz.name} ({target_date})...")

        if rep_type == 'daily':
            report = DailyReportService.generate_and_send_daily_report(biz, target_date)
        elif rep_type == 'weekly':
            report = WeeklyReportService.generate_and_send_weekly_report(biz, target_date)
        else:
            report = MonthlyReportService.generate_and_send_monthly_report(biz, target_date)

        self.stdout.write(self.style.SUCCESS(
            f"Successfully generated {report.report_type.upper()} report!\n"
            f"ID: {report.id}\n"
            f"Period: {report.period_start} to {report.period_end}\n"
            f"Language: {report.language_used}\n"
            f"Revenue: INR {report.revenue}\n"
            f"Net Profit: INR {report.net_profit}\n"
            f"Email Status: {report.email_status}"
        ))
