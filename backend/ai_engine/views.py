import uuid
import time
import logging
from decimal import Decimal
from django.conf import settings
from django.utils import timezone
from django.db import models
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from users.models import BusinessProfile, UserBusinessMembership
from products.models import Product
from transactions.models import Invoice, PurchaseBill, Expense
from customers.models import Customer

from .chat_engine import ChatEngine
from .business_health_service import BusinessHealthService
from .recommendation_engine import RecommendationEngine
from .alert_severity_engine import AlertSeverityEngine
from .recommendation_resolver import RecommendationResolver
from .bi_engine import BusinessIntelligenceEngine

logger = logging.getLogger(__name__)


def resolve_and_verify_tenant(request):
    """
    STRICT TENANT SECURITY VERIFICATION LAYER.
    Extracts client-supplied tenant ID from request body, context, header, or JWT claim.
    Verifies that request.user has an active membership or ownership for that exact ID.
    If verification FAILS (user has NO relationship to that tenant ID), returns (None, True) to trigger HTTP 403 Forbidden.
    If NO tenant ID is supplied by client, safely derives it from request.user's own profiles/memberships.
    Returns (business_profile, is_forbidden).
    """
    user = request.user
    req_data = request.data if isinstance(request.data, dict) else {}
    ctx_data = req_data.get('context', {}) if isinstance(req_data.get('context'), dict) else {}

    client_supplied_id = (
        req_data.get('business_id') or
        ctx_data.get('business_id') or
        request.headers.get('X-Business-Id') or
        request.headers.get('x-business-id') or
        (request.auth and hasattr(request.auth, 'get') and request.auth.get('business_id'))
    )

    if client_supplied_id:
        # Check if user owns or is a member of this specific business ID
        owned = hasattr(user, 'business_profiles') and user.business_profiles.filter(id=client_supplied_id).first()
        if owned:
            return (owned, False)

        member = UserBusinessMembership.objects.filter(user=user, business_id=client_supplied_id).first()
        if member:
            return (member.business, False)

        # SECURITY AUDIT: Client specified an unauthorized tenant ID!
        logger.warning(f"[SecurityAlert] Tenant tampering attempt! User {user.id} requested unauthorized business_id {client_supplied_id}")
        return (None, True)  # Trigger 403 Forbidden

    # Safe Fallback: No tenant ID supplied by client -> derive from user's own profile
    if hasattr(user, 'business_profiles'):
        biz = user.business_profiles.first()
        if biz:
            return (biz, False)

    mem = UserBusinessMembership.objects.filter(user=user).first()
    if mem:
        return (mem.business, False)

    return (None, False)


class AIChatView(APIView):
    """
    Primary AI Assistant Chat Endpoint.
    JWT Authenticated + Multi-Tenant Verified.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        req_id = f"req_{uuid.uuid4().hex[:8]}"

        # 1. Strict Tenant Resolution & Verification
        biz, is_forbidden = resolve_and_verify_tenant(request)
        if is_forbidden:
            return Response(
                {"error": "Forbidden: You do not have permission to access this business profile."},
                status=status.HTTP_403_FORBIDDEN
            )

        if not biz:
            return Response(
                {"success": False, "error": "No business profile found. Please complete your business setup first."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 2. Extract Message
        user_msg = request.data.get('message') if isinstance(request.data, dict) else None
        if not user_msg or not str(user_msg).strip():
            return Response(
                {"success": False, "error": "Message parameter is required and cannot be empty."},
                status=status.HTTP_400_BAD_REQUEST
            )

        ctx_data = request.data.get('context', {}) if isinstance(request.data, dict) and isinstance(request.data.get('context'), dict) else {}
        context_lang = ctx_data.get('language')

        # 3. Delegate to Primary Chat Engine
        res = ChatEngine.process_chat_query(
            user_msg=user_msg,
            biz=biz,
            user=request.user,
            request_id=req_id,
            context_lang=context_lang
        )

        return Response(res)


class AIBusinessIntelligenceView(APIView):
    """
    Dedicated AI Business Intelligence Endpoint.
    JWT Authenticated + Multi-Tenant Verified.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        biz, is_forbidden = resolve_and_verify_tenant(request)
        if is_forbidden:
            return Response(
                {"error": "Forbidden: You do not have permission to access this business profile."},
                status=status.HTTP_403_FORBIDDEN
            )

        if not biz:
            return Response(
                {"error": "No business profile found. Please complete your business profile in Settings."},
                status=status.HTTP_400_BAD_REQUEST
            )

        lang = request.query_params.get('lang') or getattr(biz, 'language', 'en') or 'en'
        if lang.startswith('hi'): lang = 'hi'
        elif lang.startswith('gu'): lang = 'gu'
        else: lang = 'en'

        health = BusinessHealthService.calculate_business_health_score(biz)
        alerts = AlertSeverityEngine.generate_alerts(biz)
        raw_recos = RecommendationEngine.generate_recommendations(biz)
        resolved_recos = RecommendationResolver.resolve_conflicts(raw_recos)

        return Response({
            "business_name": getattr(biz, 'name', getattr(biz, 'business_name', 'My Business')),
            "language": lang,
            "health_score": health,
            "alerts": alerts,
            "recommendations": resolved_recos
        })


class AIInsightsView(APIView):
    """
    AI Insights Summary Endpoint for Dashboard Overview.
    JWT Authenticated + Multi-Tenant Verified.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        biz, is_forbidden = resolve_and_verify_tenant(request)
        if is_forbidden:
            return Response(
                {"error": "Forbidden: You do not have permission to access this business profile."},
                status=status.HTTP_403_FORBIDDEN
            )

        if not biz:
            return Response({
                "insights": ["Business profile setup is incomplete."],
                "action_items": ["Complete your business profile in Settings."],
                "business_setup": {"is_complete": False, "missing_fields": ["Business Profile"]}
            })

        health = BusinessHealthService.calculate_business_health_score(biz)
        alerts = AlertSeverityEngine.generate_alerts(biz)

        return Response({
            "health_score": health,
            "alerts_count": len(alerts),
            "top_alerts": alerts[:3]
        })
