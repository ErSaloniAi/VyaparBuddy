import logging
from .intent_registry import IntentEnum
from .semantic_matcher import SemanticMatcher
from .tool_executor import ToolExecutor

logger = logging.getLogger(__name__)


class FallbackEngine:
    """
    Deterministic Zero-External-API Fallback Engine.
    Operates with ZERO calls to external LLM or embedding APIs.
    Uses scored keyword matching to answer top business intents gracefully when AI services fail.
    """

    @classmethod
    def process_query(cls, user_msg: str, biz, user_id: str = None) -> dict:
        logger.info(f"[FallbackEngine] Processing fallback query for msg: '{user_msg}'")
        
        match = SemanticMatcher.match_intent(user_msg)
        intent = match["intent"]
        lang = match["language"]
        script = match["script"]

        if intent == IntentEnum.NEEDS_CLARIFICATION or intent == IntentEnum.UNKNOWN:
            return {
                "success": True,
                "reply": cls._get_clarification_prompt(lang, script),
                "intent": IntentEnum.NEEDS_CLARIFICATION.value,
                "fallback_used": True,
                "engine_used": "ZERO_API_FALLBACK"
            }

        # Map intent to tool name
        tool_name = intent.lower() if isinstance(intent, str) else intent.value.lower()
        if intent == IntentEnum.GET_TODAY_PROFIT:
            tool_name = "get_today_profit"
        elif intent == IntentEnum.GET_TODAY_SALES:
            tool_name = "get_today_sales"
        elif intent == IntentEnum.GET_TODAY_EXPENSES:
            tool_name = "get_today_expenses"
        elif intent == IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS:
            tool_name = "get_pending_customer_payments"
        elif intent == IntentEnum.GET_BUSINESS_HEALTH_SCORE:
            tool_name = "calculate_business_health_score"
        elif intent == IntentEnum.GENERATE_RECOMMENDATIONS:
            tool_name = "generate_business_recommendations"
        elif intent == IntentEnum.GET_BUSINESS_ALERTS:
            tool_name = "get_business_alerts"

        tool_res = ToolExecutor.execute_tool(tool_name, biz, user_id=user_id)
        reply_text = cls._format_template_response(intent, tool_res, lang, script)

        return {
            "success": True,
            "reply": reply_text,
            "intent": intent,
            "tool_result": tool_res,
            "fallback_used": True,
            "engine_used": "ZERO_API_FALLBACK"
        }

    @staticmethod
    def _get_clarification_prompt(lang: str, script: str) -> str:
        if lang == 'hi':
            return "क्या आप अपनी दुकान की बिक्री, मुनाफा, खर्च या उधारी के बारे में फिर से स्पष्ट रूप से पूछ सकते हैं?"
        elif lang == 'gu':
            return "શું તમે તમારી દુકાનના વેચાણ, નફા, ખર્ચ અથવા ઉધારી વિશે ફરીથી સ્પષ્ટ રીતે પૂછી શકો છો?"
        return "Could you please specify whether you want to check today's sales, profit, expenses, or customer dues?"

    @staticmethod
    def _format_template_response(intent: str, tool_res: dict, lang: str, script: str) -> str:
        data_available = tool_res.get("data_available", False)
        data = tool_res.get("data", {})

        if not data_available:
            msg = data.get("message", "No records found.")
            if lang == 'hi':
                return f"सूचना: आज के लिए कोई डेटा दर्ज नहीं मिला। ({msg})"
            elif lang == 'gu':
                return f"માહિતી: આજ માટે કોઈ ડેટા મળ્યો નથી. ({msg})"
            return f"Notice: {msg}"

        if intent == IntentEnum.GET_TODAY_PROFIT:
            profit = data.get("net_profit_today", 0.0)
            sales = data.get("sales_today", 0.0)
            exp = data.get("expenses_today", 0.0)
            if lang == 'hi':
                return f"आज का शुद्ध मुनाफा ₹{profit:,.2f} है। (बिक्री: ₹{sales:,.2f}, खर्च: ₹{exp:,.2f})"
            elif lang == 'gu':
                return f"આજનો ચોખ્ખો નફો ₹{profit:,.2f} છે. (વેચાણ: ₹{sales:,.2f}, ખર્ચ: ₹{exp:,.2f})"
            return f"Today's net profit is ₹{profit:,.2f}. (Sales: ₹{sales:,.2f}, Expenses: ₹{exp:,.2f})"

        if intent == IntentEnum.GET_TODAY_SALES:
            sales = data.get("sales_today", 0.0)
            cnt = data.get("orders_count", 0)
            if lang == 'hi':
                return f"आज की कुल बिक्री {cnt} बिलों में ₹{sales:,.2f} हुई है।"
            elif lang == 'gu':
                return f"આજનું કુલ વેચાણ {cnt} બિલમાં ₹{sales:,.2f} થયું છે."
            return f"Today's total sales stand at ₹{sales:,.2f} across {cnt} orders."

        if intent == IntentEnum.GET_TODAY_EXPENSES:
            exp = data.get("expenses_today", 0.0)
            if lang == 'hi':
                return f"आज का कुल खर्च ₹{exp:,.2f} दर्ज हुआ है।"
            elif lang == 'gu':
                return f"આજનો કુલ ખર્ચ ₹{exp:,.2f} નોંધાયેલ છે."
            return f"Today's total expenses logged are ₹{exp:,.2f}."

        if intent == IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS:
            dues = data.get("total_pending_dues", 0.0)
            cnt = data.get("due_customers_count", 0)
            if lang == 'hi':
                return f"ग्राहकों की कुल बकाया उधारी {cnt} खातों में ₹{dues:,.2f} है।"
            elif lang == 'gu':
                return f"ગ્રાહકોની કુલ બાકી ઉધારી {cnt} ખાતામાં ₹{dues:,.2f} છે."
            return f"Total pending customer receivables are ₹{dues:,.2f} across {cnt} customers."

        return f"Business Data: {str(data)}"
