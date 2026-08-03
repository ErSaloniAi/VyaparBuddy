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

        params = request.query_params
        lang = params.get('lang') or getattr(biz, 'language', 'en') or 'en'
        period = params.get('period', 'this_month')
        start_date_str = params.get('start_date')
        end_date_str = params.get('end_date')
        product_id = params.get('product_id')
        customer_id = params.get('customer_id')
        supplier_id = params.get('supplier_id')
        payment_method = params.get('payment_method')

        today = timezone.localdate()

        from transactions.models import Invoice, Expense, PurchaseBill
        from customers.models import Customer
        from suppliers.models import Supplier
        from django.db.models import Sum
        from decimal import Decimal
        from datetime import datetime, timedelta

        sales_qs = Invoice.objects.filter(business=biz).exclude(status='cancelled')
        expense_qs = Expense.objects.filter(business=biz)
        purchase_qs = PurchaseBill.objects.filter(business=biz)
        customer_qs = Customer.objects.filter(business=biz, is_active=True)
        supplier_qs = Supplier.objects.filter(business=biz, is_active=True)

        # 1. Date Range Filtering
        if period == 'today':
            sales_qs = sales_qs.filter(date=today)
            expense_qs = expense_qs.filter(date=today)
            purchase_qs = purchase_qs.filter(date=today)
        elif period == 'last_7_days':
            week_start = today - timedelta(days=7)
            sales_qs = sales_qs.filter(date__gte=week_start)
            expense_qs = expense_qs.filter(date__gte=week_start)
            purchase_qs = purchase_qs.filter(date__gte=week_start)
        elif period == 'this_month':
            sales_qs = sales_qs.filter(date__year=today.year, date__month=today.month)
            expense_qs = expense_qs.filter(date__year=today.year, date__month=today.month)
            purchase_qs = purchase_qs.filter(date__year=today.year, date__month=today.month)
        elif period == 'this_year':
            sales_qs = sales_qs.filter(date__year=today.year)
            expense_qs = expense_qs.filter(date__year=today.year)
            purchase_qs = purchase_qs.filter(date__year=today.year)
        elif period == 'custom' and start_date_str and end_date_str:
            try:
                s_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
                e_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
                sales_qs = sales_qs.filter(date__range=[s_date, e_date])
                expense_qs = expense_qs.filter(date__range=[s_date, e_date])
                purchase_qs = purchase_qs.filter(date__range=[s_date, e_date])
            except ValueError:
                pass

        # 2. Product Filtering
        if product_id and product_id != 'all':
            sales_qs = sales_qs.filter(items__product_id=product_id).distinct()
            purchase_qs = purchase_qs.filter(items__product_id=product_id).distinct()

        # 3. Customer Filtering
        if customer_id and customer_id != 'all':
            sales_qs = sales_qs.filter(customer_id=customer_id)
            customer_qs = customer_qs.filter(id=customer_id)

        # 4. Supplier Filtering
        if supplier_id and supplier_id != 'all':
            purchase_qs = purchase_qs.filter(supplier_id=supplier_id)
            supplier_qs = supplier_qs.filter(id=supplier_id)

        # 5. Payment Method Filtering
        if payment_method and payment_method != 'all':
            sales_qs = sales_qs.filter(payment_mode=payment_method)
            expense_qs = expense_qs.filter(payment_mode=payment_method)
            purchase_qs = purchase_qs.filter(payment_mode=payment_method)

        tot_rev = float(sales_qs.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))
        taxable_value = round(tot_rev / 1.18, 2) if tot_rev > 0 else 0.0
        total_gst = round(tot_rev - taxable_value, 2) if tot_rev > 0 else 0.0
        cgst = round(total_gst / 2.0, 2)
        sgst = round(total_gst / 2.0, 2)

        tot_exp = float(expense_qs.aggregate(tot=Sum('amount'))['tot'] or Decimal('0.00'))
        tot_purch = float(purchase_qs.aggregate(tot=Sum('total_amount'))['tot'] or Decimal('0.00'))

        gross_profit = round(tot_rev - tot_purch, 2)
        net_profit = round(gross_profit - tot_exp, 2)

        receivables = float(customer_qs.aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))
        payables = float(supplier_qs.aggregate(tot=Sum('opening_balance'))['tot'] or Decimal('0.00'))

        return Response({
            "success": True,
            "business_name": biz.name or "Your Business",
            "gstin": biz.gstin or "24AAAAA0000A1Z5",
            "owner_name": biz.owner_name or getattr(request.user, 'full_name', 'Business Owner'),
            "address": biz.address or "Gujarat, India",
            "report_date": str(today),
            "period": period,
            "language": lang,
            "applied_filters": {
                "period": period,
                "start_date": start_date_str,
                "end_date": end_date_str,
                "product_id": product_id,
                "customer_id": customer_id,
                "supplier_id": supplier_id,
                "payment_method": payment_method
            },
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
