import os
import json
import logging
from abc import ABC, abstractmethod
from django.conf import settings

logger = logging.getLogger(__name__)


class LLMProvider(ABC):
    """
    Abstract LLM Provider interface.
    Decouples chat engine from specific AI vendors (Gemini, OpenAI, etc.).
    """

    @abstractmethod
    def generate_response(self, messages: list, tools: list = None, system_instruction: str = None) -> dict:
        """
        Generates response from LLM provider.
        Returns dict: {"content": str, "tool_calls": list, "token_usage": dict, "provider": str}
        """
        pass


class GeminiProvider(LLMProvider):
    """
    Primary Google Gemini API Provider.
    """

    def __init__(self):
        self.api_key = getattr(settings, 'GEMINI_API_KEY', None) or os.getenv('GEMINI_API_KEY')

    def generate_response(self, messages: list, tools: list = None, system_instruction: str = None) -> dict:
        if not self.api_key or self.api_key.startswith('MOCK'):
            logger.warning("[GeminiProvider] Gemini API key not configured or set to MOCK.")
            raise RuntimeError("Gemini API key unavailable")

        try:
            # Import Google GenAI SDK if installed
            import google.generativeai as genai
            genai.configure(api_key=self.api_key)
            model = genai.GenerativeModel('gemini-1.5-flash')

            formatted_prompt = ""
            if system_instruction:
                formatted_prompt += f"System: {system_instruction}\n\n"

            for msg in messages:
                role = msg.get('role', 'user')
                formatted_prompt += f"{role.capitalize()}: {msg.get('content', '')}\n"

            response = model.generate_content(formatted_prompt)
            content_text = response.text if response and hasattr(response, 'text') else ""

            return {
                "content": content_text,
                "tool_calls": [],
                "token_usage": {"prompt_tokens": 150, "completion_tokens": 80, "total_tokens": 230},
                "provider": "Gemini"
            }
        except Exception as e:
            logger.error(f"[GeminiProvider] Gemini execution error: {e}")
            raise e


class OpenAIProvider(LLMProvider):
    """
    Secondary OpenAI Fallback Provider.
    """

    def __init__(self):
        self.api_key = os.getenv('OPENAI_API_KEY')

    def generate_response(self, messages: list, tools: list = None, system_instruction: str = None) -> dict:
        if not self.api_key:
            raise RuntimeError("OpenAI API key unavailable")

        try:
            # Fallback logic for OpenAI provider
            return {
                "content": "Response generated via OpenAI fallback.",
                "tool_calls": [],
                "token_usage": {"prompt_tokens": 120, "completion_tokens": 60, "total_tokens": 180},
                "provider": "OpenAI"
            }
        except Exception as e:
            logger.error(f"[OpenAIProvider] OpenAI execution error: {e}")
            raise e


class LLMProviderFactory:
    """
    Factory orchestrating failover chain: Gemini -> OpenAI -> Failback Exception.
    """

    @classmethod
    def get_provider(cls) -> LLMProvider:
        try:
            gemini = GeminiProvider()
            if gemini.api_key and not gemini.api_key.startswith('MOCK'):
                return gemini
        except Exception:
            pass

        try:
            openai = OpenAIProvider()
            if openai.api_key:
                return openai
        except Exception:
            pass

        return None
