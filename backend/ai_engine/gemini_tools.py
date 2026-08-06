
from google.genai import types
TOOL_TO_SERVICE_METHOD = {
    "get_today_profit": "get_today_profit",
    "get_total_profit": "get_total_profit",
    "get_today_sales": "get_today_sales",
    "get_total_sales": "get_total_sales",
    "get_today_expenses": "get_today_expenses",
    "get_total_expenses": "get_total_expenses",
    "get_revenue": "get_revenue",
    "get_cash_balance": "get_cash_balance",
    "get_pending_customer_payments": "get_pending_customer_payments",
    "get_pending_dealer_payments": "get_pending_dealer_payments",
    "get_stock_status": "get_stock_status",
    "get_low_stock": "get_low_stock",
    "get_top_products": "get_top_products",
    "get_customer_details": "get_customer_details",
    "get_supplier_details": "get_supplier_details",
    "get_business_summary": "get_business_summary",
    "get_cashflow": "get_cashflow",
    "get_sales_trend": "get_sales_trend",
    "get_dead_stock": "get_dead_stock",
    "get_stock_predictions": "get_stock_predictions",
    "get_business_score": "get_business_score",
    "get_returns": "get_returns",
}


def _decl(name, description, params=None):
    """Small helper so every declaration below stays one line and readable."""
    return types.FunctionDeclaration(
        name=name,
        description=description,
        parameters=types.Schema(
            type="OBJECT",
            properties=params or {},
        ),
    )


GEMINI_TOOLS = [types.Tool(function_declarations=[

    _decl("get_today_profit",
          "Get today's net profit for the business: today's sales minus "
          "today's purchases and expenses. Use for questions like 'how much "
          "profit today', 'aaj kitna nafo hua'."),

    _decl("get_total_profit",
          "Get all-time total net profit since the business started using "
          "the app. Use for 'total profit so far', 'ab tak ka munafa'."),

    _decl("get_today_sales",
          "Get today's total sales amount and number of orders. Use for "
          "'today's sales', 'aaj ki bikri kitni hui'."),

    _decl("get_total_sales",
          "Get all-time total sales amount and order count."),

    _decl("get_today_expenses",
          "Get today's total expenses and number of expense entries."),

    _decl("get_total_expenses",
          "Get all-time total expenses."),

    _decl("get_revenue",
          "Get all-time total revenue (finalized sales only, no cost "
          "deducted)."),

    _decl("get_cash_balance",
          "Get today's net cash position: money in minus money out today, "
          "including customer payment collections and supplier payments. "
          "Use for 'how much cash do I have', 'aaj kitna cash bacha'."),

    _decl("get_pending_customer_payments",
          "Get total money customers owe the business (receivables), how "
          "many customers have pending dues, and the top 5 customers with "
          "highest pending amount. Use for 'who hasn't paid me', 'kis se "
          "paisa lena hai', 'udhaar'."),

    _decl("get_pending_dealer_payments",
          "Get total money the business owes to suppliers (payables), how "
          "many suppliers are due, and the top 5 suppliers by amount owed. "
          "Use for 'which supplier should I pay first', 'kise paisa dena "
          "hai'."),

    _decl("get_stock_status",
          "Get a high-level count of total products, how many are low on "
          "stock, and how many have healthy stock levels."),

    _decl("get_low_stock",
          "Get the actual list (up to 10) of products that are at or below "
          "their minimum stock threshold, with current quantity and unit. "
          "Use for 'what needs reordering', 'kaunsa mal khatam ho raha hai'."),

    _decl("get_top_products",
          "Get the best-selling products by quantity sold. Use for 'which "
          "products sell the most', 'sabse zyada bikne wala product'."),

    _decl("get_customer_details",
          "Alias of pending customer payments — get receivables and top "
          "due customers."),

    _decl("get_supplier_details",
          "Alias of pending dealer payments — get payables and top due "
          "suppliers."),

    _decl("get_business_summary",
          "Get a one-shot overview of the business: today's sales, "
          "expenses, profit, overall business health score, receivables, "
          "and low-stock count. Use when the question is broad, like 'how "
          "is my business doing', 'business kaisa chal raha hai'."),

    _decl("get_cashflow",
          "Get a short-term cash flow forecast: current liquidity, average "
          "daily inflow/outflow, and a 7-day projected balance with a risk "
          "level. Use for 'will I run out of cash', 'aage cash flow kaisa "
          "rahega'."),

    _decl("get_sales_trend",
          "Compare this week's revenue against last week's, including "
          "growth percentage and average bill value. Use for 'is business "
          "growing', 'is week vs last week'."),

    _decl("get_dead_stock",
          "Get products that have not sold in a long time (dead/slow-moving "
          "stock). Use for 'which products are dead stock', 'kaunsa maal "
          "nahi bik raha'."),

    _decl("get_stock_predictions",
          "Get predictions of which products are likely to run out soon "
          "based on recent sales velocity. Use for 'what should I reorder "
          "soon', 'kab tak stock chalega'."),

    _decl("get_business_score",
          "Get the overall business health score (0-100) with a band label "
          "(e.g. Healthy/At Risk) and a breakdown of what contributed to "
          "the score. Use for 'how healthy is my business', 'business "
          "health score kya hai'."),

    _decl("get_returns",
          "Get the count of cancelled/returned invoices. Use for 'how many "
          "returns this month', 'kitne order cancel hue'."),

])]
