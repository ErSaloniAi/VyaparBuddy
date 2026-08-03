import time
import logging
from decimal import Decimal
from django.utils import timezone
from .models import ConversationState, AIInteractionLog
from .semantic_matcher import SemanticMatcher
from .llm_provider import LLMProviderFactory
from .fallback_engine import FallbackEngine
from .tool_executor import ToolExecutor
from .cost_control import CostControlManager
from .response_validator import AIResponseValidator
from .circuit_breaker import gemini_circuit_breaker
from .intent_registry import IntentEnum

logger = logging.getLogger(__name__)

PROMPT_VERSION = "v1.2.0"


class ChatEngine:
    """
    Primary LLM Orchestrator for the AI Business Partner.
    - Prompt Versioning: v1.2.0
    - Circuit Breaker Protection: Prevents cascading API failures
    - Anti-Hallucination Response Validation: Validates numbers against tool outputs
    - RBAC & Tenant-Isolated 6-Turn Context Memory
    """

    @classmethod
    def process_chat_query(cls, user_msg: str, biz, user, request_id: str, context_lang: str = None) -> dict:
        start_time = time.time()
        
        # 1. Input Sanitization & Cost Control Length Cap
        clean_msg = CostControlManager.sanitize_and_cap_message(user_msg)
        user_id_str = str(user.id) if user else "anon"
        biz_id_str = str(biz.id)

        # Check Tenant Quotas
        quota_check = CostControlManager.check_tenant_quotas(biz)
        if not quota_check["is_allowed"]:
            return {
                "success": False,
                "error": quota_check["reason"],
                "reply": quota_check["reason"],
                "fallback_used": True
            }

        # 2. Semantic & Language Analysis
        sem_res = SemanticMatcher.match_intent(clean_msg, context_lang=context_lang)
        intent = sem_res["intent"]
        confidence = sem_res["confidence"]
        lang = sem_res["language"]
        script = sem_res["script"]
        candidate_intents = sem_res["candidate_intents"]
        needs_clarification = sem_res["needs_clarification"]

        # 3. Load Tenant-Isolated Conversation Memory (6 turns max)
        conv_state, _ = ConversationState.objects.get_or_create(user=user, business=biz)
        history = conv_state.history_json or []

        if len(history) > CostControlManager.MAX_CONTEXT_TURNS:
            history = history[-CostControlManager.MAX_CONTEXT_TURNS:]

        # Handle Low-Confidence / Clarification
        if needs_clarification or intent == IntentEnum.NEEDS_CLARIFICATION:
            fallback_res = FallbackEngine.process_query(clean_msg, biz, user_id=user_id_str)
            reply_text = fallback_res["reply"]
            
            cls._log_interaction(
                request_id=request_id, user=user, biz=biz, provider="Fallback",
                lang=lang, script=script, intent=IntentEnum.NEEDS_CLARIFICATION.value,
                sem_score=confidence, candidates=candidate_intents, reply_text=reply_text,
                latency_ms=(time.time() - start_time) * 1000, fallback_used=True, engine_used="FALLBACK_CLARIFICATION"
            )

            return {
                "success": True,
                "response": reply_text,
                "reply": reply_text,
                "intent": IntentEnum.NEEDS_CLARIFICATION.value,
                "metadata": {"language": lang, "script": script, "confidence": confidence, "prompt_version": PROMPT_VERSION}
            }

        # 4. Check Circuit Breaker & Resolve Provider
        if not gemini_circuit_breaker.allow_request():
            logger.warning("[ChatEngine] Circuit Breaker OPEN for Gemini. Routing directly to FallbackEngine.")
            fallback_res = FallbackEngine.process_query(clean_msg, biz, user_id=user_id_str)
            reply_text = fallback_res["reply"]

            cls._log_interaction(
                request_id=request_id, user=user, biz=biz, provider="FallbackEngine",
                lang=lang, script=script, intent=intent, sem_score=confidence,
                candidates=candidate_intents, reply_text=reply_text,
                latency_ms=(time.time() - start_time) * 1000, fallback_used=True, engine_used="CIRCUIT_BREAKER_FALLBACK"
            )

            return {
                "success": True,
                "response": reply_text,
                "reply": reply_text,
                "intent": intent,
                "metadata": {"language": lang, "script": script, "fallback_used": True, "circuit_breaker": "OPEN"}
            }

        provider = LLMProviderFactory.get_provider()

        if not provider:
            logger.info(f"[ChatEngine] Primary LLM Provider unavailable. Routing to FallbackEngine.")
            fallback_res = FallbackEngine.process_query(clean_msg, biz, user_id=user_id_str)
            reply_text = fallback_res["reply"]

            cls._log_interaction(
                request_id=request_id, user=user, biz=biz, provider="FallbackEngine",
                lang=lang, script=script, intent=intent, sem_score=confidence,
                candidates=candidate_intents, reply_text=reply_text,
                latency_ms=(time.time() - start_time) * 1000, fallback_used=True, engine_used="DETERMINISTIC_FALLBACK"
            )

            return {
                "success": True,
                "response": reply_text,
                "reply": reply_text,
                "intent": intent,
                "metadata": {"language": lang, "script": script, "fallback_used": True}
            }

        # Execute Tool & Format Output via LLM
        tool_name = intent.lower() if isinstance(intent, str) else intent.value.lower()
        if intent == IntentEnum.GET_TODAY_PROFIT: tool_name = "get_today_profit"
        elif intent == IntentEnum.GET_TODAY_SALES: tool_name = "get_today_sales"
        elif intent == IntentEnum.GET_TODAY_EXPENSES: tool_name = "get_today_expenses"
        elif intent == IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS: tool_name = "get_pending_customer_payments"
        elif intent == IntentEnum.GET_BUSINESS_HEALTH_SCORE: tool_name = "calculate_business_health_score"
        elif intent == IntentEnum.GENERATE_RECOMMENDATIONS: tool_name = "generate_business_recommendations"
        elif intent == IntentEnum.GET_BUSINESS_ALERTS: tool_name = "get_business_alerts"

        tool_res = ToolExecutor.execute_tool(tool_name, biz, user=user, tool_args={})

        biz_name = getattr(biz, 'name', getattr(biz, 'business_name', 'My Business'))
        sys_instruction = (
            f"You are VyaparBuddy AI Business Partner for '{biz_name}' (Prompt {PROMPT_VERSION}).\n"
            f"STRICT RULES:\n"
            f"1. Respond in {lang.upper()} matching script '{script}'.\n"
            f"2. NO HALLUCINATED NUMBERS: All sales, profit, expense, and stock figures MUST come directly from the provided tool result JSON.\n"
            f"3. Never render 'no records' as ₹0.\n"
            f"4. Be concise, professional, and helpful."
        )

        messages = history + [{"role": "user", "content": f"User Query: {clean_msg}\nTool Result JSON: {str(tool_res)}"}]

        try:
            llm_res = provider.generate_response(messages=messages, system_instruction=sys_instruction)
            reply_text = llm_res.get("content") or "Query processed successfully."
            gemini_circuit_breaker.record_success()

            # Anti-Hallucination Response Validation
            is_valid, sanitized_reply, unverified = AIResponseValidator.validate_and_sanitize_response(reply_text, tool_res)
            if not is_valid:
                logger.warning(f"[ChatEngine] Unverified numbers detected: {unverified}. Falling back to template responder.")
                fallback_res = FallbackEngine.process_query(clean_msg, biz, user_id=user_id_str)
                reply_text = fallback_res["reply"]

            # Update Memory (Capped at 6 turns)
            history.append({"role": "user", "content": clean_msg})
            history.append({"role": "assistant", "content": reply_text})
            if len(history) > CostControlManager.MAX_CONTEXT_TURNS:
                history = history[-CostControlManager.MAX_CONTEXT_TURNS:]
            
            conv_state.history_json = history
            conv_state.last_intent = str(intent)
            conv_state.last_tool_used = tool_name
            conv_state.save()

            cls._log_interaction(
                request_id=request_id, user=user, biz=biz, provider=llm_res.get("provider", "Gemini"),
                lang=lang, script=script, intent=intent, sem_score=confidence,
                candidates=candidate_intents, reply_text=reply_text,
                latency_ms=(time.time() - start_time) * 1000, fallback_used=False, engine_used="PRIMARY_LLM"
            )

            return {
                "success": True,
                "response": reply_text,
                "reply": reply_text,
                "intent": intent,
                "metadata": {"language": lang, "script": script, "confidence": confidence, "provider": llm_res.get("provider"), "prompt_version": PROMPT_VERSION}
            }
        except Exception as e:
            logger.error(f"[ChatEngine] LLM generation failed: {e}. Recording failure in CircuitBreaker.")
            gemini_circuit_breaker.record_failure()

            fallback_res = FallbackEngine.process_query(clean_msg, biz, user_id=user_id_str)
            reply_text = fallback_res["reply"]

            cls._log_interaction(
                request_id=request_id, user=user, biz=biz, provider="FallbackEngine",
                lang=lang, script=script, intent=intent, sem_score=confidence,
                candidates=candidate_intents, reply_text=reply_text,
                latency_ms=(time.time() - start_time) * 1000, fallback_used=True, engine_used="DETERMINISTIC_FALLBACK"
            )

            return {
                "success": True,
                "response": reply_text,
                "reply": reply_text,
                "intent": intent,
                "metadata": {"language": lang, "script": script, "fallback_used": True}
            }

    @staticmethod
    def _log_interaction(request_id, user, biz, provider, lang, script, intent, sem_score, candidates, reply_text, latency_ms, fallback_used, engine_used):
        try:
            AIInteractionLog.objects.create(
                request_id=request_id, user=user, business=biz, provider_name=provider,
                detected_language=lang, detected_script=script, detected_intent=str(intent),
                semantic_match_score=float(sem_score or 0.0), candidate_intents=candidates,
                response_text=reply_text[:1000], latency_ms=latency_ms,
                fallback_used=fallback_used, engine_used=engine_used
            )
        except Exception as e:
            logger.warning(f"[ChatEngine] Failed to log interaction: {e}")
