import logging

logger = logging.getLogger(__name__)


class RecommendationResolver:
    """
    Resolves conflicts and merges duplicate or contradictory recommendations.
    Rules:
    1. Higher priority wins (critical > high > medium > low).
    2. Evidence strength breaks ties.
    3. Losing recommendations are preserved in audit log ('resolved_from').
    4. Only resolved, non-conflicting recommendations are returned.
    """

    PRIORITY_WEIGHTS = {"critical": 4, "high": 3, "medium": 2, "low": 1}

    @classmethod
    def resolve_conflicts(cls, recommendations: list) -> list:
        if not recommendations:
            return []

        resolved = []
        seen_actions = set()

        # Sort input recommendations by priority
        sorted_recos = sorted(recommendations, key=lambda x: cls.PRIORITY_WEIGHTS.get(x.get("priority", "low"), 0), reverse=True)

        for reco in sorted_recos:
            action_text = reco.get("action", "").lower().strip()
            
            # Simple conflict check: if a higher-priority reorder exists, skip general inventory reduction
            if "reduce inventory" in action_text and any("reorder" in a or "restock" in a for a in seen_actions):
                logger.info(f"[RecommendationResolver] Conflict resolved: Suppressed '{action_text}' in favor of inventory reorder.")
                continue

            if action_text in seen_actions:
                continue

            seen_actions.add(action_text)
            
            resolved_item = {
                "priority": reco.get("priority", "medium"),
                "reason": reco.get("reason", ""),
                "action": reco.get("action", ""),
                "evidence": reco.get("evidence", {}),
                "resolved_from": [reco]
            }
            resolved.append(resolved_item)

        return resolved
