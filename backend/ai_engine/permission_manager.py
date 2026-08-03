import logging
from users.models import UserBusinessMembership

logger = logging.getLogger(__name__)

# Role Constants
ROLE_OWNER = 'owner'
ROLE_MANAGER = 'manager'
ROLE_ACCOUNTANT = 'accountant'
ROLE_STAFF = 'staff'

# Tool Permission Matrix
TOOL_PERMISSION_MATRIX = {
    "get_today_profit": {ROLE_OWNER, ROLE_MANAGER, ROLE_ACCOUNTANT},
    "get_today_sales": {ROLE_OWNER, ROLE_MANAGER, ROLE_ACCOUNTANT, ROLE_STAFF},
    "get_today_expenses": {ROLE_OWNER, ROLE_MANAGER, ROLE_ACCOUNTANT},
    "get_pending_customer_payments": {ROLE_OWNER, ROLE_MANAGER, ROLE_ACCOUNTANT},
    "calculate_business_health_score": {ROLE_OWNER, ROLE_MANAGER, ROLE_ACCOUNTANT},
    "generate_business_recommendations": {ROLE_OWNER, ROLE_MANAGER},
    "get_business_alerts": {ROLE_OWNER, ROLE_MANAGER, ROLE_ACCOUNTANT, ROLE_STAFF},
}


class AIPermissionManager:
    """
    Role-Based Access Control (RBAC) Enforcement for AI Tool Execution.
    Supports Owner, Manager, Accountant, and Staff roles.
    """

    @classmethod
    def get_user_role(cls, user, business) -> str:
        """Resolves user's role for specified business profile."""
        if hasattr(business, 'user') and business.user == user:
            return ROLE_OWNER

        membership = UserBusinessMembership.objects.filter(user=user, business=business).first()
        if membership:
            role = str(getattr(membership, 'role', ROLE_STAFF)).lower()
            if role in {ROLE_OWNER, ROLE_MANAGER, ROLE_ACCOUNTANT, ROLE_STAFF}:
                return role
            return ROLE_STAFF

        return ROLE_STAFF

    @classmethod
    def can_execute_tool(cls, user, business, tool_name: str) -> bool:
        """
        Verifies if user role permits executing the specified AI tool.
        """
        role = cls.get_user_role(user, business)
        allowed_roles = TOOL_PERMISSION_MATRIX.get(tool_name, {ROLE_OWNER, ROLE_MANAGER})

        if role in allowed_roles:
            return True

        logger.warning(
            f"[RBAC Denied] User {getattr(user, 'id', 'anon')} with role '{role}' "
            f"attempted to execute restricted tool '{tool_name}' on business {getattr(business, 'id', 'unknown')}."
        )
        return False
