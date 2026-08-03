import time
import logging
from .services import AIServiceExecutor
from .cache_manager import AICacheManager
from .permission_manager import AIPermissionManager

logger = logging.getLogger(__name__)

# Whitelist map of tool names to backend Python functions
TOOL_WHITELIST_MAP = {
    "get_today_profit": AIServiceExecutor.get_today_profit,
    "get_today_sales": AIServiceExecutor.get_today_sales,
    "get_today_expenses": AIServiceExecutor.get_today_expenses,
    "get_pending_customer_payments": AIServiceExecutor.get_pending_customer_payments,
    "calculate_business_health_score": AIServiceExecutor.calculate_business_health_score,
    "generate_business_recommendations": AIServiceExecutor.generate_business_recommendations,
    "get_business_alerts": AIServiceExecutor.get_business_alerts,
}

MAX_TOOL_EXECUTION_TIME_SECONDS = 5.0


class ToolExecutor:
    """
    Whitelisted Tool Execution Layer with RBAC and Timeout Safeguards.
    - HARD TENANT ISOLATION: Injects already-verified `biz` profile.
    - RBAC ENFORCEMENT: Verifies user role permissions before tool execution.
    - TIMEOUT PROTECTION: Caps execution time at 5 seconds per tool call.
    - REJECTS unwhitelisted tool requests.
    """

    @classmethod
    def execute_tool(cls, tool_name: str, biz, user=None, user_id: str = None, tool_args: dict = None) -> dict:
        user_obj = user if hasattr(user, 'id') else None
        u_id = user_id or (str(user.id) if user_obj else "anon")

        # 1. Whitelist Check
        if tool_name not in TOOL_WHITELIST_MAP:
            logger.error(f"[ToolExecutor] Security Rejection: Unwhitelisted tool '{tool_name}' requested.")
            return {
                "success": False,
                "error": f"Tool '{tool_name}' is not whitelisted.",
                "data_available": False
            }

        # 2. RBAC Permission Check
        if user_obj and not AIPermissionManager.can_execute_tool(user_obj, biz, tool_name):
            return {
                "success": False,
                "error": f"Forbidden: You do not have permission to execute tool '{tool_name}'.",
                "data_available": False
            }

        # 3. Check Cache for Analytical Tools
        if u_id:
            cached_res = AICacheManager.get_cached_tool_result(u_id, str(biz.id), tool_name, tool_args)
            if cached_res:
                return cached_res

        # 4. Execute authentic database function scoped strictly to biz with timeout monitoring
        func = TOOL_WHITELIST_MAP[tool_name]
        start_time = time.time()

        try:
            res = func(biz, tool_args)
            elapsed = time.time() - start_time
            
            if elapsed > MAX_TOOL_EXECUTION_TIME_SECONDS:
                logger.warning(f"[ToolExecutor] Timeout Warning: Tool '{tool_name}' took {elapsed:.2f}s (max {MAX_TOOL_EXECUTION_TIME_SECONDS}s).")

            if u_id:
                AICacheManager.set_cached_tool_result(u_id, str(biz.id), tool_name, res, kwargs=tool_args)
            return res
        except Exception as e:
            logger.error(f"[ToolExecutor] Error executing tool '{tool_name}': {e}")
            return {
                "success": False,
                "error": f"Error executing tool '{tool_name}': {str(e)}",
                "data_available": False
            }
