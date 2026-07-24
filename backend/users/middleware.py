from django.db import connection
from rest_framework_simplejwt.authentication import JWTAuthentication

class TenantRLSMiddleware:
    """
    Middleware that sets the current tenant business_id inside the PostgreSQL session
    context parameter 'app.current_business_id' for each request, and resets it on completion.
    This session variable is consumed by Row Level Security (RLS) policies.
    """
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        business_id = 0
        
        # Parse active business_id from Authorization header JWT claim
        auth_header = request.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            try:
                raw_token = auth_header.split(' ')[1]
                authenticator = JWTAuthentication()
                validated_token = authenticator.get_validated_token(raw_token)
                business_id = validated_token.get('business_id', 0)
            except Exception:
                pass

        # Apply tenant ID to PostgreSQL session context
        try:
            with connection.cursor() as cursor:
                # Cast to integer for RLS comparisons
                cursor.execute("SET app.current_business_id = %s;", [str(business_id)])
        except Exception:
            pass

        response = self.get_response(request)

        # Clear session parameter to prevent leakage on persistent/pooled connections
        try:
            with connection.cursor() as cursor:
                cursor.execute("RESET app.current_business_id;")
        except Exception:
            pass

        return response
