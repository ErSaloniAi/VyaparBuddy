from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status

from users.models import BusinessProfile, UserBusinessMembership
from .intent_registry import IntentEnum, MASTER_INTENT_REGISTRY
from .semantic_matcher import SemanticMatcher
from .business_health_service import BusinessHealthService
from .alert_severity_engine import AlertSeverityEngine
from .recommendation_engine import RecommendationEngine
from .recommendation_resolver import RecommendationResolver
from .report_service import ReportGenerationService
from .fallback_engine import FallbackEngine
from .tool_executor import ToolExecutor
from .services import AIServiceExecutor
from .cache_manager import AICacheManager
from .permission_manager import AIPermissionManager, ROLE_OWNER, ROLE_MANAGER, ROLE_ACCOUNTANT, ROLE_STAFF
from .response_validator import AIResponseValidator
from .circuit_breaker import CircuitBreaker, gemini_circuit_breaker
from .cost_control import CostControlManager
from .models import ConversationState, AIInteractionLog

User = get_user_model()


class TenantSecurityAuditTests(TestCase):
    """1. TENANT SECURITY AUDIT SUITE (6 Tests)"""

    def setUp(self):
        self.user_a = User.objects.create_user(email='user_a@audit.com', password='Password123!', full_name='User A')
        self.biz_a = BusinessProfile.objects.create(name='Store A', user=self.user_a, owner_name='User A')

        self.user_b = User.objects.create_user(email='user_b@audit.com', password='Password123!', full_name='User B')
        self.biz_b = BusinessProfile.objects.create(name='Store B', user=self.user_b, owner_name='User B')

        self.client_a = APIClient()
        self.client_a.force_authenticate(user=self.user_a)

    def test_tenant_tampering_header_returns_403(self):
        res = self.client_a.post('/api/ai/chat/', {"message": "Profit?"}, format='json', HTTP_X_BUSINESS_ID=str(self.biz_b.id))
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_tenant_tampering_body_returns_403(self):
        res = self.client_a.post('/api/ai/chat/', {"message": "Sales?", "business_id": str(self.biz_b.id)}, format='json')
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_tenant_tampering_context_returns_403(self):
        res = self.client_a.post('/api/ai/chat/', {"message": "Dues?", "context": {"business_id": str(self.biz_b.id)}}, format='json')
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_legitimate_tenant_access_succeeds(self):
        res = self.client_a.post('/api/ai/chat/', {"message": "aaj ka munafa kitna hai"}, format='json', HTTP_X_BUSINESS_ID=str(self.biz_a.id))
        self.assertEqual(res.status_code, status.HTTP_200_OK)

    def test_bi_endpoint_tenant_tampering_returns_403(self):
        res = self.client_a.get('/api/ai/business-intelligence/', HTTP_X_BUSINESS_ID=str(self.biz_b.id))
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_insights_endpoint_tenant_tampering_returns_403(self):
        res = self.client_a.get('/api/ai/insights/', HTTP_X_BUSINESS_ID=str(self.biz_b.id))
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)


class RoleBasedAccessControlTests(TestCase):
    """2. ROLE-BASED ACCESS CONTROL SUITE (4 Tests)"""

    def setUp(self):
        self.owner = User.objects.create_user(email='owner@rbac.com', password='Password123!', full_name='Owner')
        self.biz = BusinessProfile.objects.create(name='RBAC Shop', user=self.owner, owner_name='Owner')

        self.staff_user = User.objects.create_user(email='staff@rbac.com', password='Password123!', full_name='Staff')
        UserBusinessMembership.objects.create(user=self.staff_user, business=self.biz, role=ROLE_STAFF)

        self.acc_user = User.objects.create_user(email='acc@rbac.com', password='Password123!', full_name='Accountant')
        UserBusinessMembership.objects.create(user=self.acc_user, business=self.biz, role=ROLE_ACCOUNTANT)

    def test_owner_has_full_tool_permissions(self):
        self.assertTrue(AIPermissionManager.can_execute_tool(self.owner, self.biz, "get_today_profit"))
        self.assertTrue(AIPermissionManager.can_execute_tool(self.owner, self.biz, "generate_business_recommendations"))

    def test_staff_permitted_for_sales_tool(self):
        self.assertTrue(AIPermissionManager.can_execute_tool(self.staff_user, self.biz, "get_today_sales"))

    def test_staff_denied_for_recommendations_tool(self):
        self.assertFalse(AIPermissionManager.can_execute_tool(self.staff_user, self.biz, "generate_business_recommendations"))

    def test_accountant_permitted_for_profit_and_expenses(self):
        self.assertTrue(AIPermissionManager.can_execute_tool(self.acc_user, self.biz, "get_today_profit"))
        self.assertTrue(AIPermissionManager.can_execute_tool(self.acc_user, self.biz, "get_today_expenses"))


class ResponseValidatorTests(TestCase):
    """3. RESPONSE VALIDATION SUITE (2 Tests)"""

    def test_valid_response_numbers_pass(self):
        tool_output = {"data": {"sales_today": 24500.0, "orders_count": 12}}
        res_text = "Today's sales revenue is ₹24,500 across 12 orders."
        is_valid, _, unverified = AIResponseValidator.validate_and_sanitize_response(res_text, tool_output)
        self.assertTrue(is_valid)
        self.assertEqual(len(unverified), 0)

    def test_unverified_hallucinated_numbers_blocked(self):
        tool_output = {"data": {"sales_today": 24500.0, "orders_count": 12}}
        hallucinated_text = "Today's sales revenue is ₹99,999 with 500 orders."
        is_valid, _, unverified = AIResponseValidator.validate_and_sanitize_response(hallucinated_text, tool_output)
        self.assertFalse(is_valid)
        self.assertIn(99999.0, unverified)


class CacheManagerAuditTests(TestCase):
    """4. CACHE INVALIDATION SUITE (4 Tests)"""

    def setUp(self):
        self.user = User.objects.create_user(email='cache@test.com', password='Password123!')
        self.biz_1 = BusinessProfile.objects.create(name='Cache Shop 1', user=self.user)
        self.biz_2 = BusinessProfile.objects.create(name='Cache Shop 2', user=self.user)

    def test_analytical_tool_cached(self):
        data = {"score": 85}
        AICacheManager.set_cached_tool_result(str(self.user.id), str(self.biz_1.id), "calculate_business_health_score", data)
        cached = AICacheManager.get_cached_tool_result(str(self.user.id), str(self.biz_1.id), "calculate_business_health_score")
        self.assertEqual(cached, data)

    def test_realtime_fact_tool_never_cached(self):
        data = {"sales": 5000}
        AICacheManager.set_cached_tool_result(str(self.user.id), str(self.biz_1.id), "get_today_sales", data)
        cached = AICacheManager.get_cached_tool_result(str(self.user.id), str(self.biz_1.id), "get_today_sales")
        self.assertIsNone(cached)

    def test_atomic_cache_invalidation(self):
        data = {"score": 90}
        AICacheManager.set_cached_tool_result(str(self.user.id), str(self.biz_1.id), "calculate_business_health_score", data)
        AICacheManager.invalidate_business_cache(str(self.biz_1.id))
        cached = AICacheManager.get_cached_tool_result(str(self.user.id), str(self.biz_1.id), "calculate_business_health_score")
        self.assertIsNone(cached)

    def test_cross_tenant_cache_isolation(self):
        data_1 = {"score": 100}
        data_2 = {"score": 50}
        AICacheManager.set_cached_tool_result(str(self.user.id), str(self.biz_1.id), "calculate_business_health_score", data_1)
        AICacheManager.set_cached_tool_result(str(self.user.id), str(self.biz_2.id), "calculate_business_health_score", data_2)

        res_1 = AICacheManager.get_cached_tool_result(str(self.user.id), str(self.biz_1.id), "calculate_business_health_score")
        res_2 = AICacheManager.get_cached_tool_result(str(self.user.id), str(self.biz_2.id), "calculate_business_health_score")
        self.assertEqual(res_1, data_1)
        self.assertEqual(res_2, data_2)


class CircuitBreakerTests(TestCase):
    """5. CIRCUIT BREAKER SUITE (1 Test)"""

    def test_circuit_breaker_flow(self):
        cb = CircuitBreaker("TestProvider", max_failures=2, cooldown_seconds=1)
        self.assertTrue(cb.allow_request())

        cb.record_failure()
        self.assertTrue(cb.allow_request())

        cb.record_failure()
        self.assertFalse(cb.allow_request())  # Now OPEN

        cb.record_success()
        self.assertTrue(cb.allow_request())  # Now CLOSED


class MultilingualSemanticRoutingTests(TestCase):
    """8. MULTILINGUAL SEMANTIC ROUTING SUITE (13 Tests)"""

    def test_devanagari_hindi_profit(self):
        res = SemanticMatcher.match_intent("आज का मुनाफा कितना है")
        self.assertEqual(res["intent"], IntentEnum.GET_TODAY_PROFIT)

    def test_devanagari_hindi_sales(self):
        res = SemanticMatcher.match_intent("आज की बिक्री कितनी हुई")
        self.assertEqual(res["intent"], IntentEnum.GET_TODAY_SALES)

    def test_devanagari_hindi_expenses(self):
        res = SemanticMatcher.match_intent("आज का खर्च कितना है")
        self.assertEqual(res["intent"], IntentEnum.GET_TODAY_EXPENSES)

    def test_gujarati_script_profit(self):
        res = SemanticMatcher.match_intent("આજનો નફો કેટલો છે")
        self.assertEqual(res["intent"], IntentEnum.GET_TODAY_PROFIT)

    def test_gujarati_script_sales(self):
        res = SemanticMatcher.match_intent("આજનું વેચાણ કેટલું થયું")
        self.assertEqual(res["intent"], IntentEnum.GET_TODAY_SALES)

    def test_gujarati_script_expenses(self):
        res = SemanticMatcher.match_intent("આજનો ખર્ચ કેટલો થયો")
        self.assertEqual(res["intent"], IntentEnum.GET_TODAY_EXPENSES)

    def test_romanized_hindi_profit(self):
        res = SemanticMatcher.match_intent("aaj kitna munafa hua")
        self.assertEqual(res["intent"], IntentEnum.GET_TODAY_PROFIT)

    def test_romanized_hindi_sales(self):
        res = SemanticMatcher.match_intent("aaj kitna sale hua")
        self.assertEqual(res["intent"], IntentEnum.GET_TODAY_SALES)

    def test_romanized_gujarati_profit(self):
        res = SemanticMatcher.match_intent("aaje nafo ketlo thayo")
        self.assertEqual(res["intent"], IntentEnum.GET_TODAY_PROFIT)

    def test_romanized_gujarati_sales(self):
        res = SemanticMatcher.match_intent("aaje vechan ketlu thayu")
        self.assertEqual(res["intent"], IntentEnum.GET_TODAY_SALES)

    def test_zero_keyword_equivalence_ketlu_bachyu(self):
        res = SemanticMatcher.match_intent("ketlu bachyu")
        self.assertEqual(res["intent"], IntentEnum.GET_TODAY_PROFIT)

    def test_code_mixed_hinglish(self):
        res = SemanticMatcher.match_intent("aaj total sale kitna hai yaar")
        self.assertEqual(res["intent"], IntentEnum.GET_TODAY_SALES)

    def test_code_mixed_gujlish(self):
        res = SemanticMatcher.match_intent("aaje shop nu total vechan ketlu thiyu")
        self.assertEqual(res["intent"], IntentEnum.GET_TODAY_SALES)


class BusinessIntelligenceEngineAuditTests(TestCase):
    """7. BUSINESS INTELLIGENCE & RECOMMENDATIONS SUITE (7 Tests)"""

    def setUp(self):
        self.user = User.objects.create_user(email='bi@test.com', password='Password123!')
        self.biz = BusinessProfile.objects.create(name='BI Shop', user=self.user)

    def test_health_score_repeatability(self):
        h1 = BusinessHealthService.calculate_business_health_score(self.biz)
        h2 = BusinessHealthService.calculate_business_health_score(self.biz)
        self.assertEqual(h1["score"], h2["score"])

    def test_recommendation_priority_order(self):
        recos = RecommendationEngine.generate_recommendations(self.biz)
        resolved = RecommendationResolver.resolve_conflicts(recos)
        weights = [RecommendationEngine.PRIORITY_WEIGHTS[r["priority"]] for r in resolved]
        self.assertEqual(weights, sorted(weights, reverse=True))

    def test_recommendation_conflict_suppression(self):
        conflicting = [
            {"priority": "critical", "reason": "Low stock", "action": "Place urgent reorder for items"},
            {"priority": "low", "reason": "Inventory high", "action": "Reduce inventory purchases"}
        ]
        resolved = RecommendationResolver.resolve_conflicts(conflicting)
        self.assertEqual(len(resolved), 1)
        self.assertEqual(resolved[0]["priority"], "critical")

    def test_alert_severity_order(self):
        alerts = AlertSeverityEngine.generate_alerts(self.biz)
        weights = [AlertSeverityEngine.SEVERITY_WEIGHTS[a["severity"]] for a in alerts]
        self.assertEqual(weights, sorted(weights, reverse=True))

    def test_empty_sales_data_wording(self):
        res = AIServiceExecutor.get_today_sales(self.biz)
        self.assertFalse(res["data_available"])
        self.assertIn("No sales transactions logged", res["data"]["message"])

    def test_empty_expenses_data_wording(self):
        res = AIServiceExecutor.get_today_expenses(self.biz)
        self.assertFalse(res["data_available"])
        self.assertIn("No expense entries recorded", res["data"]["message"])

    def test_empty_profit_data_wording(self):
        res = AIServiceExecutor.get_today_profit(self.biz)
        self.assertFalse(res["data_available"])
        self.assertIn("No sales, purchase, or expense entries recorded", res["data"]["message"])


class ReportConsistencyTests(TestCase):
    """10. REPORT CONSISTENCY SUITE (3 Tests)"""

    def setUp(self):
        self.user = User.objects.create_user(email='report@test.com', password='Password123!')
        self.biz = BusinessProfile.objects.create(name='Report Shop', user=self.user)

    def test_daily_report_consistency(self):
        rep = ReportGenerationService.generate_daily_report(self.biz)
        self.assertEqual(rep["report_type"], "DAILY_SNAPSHOT")
        self.assertIn("health_score", rep)

    def test_weekly_report_consistency(self):
        rep = ReportGenerationService.generate_weekly_report(self.biz)
        self.assertEqual(rep["report_type"], "WEEKLY_ANALYSIS")

    def test_monthly_report_consistency(self):
        rep = ReportGenerationService.generate_monthly_report(self.biz)
        self.assertEqual(rep["report_type"], "MONTHLY_GROWTH")


class CostControlAuditTests(TestCase):
    """6. COST CONTROL SUITE (2 Tests)"""

    def test_message_length_truncation(self):
        long_msg = "a" * 1500
        capped = CostControlManager.sanitize_and_cap_message(long_msg)
        self.assertEqual(len(capped), 1000)

    def test_quota_check_passes(self):
        user = User.objects.create_user(email='quota@test.com', password='Password123!')
        biz = BusinessProfile.objects.create(name='Quota Shop', user=user)
        check = CostControlManager.check_tenant_quotas(biz)
        self.assertTrue(check["is_allowed"])


class FallbackEngineAuditTests(TestCase):
    """14. ZERO-API FALLBACK SUITE (3 Tests)"""

    def setUp(self):
        self.user = User.objects.create_user(email='fb@test.com', password='Password123!')
        self.biz = BusinessProfile.objects.create(name='FB Shop', user=self.user)

    def test_fallback_profit_query(self):
        res = FallbackEngine.process_query("aaj kitna munafa hua", self.biz, user_id=str(self.user.id))
        self.assertTrue(res["success"])
        self.assertTrue(res["fallback_used"])

    def test_fallback_sales_query(self):
        res = FallbackEngine.process_query("aaj kitni sale hui", self.biz, user_id=str(self.user.id))
        self.assertTrue(res["success"])
        self.assertTrue(res["fallback_used"])

    def test_fallback_clarification_prompt(self):
        res = FallbackEngine.process_query("random string", self.biz, user_id=str(self.user.id))
        self.assertTrue(res["success"])
        self.assertTrue("specify" in res["reply"].lower() or "clarify" in res["reply"].lower() or "ખર્ચ" in res["reply"] or "બિક્રી" in res["reply"])


class ContentBasedMultilingualProfitTests(TestCase):
    """15. REAL CONTENT-BASED MULTILINGUAL PROFIT TEST SUITE"""

    def setUp(self):
        from decimal import Decimal
        from transactions.models import Invoice, Expense
        self.user = User.objects.create_user(email='content_test@vyapar.com', password='Password123!')
        self.biz = BusinessProfile.objects.create(name='Live Test Shop', user=self.user)
        # Seed an invoice of ₹50,000 and expense of ₹10,000 -> Net Profit = ₹40,000.00
        Invoice.objects.create(
            business=self.biz,
            invoice_number="INV-TEST-001",
            total_amount=Decimal('50000.00'),
            status='finalized'
        )
        Expense.objects.create(
            business=self.biz,
            category="Rent",
            amount=Decimal('10000.00')
        )

    def test_all_5_languages_contain_real_orm_profit_figure(self):
        from .chat_engine import ChatEngine
        test_queries = [
            ("aaj no nafo", "Gujlish"),
            ("Mera profit kitna hai", "Hinglish"),
            ("What is my net profit today?", "English"),
            ("આજનો નફો કેટલો છે", "Gujarati Script"),
            ("आज का मुनाफा कितना है", "Hindi Script")
        ]

        expected_profit_figure = "40,000.00"

        for query, label in test_queries:
            res = ChatEngine.process_chat_query(query, self.biz, self.user, request_id=f"test_{label}")
            reply = res.get("reply", "")
            self.assertIn(
                expected_profit_figure,
                reply,
                f"FAILED for [{label}] input '{query}': Response '{reply}' did NOT contain real profit figure '{expected_profit_figure}'!"
            )

