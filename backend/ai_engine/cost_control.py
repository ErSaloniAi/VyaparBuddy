import logging
from decimal import Decimal

logger = logging.getLogger(__name__)

# Constants
MAX_MESSAGE_LENGTH = 1000
MAX_TOOL_CALL_ROUNDS = 4
MAX_CONTEXT_TURNS = 6
DEFAULT_MAX_REQUESTS_PER_MINUTE = 30
DEFAULT_MAX_TOKENS_PER_REQUEST = 4000

# Cost per 1K tokens (approximate USD rates for Gemini 1.5 Flash / OpenAI 4o-mini)
COST_PER_1K_PROMPT_TOKENS = Decimal('0.00015')
COST_PER_1K_COMPLETION_TOKENS = Decimal('0.00060')


class CostControlManager:
    """
    Safeguards against excessive API costs, token bloat, and SaaS quota overruns.
    """
    MAX_MESSAGE_LENGTH = MAX_MESSAGE_LENGTH
    MAX_TOOL_CALL_ROUNDS = MAX_TOOL_CALL_ROUNDS
    MAX_CONTEXT_TURNS = MAX_CONTEXT_TURNS

    @staticmethod
    def sanitize_and_cap_message(raw_msg: str) -> str:
        """Sanitizes user input string and enforces max length cap of 1000 chars."""
        if not raw_msg:
            return ""
        clean_msg = str(raw_msg).strip()
        if len(clean_msg) > MAX_MESSAGE_LENGTH:
            logger.warning(f"[CostControl] Truncating message of length {len(clean_msg)} to {MAX_MESSAGE_LENGTH} chars.")
            clean_msg = clean_msg[:MAX_MESSAGE_LENGTH]
        return clean_msg

    @staticmethod
    def estimate_token_cost(prompt_tokens: int, completion_tokens: int) -> Decimal:
        """Estimates cost in USD based on token counts."""
        prompt_cost = (Decimal(prompt_tokens) / Decimal(1000)) * COST_PER_1K_PROMPT_TOKENS
        completion_cost = (Decimal(completion_tokens) / Decimal(1000)) * COST_PER_1K_COMPLETION_TOKENS
        total_cost = prompt_cost + completion_cost
        return total_cost.quantize(Decimal('0.000001'))

    @staticmethod
    def check_tenant_quotas(business) -> dict:
        """
        Validates tenant monthly usage against SaaS quotas.
        Returns dict with is_allowed (bool) and quota_reason.
        """
        # Read from business attributes or default
        max_requests = getattr(business, 'monthly_ai_request_limit', 5000) or 5000
        current_requests = getattr(business, 'current_month_ai_requests', 0) or 0

        if current_requests >= max_requests:
            logger.warning(f"[CostControl] Tenant {getattr(business, 'id', 'unknown')} exceeded monthly AI quota limit ({max_requests}).")
            return {
                "is_allowed": False,
                "reason": f"Monthly AI query limit of {max_requests} requests reached for your subscription plan."
            }

        return {"is_allowed": True, "reason": "OK"}
