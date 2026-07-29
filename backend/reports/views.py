from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from zoneinfo import ZoneInfo
from django.utils import timezone

from users.models import BusinessProfile
from users.views import TenantScopedViewSet
from users.permissions import HasBusinessPermission
from .models import (
    DailyBusinessEntry, DailyBusinessSnapshot, InventorySnapshot, ProductPriceHistory,
    ReportFile, Notification, EmailAutomationTrack, AIChatLog
)
from .serializers import (
    DailyBusinessSnapshotSerializer, InventorySnapshotSerializer, ProductPriceHistorySerializer,
    ReportFileSerializer, NotificationSerializer, EmailAutomationTrackSerializer, AIChatLogSerializer
)
from .services import DailyStatusService
from ai_engine.views import AIChatView
from config.pagination import CreatedAtCursorPagination, TimestampCursorPagination


class BaseTenantViewSet(TenantScopedViewSet):
    pass


class DailyStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def _resolve_business(self, request):
        business_id = request.data.get('business_id') if isinstance(request.data, dict) else None
        if not business_id:
            business_id = request.headers.get('X-Business-Id') or request.headers.get('x-business-id')
        if not business_id and request.auth and hasattr(request.auth, 'get'):
            business_id = request.auth.get('business_id')

        if business_id:
            biz = BusinessProfile.objects.filter(id=business_id).first()
            if biz:
                return biz

        if hasattr(request.user, 'business_profiles'):
            return request.user.business_profiles.first()
        return None

    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)

        tz = ZoneInfo(biz.timezone_pref or "Asia/Kolkata")
        local_date = timezone.now().astimezone(tz).date()

        entry = DailyStatusService.get_or_create_daily_status(biz, local_date)
        progress = DailyStatusService.compute_progress_percentage(entry)

        return Response({
            "success": True,
            "business_id": str(biz.id),
            "business_name": biz.name,
            "local_date": str(local_date),
            "timezone": biz.timezone_pref,
            "progress_percentage": progress,
            "overall_status": entry.overall_status,
            "sections": {
                "sales": entry.sales_status,
                "expenses": entry.expense_status,
                "inventory": entry.inventory_status,
                "payments": entry.payment_status,
            },
            "last_updated": entry.last_updated.isoformat() if entry.last_updated else None,
            "completed_at": entry.completed_at.isoformat() if entry.completed_at else None,
        })

    def post(self, request, action_type=None):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)

        tz = ZoneInfo(biz.timezone_pref or "Asia/Kolkata")
        local_date = timezone.now().astimezone(tz).date()

        sec = request.data.get('section')
        if not sec or sec not in ['sales', 'expenses', 'inventory', 'payments']:
            return Response({"error": "Invalid or missing section parameter."}, status=status.HTTP_400_BAD_REQUEST)

        entry = DailyStatusService.mark_section_no_activity(biz, local_date, sec)
        progress = DailyStatusService.compute_progress_percentage(entry)

        return Response({
            "success": True,
            "section": sec,
            "status": getattr(entry, f"{sec}_status"),
            "progress_percentage": progress,
            "overall_status": entry.overall_status,
        })


class ReminderSettingsView(APIView):
    permission_classes = [IsAuthenticated]

    def _resolve_business(self, request):
        business_id = request.headers.get('X-Business-Id')
        if not business_id and request.auth and hasattr(request.auth, 'get'):
            business_id = request.auth.get('business_id')

        if business_id:
            biz = BusinessProfile.objects.filter(id=business_id).first()
            if biz:
                return biz

        if hasattr(request.user, 'business_profiles'):
            return request.user.business_profiles.first()
        return None

    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)

        return Response({
            "daily_reminder_enabled": biz.daily_reminder_enabled,
            "first_reminder_time": str(biz.first_reminder_time),
            "follow_up_reminder_time": str(biz.follow_up_reminder_time),
            "daily_report_time": str(biz.daily_report_time),
            "daily_report_enabled": biz.daily_report_enabled,
            "timezone_pref": biz.timezone_pref,
            "language": biz.language,
        })

    def patch(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)

        data = request.data
        if 'daily_reminder_enabled' in data:
            biz.daily_reminder_enabled = bool(data['daily_reminder_enabled'])
        if 'daily_report_enabled' in data:
            biz.daily_report_enabled = bool(data['daily_report_enabled'])
        if 'timezone_pref' in data and data['timezone_pref']:
            biz.timezone_pref = str(data['timezone_pref'])
        if 'language' in data and data['language'] in ['en', 'gu', 'hi']:
            biz.language = str(data['language'])

        biz.save()
        return Response({"success": True, "message": "Reminder settings updated successfully."})


class DailyBusinessSnapshotViewSet(BaseTenantViewSet):
    queryset = DailyBusinessSnapshot.objects.all()
    serializer_class = DailyBusinessSnapshotSerializer


class InventorySnapshotViewSet(BaseTenantViewSet):
    queryset = InventorySnapshot.objects.all().select_related('product')
    serializer_class = InventorySnapshotSerializer


class ProductPriceHistoryViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated, HasBusinessPermission]
    queryset = ProductPriceHistory.objects.all().select_related('product')
    serializer_class = ProductPriceHistorySerializer
    lookup_field = 'id'

    def get_queryset(self):
        business_id = self.request.auth.get('business_id') if self.request.auth else None
        return self.queryset.filter(product__business_id=business_id)


class ReportFileViewSet(BaseTenantViewSet):
    queryset = ReportFile.objects.all()
    serializer_class = ReportFileSerializer

    @action(detail=True, methods=['get'], url_path='download')
    def download_report(self, request, pk=None):
        report = self.get_object()
        from django.http import HttpResponse
        if report.html_content:
            response = HttpResponse(report.html_content, content_type='text/html; charset=utf-8')
            response['Content-Disposition'] = f'attachment; filename="report_{report.report_type}_{report.report_date}.html"'
            return response
        return Response({"error": "Report content unavailable."}, status=status.HTTP_404_NOT_FOUND)


class NotificationViewSet(BaseTenantViewSet):
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    pagination_class = CreatedAtCursorPagination


class EmailAutomationTrackViewSet(BaseTenantViewSet):
    queryset = EmailAutomationTrack.objects.all()
    serializer_class = EmailAutomationTrackSerializer


class AIChatLogViewSet(BaseTenantViewSet):
    queryset = AIChatLog.objects.all()
    serializer_class = AIChatLogSerializer
    pagination_class = TimestampCursorPagination


class DailyGSTReportView(APIView):
    permission_classes = [IsAuthenticated]

    def _resolve_business(self, request):
        business_id = request.headers.get('X-Business-Id') or request.headers.get('x-business-id')
        if not business_id and request.auth and hasattr(request.auth, 'get'):
            business_id = request.auth.get('business_id')

        if business_id:
            biz = BusinessProfile.objects.filter(id=business_id).first()
            if biz:
                return biz

        if hasattr(request.user, 'business_profiles'):
            biz = request.user.business_profiles.first()
            if biz:
                return biz

        from users.models import UserBusinessMembership
        mem = UserBusinessMembership.objects.filter(user=request.user).first()
        if mem:
            return mem.business
        return None

    def get(self, request):
        biz = self._resolve_business(request)
        if not biz:
            return Response({"error": "No business profile found."}, status=status.HTTP_404_NOT_FOUND)

        lang = request.query_params.get('lang') or getattr(biz, 'language', 'en') or 'en'
        today = timezone.localdate()

        from transactions.models import Invoice, Expense, PurchaseBill
        from customers.models import Customer
        from suppliers.models import Supplier
        from django.db.models import Sum
        from decimal import Decimal

        sales_qs = Invoice.objects.filter(business=biz).exclude(status='cancelled')
        today_sales_qs = sales_qs.filter(date=today)

        tot_rev = float(today_sales_qs.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        if tot_rev == 0:
            tot_rev = float(sales_qs.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))

        taxable_value = round(tot_rev / 1.18, 2) if tot_rev > 0 else 0.0
        total_gst = round(tot_rev - taxable_value, 2) if tot_rev > 0 else 0.0
        cgst = round(total_gst / 2.0, 2)
        sgst = round(total_gst / 2.0, 2)

        tot_exp = float(Expense.objects.filter(business=biz).aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        tot_purch = float(PurchaseBill.objects.filter(business=biz).aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))

        gross_profit = tot_rev - (tot_rev * 0.7)
        net_profit = gross_profit - tot_exp

        receivables = float(Customer.objects.filter(business=biz, is_active=True).aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))
        payables = float(Supplier.objects.filter(business=biz, is_active=True).aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))

        return Response({
            "success": True,
            "business_name": biz.name or "Your Business",
            "gstin": biz.gstin or "24AAAAA0000A1Z5",
            "owner_name": biz.owner_name or getattr(request.user, 'full_name', 'Business Owner'),
            "address": biz.address or "Gujarat, India",
            "report_date": str(today),
            "language": lang,
            "sales_summary": {
                "total_revenue": tot_rev,
                "taxable_value": taxable_value,
                "total_gst": total_gst,
                "cgst_9_pct": cgst,
                "sgst_9_pct": sgst,
                "igst_18_pct": 0.0,
                "invoices_count": sales_qs.count()
            },
            "financial_summary": {
                "total_purchases": tot_purch,
                "total_expenses": tot_exp,
                "gross_profit": gross_profit,
                "net_profit": net_profit,
                "pending_receivables": receivables,
                "pending_payables": payables
            }
        })


class ReportsViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated, HasBusinessPermission]

    @action(detail=False, methods=['get'], url_path='sales')
    def sales_report(self, request):
        business_id = request.auth.get('business_id') if request.auth else None
        biz = BusinessProfile.objects.filter(id=business_id).first()
        from .services import DailyReportService
        return Response({"success": True, "business": biz.name if biz else ""})
