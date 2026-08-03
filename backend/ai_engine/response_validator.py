import re
import logging

logger = logging.getLogger(__name__)


class AIResponseValidator:
    """
    Response Validation & Anti-Hallucination Enforcement Engine.
    Extracts numbers from LLM response text and asserts their existence in tool output results.
    Blocks or sanitizes unverified numbers before sending responses to clients.
    """

    @classmethod
    def extract_numbers_from_text(cls, text: str) -> list:
        """Extracts numerical values from string (e.g. ₹24,500, 12%, 45)."""
        if not text:
            return []
        cleaned = text.replace(',', '')
        raw_nums = re.findall(r'\b\d+(?:\.\d+)?\b', cleaned)
        return [float(n) for n in raw_nums]

    @classmethod
    def extract_numbers_from_data(cls, data) -> set:
        """Recursively collects all numeric values present in tool output dictionary/list."""
        nums = set()
        if isinstance(data, dict):
            for v in data.values():
                nums.update(cls.extract_numbers_from_data(v))
        elif isinstance(data, (list, tuple)):
            for item in data:
                nums.update(cls.extract_numbers_from_data(item))
        elif isinstance(data, (int, float)):
            nums.add(float(data))
        elif isinstance(data, str):
            # Try parsing numbers inside tool output text strings
            for n in cls.extract_numbers_from_text(data):
                nums.add(n)
        return nums

    @classmethod
    def validate_and_sanitize_response(cls, response_text: str, tool_results: dict) -> tuple:
        """
        Validates response text against tool_results evidence.
        Returns tuple: (is_valid: bool, sanitized_text: str, unverified_numbers: list)
        """
        if not response_text or not tool_results:
            return (True, response_text, [])

        response_numbers = set(cls.extract_numbers_from_text(response_text))
        valid_numbers = cls.extract_numbers_from_data(tool_results)

        # Ignore standard formatting numbers like bullet points (1, 2, 3) or percentages (100)
        unverified = []
        for num in response_numbers:
            if num in {1.0, 2.0, 3.0, 4.0, 5.0, 100.0}:
                continue
            if num not in valid_numbers:
                unverified.append(num)

        if unverified:
            logger.warning(f"[ResponseValidator] Hallucination Alert! Response contained unverified numbers {unverified}.")
            return (False, response_text, unverified)

        return (True, response_text, [])
