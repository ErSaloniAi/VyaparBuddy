import time
import logging
from decimal import Decimal
from django.utils import timezone
from .models import ConversationState, AIInteractionLog
from .semantic_matcher import SemanticMatcher
from .gemini_chat_engine import GeminiChatEngine
from .fallback_engine import FallbackEngine
from .cost_control import CostControlManager
from .circuit_breaker import gemini_circuit_breaker
from .intent_registry import IntentEnum

logger = logging.getLogger(__name__)

PROMPT_VERSION = "v2.0.0-gemini"


class ChatEngine:
    """
    Primary Orchestrator for the AI Business Partner.
    - Integrated with GeminiChatEngine (google.genai SDK with Function Calling)
    - 3-Language Multilingual Support (English, Hindi/Hinglish, Gujarati/Gujlish)
    - Circuit Breaker Protection: FallbackEngine when API is unavailable
    - RBAC & Tenant-Isolated Context Memory
    """

    @classmethod
    def process_chat_query(cls, user_msg: str, biz, user, request_id: str, context_lang: str = None) -> dict:
        start_time = time.time()
        
        # 1. Input Sanitization & Length Cap
        clean_msg = CostControlManager.sanitize_and_cap_message(user_msg)
        user_id_str = str(user.id) if user else "anon"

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

        # 4. Check Circuit Breaker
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

        # 5. Delegate to Primary Gemini Chat Engine with Function Calling
        lang_hint = context_lang or lang
        gemini_res = GeminiChatEngine.answer(
            user_msg=clean_msg,
            biz=biz,
            lang_hint=lang_hint,
            history=history
        )

        if gemini_res.get("success") and gemini_res.get("reply"):
            reply_text = gemini_res["reply"]
            tools_used = gemini_res.get("tools_used", [])
            model_used = gemini_res.get("model", "Gemini")
            res_lang = gemini_res.get("language", lang)
            res_script = gemini_res.get("script", script)

            gemini_circuit_breaker.record_success()

            # Update Conversation Memory
            history.append({"role": "user", "content": clean_msg})
            history.append({"role": "assistant", "content": reply_text})
            if len(history) > CostControlManager.MAX_CONTEXT_TURNS:
                history = history[-CostControlManager.MAX_CONTEXT_TURNS:]

            conv_state.history_json = history
            conv_state.last_intent = str(intent)
            conv_state.last_tool_used = tools_used[0] if tools_used else "gemini_reasoning"
            conv_state.save()

            cls._log_interaction(
                request_id=request_id, user=user, biz=biz, provider=f"Gemini ({model_used})",
                lang=res_lang, script=res_script, intent=intent, sem_score=confidence,
                candidates=candidate_intents, reply_text=reply_text,
                latency_ms=(time.time() - start_time) * 1000, fallback_used=False, engine_used="GEMINI_FUNCTION_CALLING"
            )

            return {
                "success": True,
                "response": reply_text,
                "reply": reply_text,
                "intent": intent,
                "tools_used": tools_used,
                "metadata": {
                    "language": res_lang,
                    "script": res_script,
                    "confidence": confidence,
                    "provider": "Gemini",
                    "model": model_used,
                    "prompt_version": PROMPT_VERSION
                }
            }

        # 6. Fallback if Gemini execution failed or returned no response
        logger.info(f"[ChatEngine] Gemini engine returned unsuccessful: {gemini_res.get('error')}. Routing to FallbackEngine.")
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
