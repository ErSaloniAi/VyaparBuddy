from rest_framework import permissions
from django.db import models
from .models import UserBusinessMembership, BusinessProfile

class IsBusinessMember(permissions.BasePermission):
    """
    Verifies that the authenticated user has a membership record or ownership
    role matching the active business_id embedded in the JWT claims.
    """
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        if request.user.is_staff or request.user.is_superuser:
            return True

        # Extract active business_id claim from JWT token payload
        business_id = request.auth.get('business_id') if request.auth else None
        if not business_id:
            return False

        # Verify active business association
        has_membership = UserBusinessMembership.objects.filter(
            user=request.user,
            business_id=business_id
        ).exists()
        
        is_owner = BusinessProfile.objects.filter(
            id=business_id,
            user=request.user
        ).exists()

        return has_membership or is_owner

# Keep HasBusinessPermission as an alias for backward compatibility
HasBusinessPermission = IsBusinessMember
