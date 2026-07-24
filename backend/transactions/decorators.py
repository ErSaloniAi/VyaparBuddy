from functools import wraps
from django.db import OperationalError

def retry_on_deadlock(max_attempts=3):
    """
    Decorator to retry operations that raise a database deadlock (OperationalError).
    """
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(max_attempts):
                try:
                    return func(*args, **kwargs)
                except OperationalError as e:
                    if 'deadlock detected' in str(e).lower() and attempt < max_attempts - 1:
                        continue
                    raise
        return wrapper
    return decorator
