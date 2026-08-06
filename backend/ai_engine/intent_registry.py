from enum import Enum

class IntentEnum(str, Enum):
    # Fact Retrieval Intents
    GET_TODAY_PROFIT = "GET_TODAY_PROFIT"
    GET_TOTAL_PROFIT = "GET_TOTAL_PROFIT"
    GET_TODAY_SALES = "GET_TODAY_SALES"
    GET_TOTAL_SALES = "GET_TOTAL_SALES"
    GET_TODAY_EXPENSES = "GET_TODAY_EXPENSES"
    GET_TOTAL_EXPENSES = "GET_TOTAL_EXPENSES"
    GET_REVENUE = "GET_REVENUE"
    GET_CASH_BALANCE = "GET_CASH_BALANCE"
    GET_PENDING_CUSTOMER_PAYMENTS = "GET_PENDING_CUSTOMER_PAYMENTS"
    GET_PENDING_DEALER_PAYMENTS = "GET_PENDING_DEALER_PAYMENTS"
    GET_STOCK_STATUS = "GET_STOCK_STATUS"
    GET_LOW_STOCK = "GET_LOW_STOCK"
    GET_TOP_PRODUCTS = "GET_TOP_PRODUCTS"
    GET_CUSTOMER_DETAILS = "GET_CUSTOMER_DETAILS"
    GET_SUPPLIER_DETAILS = "GET_SUPPLIER_DETAILS"
    
    # Business Intelligence & Derived Analytics Intents
    ANALYZE_PROFIT_TREND = "ANALYZE_PROFIT_TREND"
    ANALYZE_SALES_TREND = "ANALYZE_SALES_TREND"
    ANALYZE_EXPENSE_TREND = "ANALYZE_EXPENSE_TREND"
    ANALYZE_INVENTORY_RISK = "ANALYZE_INVENTORY_RISK"
    ANALYZE_CASHFLOW_HEALTH = "ANALYZE_CASHFLOW_HEALTH"
    GET_BUSINESS_HEALTH_SCORE = "GET_BUSINESS_HEALTH_SCORE"
    GET_BUSINESS_SUMMARY = "GET_BUSINESS_SUMMARY"
    GENERATE_RECOMMENDATIONS = "GENERATE_RECOMMENDATIONS"
    GET_BUSINESS_ALERTS = "GET_BUSINESS_ALERTS"
    GET_DEAD_STOCK = "GET_DEAD_STOCK"
    GET_STOCK_PREDICTION = "GET_STOCK_PREDICTION"
    GET_RETURNS = "GET_RETURNS"
    
    # Special Pipeline Intents
    NEEDS_CLARIFICATION = "NEEDS_CLARIFICATION"
    UNKNOWN = "UNKNOWN"


# Master Intent Registry — Single Source of Truth for Tools, Fallbacks, & Semantic Prompts
MASTER_INTENT_REGISTRY = {
    IntentEnum.GET_TODAY_PROFIT: {
        "intent": IntentEnum.GET_TODAY_PROFIT,
        "category": "Profit Analysis",
        "tool_name": "get_today_profit",
        "description": "Retrieves real-time net profit for today (sales minus purchases minus expenses).",
        "example_phrases": {
            "en": ["today's profit", "how much did we earn today", "today net profit", "what is today profit", "how much did we make"],
            "hi_devanagari": ["आज का मुनाफा कितना है", "आज की कमाई", "आज कितना फायदा हुआ", "आज का नेट प्रॉफिट"],
            "hi_roman": ["aaj ka munafa kitna hai", "aaj kitna bacha", "aaj kitna kamaya", "aaj ka fayda", "aaj net profit kitna hai"],
            "gu_gujarati": ["આજનો નફો કેટલો છે", "આજે કેટલા કમાયા", "આજની કમાણી", "આજનો ચોખ્ખો નફો"],
            "gu_roman": ["aaje nafo ketlo thayo", "aaje kero nafo thayo", "ketlu bachyu", "aajni kamani", "aaje ketla kamaya"]
        }
    },
    IntentEnum.GET_TOTAL_PROFIT: {
        "intent": IntentEnum.GET_TOTAL_PROFIT,
        "category": "Profit Analysis",
        "tool_name": "get_total_profit",
        "description": "Retrieves all-time total cumulative net profit.",
        "example_phrases": {
            "en": ["total profit", "all time profit", "overall earnings", "total net profit"],
            "hi_devanagari": ["कुल मुनाफा कितना है", "कुल कमाई", "अब तक का कुल फायदा"],
            "hi_roman": ["total munafa kitna hai", "ab tak ka total profit", "kul kamai"],
            "gu_gujarati": ["કુલ નફો કેટલો છે", "અત્યાર સુધીની કુલ કમાણી"],
            "gu_roman": ["total nafo ketlo thayo", "kul kamani ketli chhe"]
        }
    },
    IntentEnum.GET_TODAY_SALES: {
        "intent": IntentEnum.GET_TODAY_SALES,
        "category": "Sales Intelligence",
        "tool_name": "get_today_sales",
        "description": "Retrieves today's total sales revenue and order counts.",
        "example_phrases": {
            "en": ["today sales", "today revenue", "sales today", "how much did we sell today"],
            "hi_devanagari": ["आज की बिक्री", "आज की सेल कितनी है", "आज का कुल विक्रय"],
            "hi_roman": ["aaj ki bikri kitni hai", "aaj kitna sale hua", "aaj ki total sale"],
            "gu_gujarati": ["આજનું વેચાણ કેટલું છે", "આજની સેલ"],
            "gu_roman": ["aajnu vechan ketlu thayo", "aajni sale ketli thai"]
        }
    },
    IntentEnum.GET_TOTAL_SALES: {
        "intent": IntentEnum.GET_TOTAL_SALES,
        "category": "Sales Intelligence",
        "tool_name": "get_total_sales",
        "description": "Retrieves total cumulative sales revenue and total order count.",
        "example_phrases": {
            "en": ["total sales", "overall sales", "all time revenue"],
            "hi_devanagari": ["कुल बिक्री कितनी हुई", "कुल सेल"],
            "hi_roman": ["total sale kitni hui", "kul bikri"],
            "gu_gujarati": ["કુલ વેચાણ કેટલું થયું", "કુલ સેલ"],
            "gu_roman": ["total vechan ketlu thayu", "kul sale"]
        }
    },
    IntentEnum.GET_TODAY_EXPENSES: {
        "intent": IntentEnum.GET_TODAY_EXPENSES,
        "category": "Expense Management",
        "tool_name": "get_today_expenses",
        "description": "Retrieves total expenses logged today.",
        "example_phrases": {
            "en": ["today expenses", "expenses today", "how much did we spend today"],
            "hi_devanagari": ["आज का खर्च कितना है", "आज के खर्चे"],
            "hi_roman": ["aaj ka kharcha kitna hai", "aaj kitna kharch hua"],
            "gu_gujarati": ["આજનો ખર્ચ કેટલો છે", "આજના ખર્ચા"],
            "gu_roman": ["aajno kharch ketlo thayo", "aaje ketlo kharch thayo"]
        }
    },
    IntentEnum.GET_TOTAL_EXPENSES: {
        "intent": IntentEnum.GET_TOTAL_EXPENSES,
        "category": "Expense Management",
        "tool_name": "get_total_expenses",
        "description": "Retrieves total cumulative expenses across all categories.",
        "example_phrases": {
            "en": ["total expenses", "overall expense", "all time expenditure"],
            "hi_devanagari": ["कुल खर्च कितना है", "कुल खर्चे"],
            "hi_roman": ["total kharcha kitna hua", "kul kharch"],
            "gu_gujarati": ["કુલ ખર્ચ કેટલો થયો", "કુલ ખર્ચા"],
            "gu_roman": ["total kharch ketlo thayo", "kul kharch"]
        }
    },
    IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS: {
        "intent": IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS,
        "category": "Receivables & Credit Ledger",
        "tool_name": "get_pending_customer_payments",
        "description": "Retrieves pending customer dues and credit receivables.",
        "example_phrases": {
            "en": ["pending customer payments", "customer dues", "who owes me money", "outstanding customer receivables"],
            "hi_devanagari": ["ग्राहकों की उधारी", "किस ग्राहक से कितना पैसा लेना है", "ग्राहक का बकाया"],
            "hi_roman": ["grahak ki udhari kitni hai", "kisse kitna paisa lena hai", "pending customer dues"],
            "gu_gujarati": ["ગ્રાહકોની ઉધારી કેટલી છે", "કોની પાસે પૈસા લેવાના છે"],
            "gu_roman": ["koni pase paisa levana chhe", "grahakni udhari ketli chhe", "pending customer payment"]
        }
    },
    IntentEnum.GET_PENDING_DEALER_PAYMENTS: {
        "intent": IntentEnum.GET_PENDING_DEALER_PAYMENTS,
        "category": "Payables & Supplier Dues",
        "tool_name": "get_pending_dealer_payments",
        "description": "Retrieves pending supplier payables and dealer dues.",
        "example_phrases": {
            "en": ["supplier dues", "pending dealer payments", "who do I owe money to", "outstanding payables"],
            "hi_devanagari": ["सप्लायर की उधारी", "दुकानदार को कितना देना है"],
            "hi_roman": ["supplier ko kitna dena hai", "dealer dues kitne hain", "pending payables"],
            "gu_gujarati": ["સપ્લાયરને કેટલા આપવાના છે", "વેપારીનું ચૂકવણું"],
            "gu_roman": ["supplier ne ketla aapvana chhe", "dealer payables ketla chhe"]
        }
    },
    IntentEnum.GET_STOCK_STATUS: {
        "intent": IntentEnum.GET_STOCK_STATUS,
        "category": "Inventory Management",
        "tool_name": "get_stock_status",
        "description": "Retrieves current inventory stock levels across all products.",
        "example_phrases": {
            "en": ["stock status", "inventory levels", "how much stock do I have", "available products"],
            "hi_devanagari": ["दुकान में कितना सामान है", "स्टॉक की स्थिति"],
            "hi_roman": ["dukan me kitna maal hai", "stock status kya hai", "inventory kitni hai"],
            "gu_gujarati": ["દુકાનમાં કેટલો માલ છે", "સ્ટોકની સ્થિતિ"],
            "gu_roman": ["dukan ma ketlo mal chhe", "stock status su chhe"]
        }
    },
    IntentEnum.GET_LOW_STOCK: {
        "intent": IntentEnum.GET_LOW_STOCK,
        "category": "Inventory Management",
        "tool_name": "get_low_stock",
        "description": "Retrieves products that are below minimum safety stock limits or out of stock.",
        "example_phrases": {
            "en": ["low stock items", "which products are running low", "out of stock alerts", "items to reorder"],
            "hi_devanagari": ["कौन सा सामान कम है", "कम स्टॉक की सूची", "कौन सा सामान खत्म होने वाला है"],
            "hi_roman": ["kaun sa maal kam hai", "low stock items kaunse hain", "kya reorder karna hai"],
            "gu_gujarati": ["કઈ વસ્તુ ઓછી છે", "ઓછા સ્ટોકની યાદી"],
            "gu_roman": ["kai vastu ochi chhe", "low stock items kaye chhe", "su reorder karvanu chhe"]
        }
    },
    IntentEnum.GET_TOP_PRODUCTS: {
        "intent": IntentEnum.GET_TOP_PRODUCTS,
        "category": "Sales Intelligence",
        "tool_name": "get_top_products",
        "description": "Retrieves top-performing products by sales revenue and quantity.",
        "example_phrases": {
            "en": ["top products", "best selling items", "most popular products"],
            "hi_devanagari": ["सबसे ज्यादा बिकने वाला सामान", "टॉप प्रोडक्ट्स"],
            "hi_roman": ["sabse jyada bikne wala maal", "top selling products"],
            "gu_gujarati": ["સૌથી વધુ વેચાતી વસ્તુઓ", "ટોપ પ્રોડક્ટ્સ"],
            "gu_roman": ["sauthi vadhu vechati vastu", "top products kaye chhe"]
        }
    },
    IntentEnum.ANALYZE_SALES_TREND: {
        "intent": IntentEnum.ANALYZE_SALES_TREND,
        "category": "Sales Intelligence",
        "tool_name": "get_sales_trend",
        "description": "Analyzes week-over-week revenue changes and sales growth trends.",
        "example_phrases": {
            "en": ["sales trend analysis", "this week report", "weekly sales trend"],
            "hi_devanagari": ["बिक्री का रुझान", "हफ़्ते की रिपोर्ट"],
            "hi_roman": ["this week ki report", "sales trend dikhao"],
            "gu_gujarati": ["વેચાણનું વિશ્લેષણ", "આ અઠવાડિયાની રિપોર્ટ"],
            "gu_roman": ["this week ni report", "report aapo"]
        }
    },
    IntentEnum.GET_DEAD_STOCK: {
        "intent": IntentEnum.GET_DEAD_STOCK,
        "category": "Inventory Management",
        "tool_name": "get_dead_stock",
        "description": "Retrieves slow moving or unsold stock with zero sales in the last 30 days.",
        "example_phrases": {
            "en": ["dead stock", "unsold stock", "which products are dead stock"],
            "hi_devanagari": ["डेड स्टॉक", "जो सामान नहीं बिक रहा"],
            "hi_roman": ["kaunsa maal nahi bik raha", "dead stock items"],
            "gu_gujarati": ["ડેડ સ્ટોક", "જે માલ નથી વેચાતો"],
            "gu_roman": ["kaunsa mal nahi bik raha", "dead stock batavo"]
        }
    },
    IntentEnum.GET_STOCK_PREDICTION: {
        "intent": IntentEnum.GET_STOCK_PREDICTION,
        "category": "Inventory Management",
        "tool_name": "get_stock_predictions",
        "description": "Predicts products at risk of stocking out based on recent velocity.",
        "example_phrases": {
            "en": ["stock predictions", "what to reorder", "items need reordering", "which items need reordering"],
            "hi_devanagari": ["रीऑर्डर पूर्वानुमान", "क्या रीऑर्डर करें"],
            "hi_roman": ["reorder prediction", "kya reorder karna hai"],
            "gu_gujarati": ["રીઓર્ડર આગાહી", "શું રીઓર્ડર કરવું"],
            "gu_roman": ["su reorder karvanu chhe", "stock prediction"]
        }
    },
    IntentEnum.ANALYZE_PROFIT_TREND: {
        "intent": IntentEnum.ANALYZE_PROFIT_TREND,
        "category": "Business Intelligence & Trends",
        "tool_name": "analyze_profit_trend",
        "description": "Analyzes week-over-week or month-over-month profit changes with root-cause evidence.",
        "example_phrases": {
            "en": ["why did profit decrease", "profit trend analysis", "why is profit going down", "explain profit change"],
            "hi_devanagari": ["मुनाफा क्यों कम हुआ", "मुनाफे का रुझान"],
            "hi_roman": ["profit kyu kam hua", "munafa kyu ghata", "why profit decreased"],
            "gu_gujarati": ["નફો કેમ ઘટ્યો", "નફાનું વિશ્લેષણ"],
            "gu_roman": ["nafo kem ghatyo", "nafo kem ocho thayo", "profit trend explain karo"]
        }
    },
    IntentEnum.GET_BUSINESS_HEALTH_SCORE: {
        "intent": IntentEnum.GET_BUSINESS_HEALTH_SCORE,
        "category": "Business Health",
        "tool_name": "calculate_business_health_score",
        "description": "Computes deterministic 100-point business health score and top key drivers.",
        "example_phrases": {
            "en": ["business health score", "how is my shop doing", "overall business grade", "health check"],
            "hi_devanagari": ["बिज़नेस हेल्थ स्कोर", "मेरी दुकान कैसी चल रही है", "व्यापार की स्थिति"],
            "hi_roman": ["business health score kitna hai", "meri dukan kaisi chal rahi hai", "business grade"],
            "gu_gujarati": ["બિઝનેસ હેલ્થ સ્કોર", "મારી દુકાન કેવી ચાલે છે"],
            "gu_roman": ["business health score ketlo chhe", "mari dukan kevi chale chhe"]
        }
    },
    IntentEnum.GENERATE_RECOMMENDATIONS: {
        "intent": IntentEnum.GENERATE_RECOMMENDATIONS,
        "category": "Recommendation Generation",
        "tool_name": "generate_business_recommendations",
        "description": "Generates prioritized, actionable business advice ranked by critical/high/medium/low severity.",
        "example_phrases": {
            "en": ["recommendations for my business", "how to increase profit", "what should I do next", "business tips"],
            "hi_devanagari": ["व्यापार बढ़ाने के उपाय", "मुझे क्या करना चाहिए", "सलाह दें"],
            "hi_roman": ["business badhane ki salah", "kya karna chahiye", "recommendations do"],
            "gu_gujarati": ["ધંધો વધારવાની સલાહ", "મારે શું કરવું જોઈએ"],
            "gu_roman": ["dhandho vadharvani salah", "su karvu joie", "business recommendations"]
        }
    },
    IntentEnum.GET_BUSINESS_ALERTS: {
        "intent": IntentEnum.GET_BUSINESS_ALERTS,
        "category": "Business Alerts",
        "tool_name": "get_business_alerts",
        "description": "Retrieves active warnings and risk alerts ranked strictly by severity.",
        "example_phrases": {
            "en": ["business alerts", "urgent warnings", "risk alerts", "critical notices"],
            "hi_devanagari": ["ज़रूरी चेतावनियाँ", "बिज़नेस अलर्ट्स"],
            "hi_roman": ["zaroori alerts kya hain", "business warnings"],
            "gu_gujarati": ["જરૂરી એલર્ટ્સ", "ચેતવણીઓ"],
            "gu_roman": ["jaruri alerts su chhe", "business warnings"]
        }
    }
}


def get_all_tool_names():
    """Returns set of all whitelisted tool names."""
    return {meta["tool_name"] for meta in MASTER_INTENT_REGISTRY.values()}
