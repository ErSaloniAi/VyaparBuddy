from enum import Enum

class IntentEnum(str, Enum):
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
    GET_BUSINESS_SUMMARY = "GET_BUSINESS_SUMMARY"
    GET_CASHFLOW = "GET_CASHFLOW"
    GET_SALES_TREND = "GET_SALES_TREND"
    GET_DEAD_STOCK = "GET_DEAD_STOCK"
    GET_STOCK_PREDICTION = "GET_STOCK_PREDICTION"
    GET_BUSINESS_SCORE = "GET_BUSINESS_SCORE"
    GET_RETURNS = "GET_RETURNS"
    NEEDS_CLARIFICATION = "NEEDS_CLARIFICATION"
    UNKNOWN = "UNKNOWN"

# 1:1 mapping from Intent to backend service function in services.py
INTENT_FUNCTION_MAP = {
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
    IntentEnum.GET_STOCK_STATUS: "get_stock_status",
    IntentEnum.GET_LOW_STOCK: "get_low_stock",
    IntentEnum.GET_TOP_PRODUCTS: "get_top_products",
    IntentEnum.GET_CUSTOMER_DETAILS: "get_customer_details",
    IntentEnum.GET_SUPPLIER_DETAILS: "get_supplier_details",
    IntentEnum.GET_BUSINESS_SUMMARY: "get_business_summary",
    IntentEnum.GET_CASHFLOW: "get_cashflow",
    IntentEnum.GET_SALES_TREND: "get_sales_trend",
    IntentEnum.GET_DEAD_STOCK: "get_dead_stock",
    IntentEnum.GET_STOCK_PREDICTION: "get_stock_predictions",
    IntentEnum.GET_BUSINESS_SCORE: "get_business_score",
    IntentEnum.GET_RETURNS: "get_returns",
}
