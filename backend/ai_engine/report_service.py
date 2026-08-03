from decimal import Decimal
from django.utils import timezone
from django.db.models import Sum
from transactions.models import Invoice, PurchaseBill, Expense
from .business_health_service import BusinessHealthService
from .recommendation_engine import RecommendationEngine
from .alert_severity_engine import AlertSeverityEngine


class ReportGenerationService:
    """
    Unified Report Generation Service for Daily, Weekly, and Monthly Business Reports.
    Consumes identical shared engines (BusinessHealthService, RecommendationEngine, AlertSeverityEngine).
    Guarantees 100% consistency between PDF/JSON Reports and AI Assistant responses.
    """

    @classmethod
    def generate_daily_report(cls, biz) -> dict:
        today = timezone.localdate()
        sales = float(Invoice.objects.filter(business=biz, date=today, status='finalized').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        purchases = float(PurchaseBill.objects.filter(business=biz, date=today).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        expenses = float(Expense.objects.filter(business=biz, date=today).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        net_profit = sales - purchases - expenses

        health = BusinessHealthService.calculate_business_health_score(biz)
        recommendations = RecommendationEngine.generate_recommendations(biz)
        alerts = AlertSeverityEngine.generate_alerts(biz)

        return {
            "report_type": "DAILY_SNAPSHOT",
            "date": str(today),
            "business_name": getattr(biz, 'name', getattr(biz, 'business_name', 'My Business')),
            "metrics": {
                "sales_today": sales,
                "purchases_today": purchases,
                "expenses_today": expenses,
                "net_profit_today": net_profit
            },
            "health_score": health,
            "alerts": alerts,
            "recommendations": recommendations
        }

    @classmethod
    def generate_weekly_report(cls, biz) -> dict:
        today = timezone.localdate()
        week_ago = today - timezone.timedelta(days=7)

        sales = float(Invoice.objects.filter(business=biz, date__gte=week_ago, status='finalized').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        expenses = float(Expense.objects.filter(business=biz, date__gte=week_ago).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))

        health = BusinessHealthService.calculate_business_health_score(biz)
        recommendations = RecommendationEngine.generate_recommendations(biz)
        alerts = AlertSeverityEngine.generate_alerts(biz)

        return {
            "report_type": "WEEKLY_ANALYSIS",
            "period": f"{week_ago} to {today}",
            "business_name": getattr(biz, 'name', getattr(biz, 'business_name', 'My Business')),
            "metrics": {
                "weekly_sales": sales,
                "weekly_expenses": expenses
            },
            "health_score": health,
            "alerts": alerts,
            "recommendations": recommendations
        }

    @classmethod
    def generate_monthly_report(cls, biz) -> dict:
        today = timezone.localdate()
        month_start = today.replace(day=1)

        sales = float(Invoice.objects.filter(business=biz, date__gte=month_start, status='finalized').aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        expenses = float(Expense.objects.filter(business=biz, date__gte=month_start).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))

        health = BusinessHealthService.calculate_business_health_score(biz)
        recommendations = RecommendationEngine.generate_recommendations(biz)
        alerts = AlertSeverityEngine.generate_alerts(biz)

        return {
            "report_type": "MONTHLY_GROWTH",
            "period": f"{month_start} to {today}",
            "business_name": getattr(biz, 'name', getattr(biz, 'business_name', 'My Business')),
            "metrics": {
                "monthly_sales": sales,
                "monthly_expenses": expenses
            },
            "health_score": health,
            "alerts": alerts,
            "recommendations": recommendations
        }
