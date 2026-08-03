import time
import logging

logger = logging.getLogger(__name__)


class CircuitBreaker:
    """
    Circuit Breaker Pattern for AI Provider Resilience.
    States:
    - CLOSED: Normal operation. Requests pass through.
    - OPEN: Provider disabled after consecutive failures. Requests fail fast / fallback.
    - HALF_OPEN: Cooldown expired. Single trial request allowed to verify recovery.
    """

    def __init__(self, provider_name: str, max_failures: int = 3, cooldown_seconds: int = 60):
        self.provider_name = provider_name
        self.max_failures = max_failures
        self.cooldown_seconds = cooldown_seconds
        
        self.failure_count = 0
        self.state = "CLOSED"
        self.last_failure_time = 0.0

    def allow_request(self) -> bool:
        now = time.time()

        if self.state == "OPEN":
            if now - self.last_failure_time >= self.cooldown_seconds:
                logger.info(f"[CircuitBreaker:{self.provider_name}] Cooldown expired. Transitioning to HALF_OPEN.")
                self.state = "HALF_OPEN"
                return True
            logger.warning(f"[CircuitBreaker:{self.provider_name}] Request rejected fast. Circuit is OPEN.")
            return False

        return True

    def record_success(self):
        if self.state != "CLOSED":
            logger.info(f"[CircuitBreaker:{self.provider_name}] Success recorded. Resetting circuit to CLOSED.")
        self.failure_count = 0
        self.state = "CLOSED"

    def record_failure(self):
        self.failure_count += 1
        self.last_failure_time = time.time()
        
        if self.failure_count >= self.max_failures:
            logger.error(f"[CircuitBreaker:{self.provider_name}] Threshold reached ({self.failure_count}/{self.max_failures}). Opening circuit.")
            self.state = "OPEN"


# Global Circuit Breakers per provider
gemini_circuit_breaker = CircuitBreaker("Gemini", max_failures=3, cooldown_seconds=60)
openai_circuit_breaker = CircuitBreaker("OpenAI", max_failures=3, cooldown_seconds=60)
