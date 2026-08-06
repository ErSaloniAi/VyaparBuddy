import logging
from .intent_registry import IntentEnum
from .semantic_matcher import SemanticMatcher
from .tool_executor import ToolExecutor

logger = logging.getLogger(__name__)

INTENT_TO_TOOL_MAP = {
    IntentEnum.GET_TODAY_PROFIT: "get_today_profit",
    IntentEnum.GET_TOTAL_PROFIT: "get_total_profit",
    IntentEnum.GET_TODAY_SALES: "get_today_sales",
    IntentEnum.GET_TOTAL_SALES: "get_total_sales",
    IntentEnum.GET_TODAY_EXPENSES: "get_today_expenses",
    IntentEnum.GET_TOTAL_EXPENSES: "get_total_expenses",
    IntentEnum.GET_REVENUE: "get_revenue",
    IntentEnum.GET_CASH_BALANCE: "get_cash_balance",
    IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS: "get_pending_customer_payments",
    IntentEnum.GET_PENDING_DEALER_PAYMENTS: "get_pending_dealer_payments",
    IntentEnum.GET_CUSTOMER_DETAILS: "get_customer_details",
    IntentEnum.GET_SUPPLIER_DETAILS: "get_supplier_details",
    IntentEnum.GET_STOCK_STATUS: "get_stock_status",
    IntentEnum.GET_LOW_STOCK: "get_low_stock",
    IntentEnum.GET_TOP_PRODUCTS: "get_top_products",
    IntentEnum.GET_BUSINESS_SUMMARY: "get_business_summary",
    IntentEnum.ANALYZE_CASHFLOW_HEALTH: "get_cashflow",
    IntentEnum.ANALYZE_SALES_TREND: "get_sales_trend",
    IntentEnum.GET_DEAD_STOCK: "get_dead_stock",
    IntentEnum.GET_STOCK_PREDICTION: "get_stock_predictions",
    IntentEnum.GET_BUSINESS_HEALTH_SCORE: "calculate_business_health_score",
    IntentEnum.GENERATE_RECOMMENDATIONS: "generate_business_recommendations",
    IntentEnum.GET_BUSINESS_ALERTS: "get_business_alerts",
    IntentEnum.GET_RETURNS: "get_returns",
}


class FallbackEngine:
    """
    Deterministic Zero-External-API Fallback Engine.
    Guarantees clean, natural-language sentence responses in the user's language (Gujarati / Hindi / English).
    NEVER returns raw Python dictionaries or object strings like 'Business Data: {...}'.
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
                "intent": str(intent),
                "fallback_used": True,
                "engine_used": "ZERO_API_FALLBACK"
            }

        # Resolve correct whitelisted tool name
        tool_name = INTENT_TO_TOOL_MAP.get(intent)
        if not tool_name:
            intent_str = str(intent).lower()
            tool_name = intent_str if not intent_str.startswith("intentenum.") else intent_str.split(".")[-1]

        tool_res = ToolExecutor.execute_tool(tool_name, biz, user_id=user_id)
        reply_text = cls._format_template_response(intent, tool_res, lang, script)

        return {
            "success": True,
            "reply": reply_text,
            "intent": str(intent),
            "tool_result": tool_res,
            "fallback_used": True,
            "engine_used": "ZERO_API_FALLBACK"
        }

    @staticmethod
    def _get_clarification_prompt(lang: str, script: str) -> str:
        if lang == 'gu':
            return "શું તમે તમારી દુકાનના વેચાણ, નફા, ખર્ચ અથવા ઉધારી વિશે ફરીથી સ્પષ્ટ રીતે પૂછી શકો છો?"
        elif lang == 'hi':
            return "क्या आप अपनी दुकान की बिक्री, मुनाफा, खर्च या उधारी के बारे में फिर से स्पष्ट रूप से पूछ सकते हैं?"
        return "Could you please specify whether you want to check today's sales, profit, expenses, or customer dues?"

    @staticmethod
    def _format_template_response(intent: str, tool_res: dict, lang: str, script: str) -> str:
        data_available = tool_res.get("data_available", False)
        data = tool_res.get("data", {})

        if not data_available:
            msg = data.get("message", "No records found.")
            if lang == 'gu':
                return f"માહિતી: આજ માટે કોઈ ડેટા મળ્યો નથી. ({msg})"
            elif lang == 'hi':
                return f"सूचना: आज के लिए कोई डेटा दर्ज नहीं मिला। ({msg})"
            return f"Notice: {msg}"

        intent_name = intent.value if hasattr(intent, 'value') else str(intent)
        if isinstance(intent_name, str) and intent_name.startswith("IntentEnum."):
            intent_name = intent_name.replace("IntentEnum.", "")

        if intent_name in (IntentEnum.GET_TODAY_PROFIT, "GET_TODAY_PROFIT"):
            profit = data.get("net_profit_today", 0.0)
            sales = data.get("sales_today", 0.0)
            exp = data.get("expenses_today", 0.0)
            if lang == 'gu':
                if script == 'Latin':
                    return f"Aajno net profit ₹{profit:,.2f} chhe. (Sales: ₹{sales:,.2f}, Expenses: ₹{exp:,.2f})"
                return f"આજનો ચોખ્ખો નફો ₹{profit:,.2f} છે. (વેચાણ: ₹{sales:,.2f}, ખર્ચ: ₹{exp:,.2f})"
            elif lang == 'hi':
                if script == 'Latin':
                    return f"Aapka aaj ka net profit ₹{profit:,.2f} hai. (Sales: ₹{sales:,.2f}, Expenses: ₹{exp:,.2f})"
                return f"आज का शुद्ध मुनाफा ₹{profit:,.2f} है। (बिक्री: ₹{sales:,.2f}, खर्च: ₹{exp:,.2f})"
            return f"Today's net profit is ₹{profit:,.2f}. (Sales: ₹{sales:,.2f}, Expenses: ₹{exp:,.2f})"

        if intent_name in (IntentEnum.GET_TOTAL_PROFIT, "GET_TOTAL_PROFIT"):
            profit = data.get("total_profit", 0.0)
            if lang == 'gu':
                return f"અત્યાર સુધીનો કુલ નફો ₹{profit:,.2f} છે."
            elif lang == 'hi':
                return f"अब तक का कुल मुनाफा ₹{profit:,.2f} है।"
            return f"Total all-time net profit is ₹{profit:,.2f}."

        if intent_name in (IntentEnum.GET_TODAY_SALES, "GET_TODAY_SALES"):
            sales = data.get("sales_today", 0.0)
            cnt = data.get("orders_count", 0)
            if lang == 'gu':
                return f"આજનું કુલ વેચાણ {cnt} બિલમાં ₹{sales:,.2f} થયું છે."
            elif lang == 'hi':
                return f"आज की कुल बिक्री {cnt} बिलों में ₹{sales:,.2f} हुई है।"
            return f"Today's total sales stand at ₹{sales:,.2f} across {cnt} orders."

        if intent_name in (IntentEnum.GET_TOTAL_SALES, IntentEnum.GET_REVENUE, "GET_TOTAL_SALES", "GET_REVENUE"):
            sales = data.get("total_sales", 0.0)
            cnt = data.get("total_orders_count", 0)
            if lang == 'gu':
                return f"અત્યાર સુધીનું કુલ વેચાણ {cnt} બિલમાં ₹{sales:,.2f} થયું છે."
            elif lang == 'hi':
                return f"अब तक की कुल बिक्री {cnt} बिलों में ₹{sales:,.2f} हुई है।"
            return f"Total cumulative sales stand at ₹{sales:,.2f} across {cnt} orders."

        if intent_name in (IntentEnum.GET_TODAY_EXPENSES, "GET_TODAY_EXPENSES"):
            exp = data.get("expenses_today", 0.0)
            if lang == 'gu':
                return f"આજનો કુલ ખર્ચ ₹{exp:,.2f} નોંધાયેલ છે."
            elif lang == 'hi':
                return f"आज का कुल खर्च ₹{exp:,.2f} दर्ज हुआ है।"
            return f"Today's total expenses logged are ₹{exp:,.2f}."

        if intent_name in (IntentEnum.GET_TOTAL_EXPENSES, "GET_TOTAL_EXPENSES"):
            exp = data.get("total_expenses", 0.0)
            if lang == 'gu':
                return f"અત્યાર સુધીનો કુલ ખર્ચ ₹{exp:,.2f} નોંધાયેલ છે."
            elif lang == 'hi':
                return f"अब तक का कुल खर्च ₹{exp:,.2f} दर्ज हुआ है।"
            return f"Total all-time expenses logged are ₹{exp:,.2f}."

        if intent_name in (IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS, IntentEnum.GET_CUSTOMER_DETAILS, "GET_PENDING_CUSTOMER_PAYMENTS", "GET_CUSTOMER_DETAILS"):
            dues = data.get("total_pending_dues", 0.0)
            cnt = data.get("due_customers_count", 0)
            if lang == 'gu':
                return f"ગ્રાહકોની કુલ બાકી ઉધારી {cnt} ખાતામાં ₹{dues:,.2f} છે."
            elif lang == 'hi':
                return f"ग्राहकों की कुल बकाया उधारी {cnt} खातों में ₹{dues:,.2f} है।"
            return f"Total pending customer receivables are ₹{dues:,.2f} across {cnt} customers."

        if intent_name in (IntentEnum.GET_PENDING_DEALER_PAYMENTS, IntentEnum.GET_SUPPLIER_DETAILS, "GET_PENDING_DEALER_PAYMENTS", "GET_SUPPLIER_DETAILS"):
            payables = data.get("total_pending_payables", 0.0)
            cnt = data.get("due_suppliers_count", 0)
            if lang == 'gu':
                return f"સપ્લાયરોને ચૂકવવાની બાકી રકમ {cnt} ખાતામાં ₹{payables:,.2f} છે."
            elif lang == 'hi':
                return f"सप्लायर्स का कुल बकाया {cnt} खातों में ₹{payables:,.2f} है।"
            return f"Total pending supplier payables are ₹{payables:,.2f} across {cnt} suppliers."

        if intent_name in (IntentEnum.GET_LOW_STOCK, "GET_LOW_STOCK"):
            items = data.get("items", [])
            cnt = data.get("low_stock_count", 0)
            if not items:
                if lang == 'gu': return "દુકાનમાં તમામ વસ્તુઓનો સ્ટોક યોગ્ય માત્રામાં છે."
                elif lang == 'hi': return "दुकान में सभी सामान का स्टॉक सुरक्षित मात्रा में है।"
                return "All product stock levels are currently healthy."
            names = ", ".join([f"{item['product_name']} ({item['current_stock']} {item['unit']})" for item in items[:5]])
            if lang == 'gu':
                return f"દુકાનમાં {cnt} વસ્તુઓ ઓછા સ્ટોકમાં છે: {names}."
            elif lang == 'hi':
                return f"दुकान में {cnt} सामान कम स्टॉक में हैं: {names}।"
            return f"There are {cnt} items running low on stock: {names}."

        if intent_name in (IntentEnum.GET_STOCK_STATUS, "GET_STOCK_STATUS"):
            total = data.get("total_products", 0)
            healthy = data.get("healthy_stock_count", 0)
            low = data.get("low_stock_count", 0)
            if lang == 'gu':
                return f"કુલ {total} ઉત્પાદનોમાંથી {healthy} સુદ્રઢ સ્ટોકમાં છે અને {low} ઉત્પાદનો ઓછા સ્ટોકમાં છે."
            elif lang == 'hi':
                return f"कुल {total} सामानों में से {healthy} सुरक्षित हैं और {low} कम स्टॉक में हैं।"
            return f"Out of {total} total products, {healthy} have healthy stock levels and {low} are low on stock."

        if intent_name in (IntentEnum.GET_TOP_PRODUCTS, "GET_TOP_PRODUCTS"):
            items = data.get("top_products", [])
            if not items:
                if lang == 'gu': return "હજુ સુધી કોઈ વેચાણ નોંધાયું નથી."
                elif lang == 'hi': return "अभी तक कोई बिक्री दर्ज नहीं हुई है।"
                return "No sales items recorded yet."
            names = ", ".join([f"{item['product_name']} ({item['total_quantity_sold']} units)" for item in items[:5]])
            if lang == 'gu':
                return f"સૌથી વધુ વેચાતી મુખ્ય વસ્તુઓ: {names}."
            elif lang == 'hi':
                return f"सबसे ज्यादा बिकने वाले मुख्य सामान: {names}।"
            return f"Your top-selling products are: {names}."

        if intent_name in (IntentEnum.GET_BUSINESS_SUMMARY, "GET_BUSINESS_SUMMARY"):
            sales = data.get("today_sales", 0.0)
            exp = data.get("today_expenses", 0.0)
            profit = data.get("today_net_profit", 0.0)
            dues = data.get("pending_customer_dues", 0.0)
            score = data.get("business_health_score", 0)
            if lang == 'gu':
                return f"આજનો વ્યવસાય સારાંશ: વેચાણ ₹{sales:,.2f}, ખર્ચ ₹{exp:,.2f}, નફો ₹{profit:,.2f}. બાકી ઉધારી: ₹{dues:,.2f}. હેલ્થ સ્કોર: {score}/100."
            elif lang == 'hi':
                return f"आज का व्यापार सारांश: बिक्री ₹{sales:,.2f}, खर्च ₹{exp:,.2f}, मुनाफा ₹{profit:,.2f}। बकाया उधारी: ₹{dues:,.2f}। हेल्थ स्कोर: {score}/100।"
            return f"Today's Business Summary: Sales: ₹{sales:,.2f}, Expenses: ₹{exp:,.2f}, Net Profit: ₹{profit:,.2f}. Customer Dues: ₹{dues:,.2f}. Health Score: {score}/100."

        if intent_name in (IntentEnum.ANALYZE_SALES_TREND, "ANALYZE_SALES_TREND"):
            this_wk = data.get("this_week_revenue", 0.0)
            last_wk = data.get("last_week_revenue", 0.0)
            pct = data.get("growth_percentage", 0.0)
            if lang == 'gu':
                return f"આ અઠવાડિયાનું વેચાણ ₹{this_wk:,.2f} છે (ગયા અઠવાડિયે ₹{last_wk:,.2f} હતું), જે {pct}% ગ્રોથ દર્શાવે છે."
            elif lang == 'hi':
                return f"इस हफ्ते की बिक्री ₹{this_wk:,.2f} है (पिछले हफ्ते ₹{last_wk:,.2f} थी), जो {pct}% ग्रोथ दर्शाती है।"
            return f"This week's sales stand at ₹{this_wk:,.2f} compared to ₹{last_wk:,.2f} last week ({pct}% growth)."

        if intent_name in (IntentEnum.GET_BUSINESS_HEALTH_SCORE, "GET_BUSINESS_HEALTH_SCORE"):
            res_str = data.get("result", "")
            if lang == 'gu':
                return f"તમારો બિઝનેસ હેલ્થ સ્કોર: {res_str}."
            elif lang == 'hi':
                return f"आपका बिज़नेस हेल्थ स्कोर: {res_str}।"
            return f"Business Health Assessment: {res_str}."

        if intent_name in (IntentEnum.GENERATE_RECOMMENDATIONS, "GENERATE_RECOMMENDATIONS"):
            res_str = data.get("result", "")
            if lang == 'gu':
                return f"વ્યવસાય સુધારવાની સલાહ: 1. ગ્રાહકો પાસેથી બાકી ઉધારી સમયસર વસૂલ કરો. 2. ઓછા સ્ટોક વાળી વસ્તુઓ ત્વરિત ઓર્ડર કરો. ({res_str})"
            elif lang == 'hi':
                return f"व्यापार बढ़ाने के मुख्य सुझाव: 1. ग्राहकों से बकाया उधारी समय पर वसूलें। 2. कम स्टॉक वाले सामान का तुरंत ऑर्डर दें। ({res_str})"
            return f"Business Recommendations: 1. Collect pending customer receivables. 2. Reorder products with low stock levels. ({res_str})"

        if intent_name in (IntentEnum.GET_STOCK_PREDICTION, "GET_STOCK_PREDICTION"):
            preds = data.get("predictions", [])
            if not preds:
                if lang == 'gu': return "આગામી 7 દિવસમાં કોઈ સ્ટોક ખાલી થવાની સંભાવના નથી."
                elif lang == 'hi': return "अगले 7 दिनों में कोई सामान खत्म होने की संभावना नहीं है।"
                return "No products are predicted to run out of stock in the next 7 days."
            items = ", ".join([f"{p['product_name']} ({p['estimated_days_left']} days left)" for p in preds[:5]])
            if lang == 'gu':
                return f"આ વસ્તુઓ ટૂંક સમયમાં ખાલી થઈ શકે છે, રીઓર્ડર કરો: {items}."
            elif lang == 'hi':
                return f"ये सामान जल्द ही खत्म हो सकते हैं, रीऑर्डर करें: {items}।"
            return f"These items are predicted to run out soon and need reordering: {items}."

        if intent_name in (IntentEnum.GET_RETURNS, "GET_RETURNS"):
            cnt = data.get("total_return_transactions_count", 0)
            amt = data.get("total_refund_amount", 0.0)
            if lang == 'gu':
                return f"કુલ કેન્સલ અથવા રિટર્ન થયેલા ઓર્ડર: {cnt} (કુલ રિફંડ: ₹{amt:,.2f})."
            elif lang == 'hi':
                return f"कुल कैंसिल या रिटर्न हुए ऑर्डर: {cnt} (कुल रिफंड: ₹{amt:,.2f})।"
            return f"Total returned or cancelled transactions: {cnt} (Total refund: ₹{amt:,.2f})."

        # Final Clean Fallback Sentence
        if lang == 'gu':
            return "તમારા વ્યાપારના રેકોર્ડ અનુસાર તમામ આંકડા અને હિસાબ સિસ્ટમમાં સુરક્ષિત રીતે સંગ્રહિત છે."
        elif lang == 'hi':
            return "आपकी दुकान के रिकॉर्ड के अनुसार सभी आंकड़े और हिसाब सिस्टम में सुरक्षित रूप से दर्ज हैं।"
        return "According to your business records, your store's transactions are logged successfully."
