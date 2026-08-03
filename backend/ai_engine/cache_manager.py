import hashlib
import json
import logging
from django.core.cache import cache

logger = logging.getLogger(__name__)

# List of derived/analytical tool names that are safe to cache
CACHEABLE_ANALYTICAL_TOOLS = {
    "calculate_business_health_score",
    "analyze_profit_trend",
    "analyze_sales_trend",
    "analyze_expense_trend",
    "analyze_inventory_risk",
    "analyze_cashflow_health",
    "generate_business_recommendations",
    "get_business_alerts"
}


class AICacheManager:
    """
    Manages Redis caching for analytical & derived BI outputs.
    STRICT MULTI-TENANT ISOLATION: Every cache key incorporates `business_id` and `user_id`.
    AUTOMATIC INVALIDATION: Uses atomic version counters per tenant (`ai_cache_version:{business_id}`).
    Incrementing the version instantly invalidates stale cache entries across all nodes.
    NEVER caches real-time fact queries (today's sales, profit, stock quantities, etc.).
    """

    @staticmethod
    def _get_business_cache_version(business_id: str) -> int:
        version_key = f"ai_cache_version:{business_id}"
        try:
            ver = cache.get(version_key)
            if ver is None:
                cache.set(version_key, 1, timeout=86400 * 30)
                return 1
            return int(ver)
        except Exception:
            return 1

    @classmethod
    def _make_cache_key(cls, user_id: str, business_id: str, tool_name: str, kwargs: dict = None) -> str:
        ver = cls._get_business_cache_version(business_id)
        kw_str = json.dumps(kwargs or {}, sort_keys=True)
        kw_hash = hashlib.md5(kw_str.encode('utf-8')).hexdigest()[:8]
        return f"ai_cache:v{ver}:{user_id}:{business_id}:{tool_name}:{kw_hash}"

    @classmethod
    def get_cached_tool_result(cls, user_id: str, business_id: str, tool_name: str, kwargs: dict = None):
        """Fetches cached tool result if tool is cacheable and key exists."""
        if tool_name not in CACHEABLE_ANALYTICAL_TOOLS:
            return None  # Real-time fact tools are NEVER cached

        key = cls._make_cache_key(user_id, business_id, tool_name, kwargs)
        try:
            cached_val = cache.get(key)
            if cached_val:
                logger.info(f"[AICacheManager] Cache HIT for key '{key}'")
                return cached_val
        except Exception as e:
            logger.warning(f"[AICacheManager] Cache get exception: {e}")
        return None

    @classmethod
    def set_cached_tool_result(cls, user_id: str, business_id: str, tool_name: str, result: dict, ttl_seconds: int = 600, kwargs: dict = None):
        """Stores analytical tool result in cache for specified TTL (default 10 min)."""
        if tool_name not in CACHEABLE_ANALYTICAL_TOOLS:
            return  # Do not cache real-time facts

        key = cls._make_cache_key(user_id, business_id, tool_name, kwargs)
        try:
            cache.set(key, result, timeout=ttl_seconds)
            logger.info(f"[AICacheManager] Cache SET for key '{key}' TTL={ttl_seconds}s")
        except Exception as e:
            logger.warning(f"[AICacheManager] Cache set exception: {e}")

    @classmethod
    def invalidate_business_cache(cls, business_id: str):
        """Atomically invalidates all cached tool items for a tenant on data updates."""
        version_key = f"ai_cache_version:{business_id}"
        try:
            try:
                cache.incr(version_key)
            except Exception:
                cache.set(version_key, 2, timeout=86400 * 30)
            logger.info(f"[AICacheManager] Cache version incremented for business_id={business_id}")
        except Exception as e:
            logger.warning(f"[AICacheManager] Cache invalidation exception: {e}")
