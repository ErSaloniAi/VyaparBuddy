import logging
from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status
from transactions.exceptions import VyaparBuddyException

logger = logging.getLogger("vyaparbuddy.api")

def custom_exception_handler(exc, context):
    # Call DRF's default exception handler first
    response = exception_handler(exc, context)

    request = context.get('request') if context else None
    user = None
    business_id = None
    request_id = None

    if request:
        user = getattr(request, 'user', None)
        if request.auth:
            business_id = request.auth.get('business_id')
        request_id = request.headers.get('X-Request-ID') or request.META.get('HTTP_X_REQUEST_ID')

    # Log the exception server-side with rich context
    log_msg = f"User: {user} | Business: {business_id} | Request ID: {request_id} | Exception: {str(exc)}"
    if response is not None and response.status_code < 500:
        logger.warning(log_msg)
    else:
        logger.error(log_msg, exc_info=exc)

    if isinstance(exc, VyaparBuddyException):
        return Response({
            "success": False,
            "code": exc.code,
            "message": exc.message
        }, status=exc.status_code)

    if response is not None:
        # Standard DRF exception mapping
        detail_msg = response.data
        if isinstance(detail_msg, dict):
            if 'detail' in detail_msg:
                detail_msg = detail_msg['detail']
            else:
                first_key = list(detail_msg.keys())[0]
                first_val = detail_msg[first_key]
                if isinstance(first_val, list) and len(first_val) > 0:
                    detail_msg = str(first_val[0])
                else:
                    detail_msg = str(first_val)
        return Response({
            "success": False,
            "code": getattr(exc, 'default_code', 'error').upper(),
            "message": detail_msg
        }, status=response.status_code)

    # Catch-all generic internal errors
    return Response({
        "success": False,
        "code": "INTERNAL_SERVER_ERROR",
        "message": "A system error occurred. Transaction rolled back."
    }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
