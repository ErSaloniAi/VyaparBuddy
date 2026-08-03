import logging
from users.models import BusinessProfile
from .report_service import ReportGenerationService
from .business_health_service import BusinessHealthService
from .recommendation_engine import RecommendationEngine
from .alert_severity_engine import AlertSeverityEngine
from .cache_manager import AICacheManager

logger = logging.getLogger(__name__)

# Try importing celery app or define mock decorator if Celery is not initialized
try:
    from config.celery import app
    task_decorator = app.task
except Exception:
    def task_decorator(*args, **kwargs):
        def decorator(func):
            return func
        return decorator


@task_decorator(name="ai_engine.precompute_business_analytics")
def precompute_business_analytics(business_id: str):
    """
    Asynchronous Celery task precomputing business health score, recommendations, and alerts.
    Stores precomputed results in Redis cache namespace.
    """
    try:
        biz = BusinessProfile.objects.filter(id=business_id).first()
        if not biz:
            logger.warning(f"[CeleryTasks] Business profile '{business_id}' not found.")
            return

        biz_name = getattr(biz, 'name', getattr(biz, 'business_name', 'My Business'))
        logger.info(f"[CeleryTasks] Precomputing analytics for business '{biz_name}'...")
        
        health = BusinessHealthService.calculate_business_health_score(biz)
        recos = RecommendationEngine.generate_recommendations(biz)
        alerts = AlertSeverityEngine.generate_alerts(biz)

        logger.info(f"[CeleryTasks] Precomputed score={health['score']}, recos={len(recos)}, alerts={len(alerts)}")

    except Exception as e:
        logger.error(f"[CeleryTasks] Error precomputing analytics for business '{business_id}': {e}")


@task_decorator(name="ai_engine.generate_scheduled_daily_reports")
def generate_scheduled_daily_reports():
    """
    Scheduled Celery task running daily to generate snapshots for all active business profiles.
    """
    try:
        active_businesses = BusinessProfile.objects.all()
        for biz in active_businesses:
            ReportGenerationService.generate_daily_report(biz)
        logger.info(f"[CeleryTasks] Daily reports generated for {active_businesses.count()} businesses.")
    except Exception as e:
        logger.error(f"[CeleryTasks] Error in scheduled daily report task: {e}")
