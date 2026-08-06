import os
import json
import logging
import time
import uuid

from django.conf import settings

from .gemini_tools import GEMINI_TOOLS, TOOL_TO_SERVICE_METHOD
from .services import AIServiceExecutor
from .semantic_matcher import SemanticMatcher

logger = logging.getLogger(__name__)

# List of models to attempt in order of priority/availability
GEMINI_MODELS = [
    os.getenv("GEMINI_MODEL", "gemini-2.0-flash"),
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
]
# Remove duplicates while preserving order
GEMINI_MODELS = list(dict.fromkeys(m for m in GEMINI_MODELS if m))

MAX_TOOL_CALL_ROUNDS = 5  # safety cap: never let Gemini loop forever on tool calls

LANGUAGE_INSTRUCTIONS = {
    ("hi", "Devanagari"): "Hindi written strictly in Devanagari script (हिंदी भाषा में स्पष्ट उत्तर दें).",
    ("hi", "Latin"): "Hinglish (Roman script Hindi - e.g., 'Aapke paas aaj Total Sales ₹X hui hai aur Net Profit ₹Y hai'). Do NOT reply in English.",
    ("gu", "Gujarati"): "Gujarati written strictly in Gujarati script (ગુજરાતી ભાષામાં સ્પષ્ટ જવાબ આપો).",
    ("gu", "Latin"): "Gujlish (Roman script Gujarati - e.g., 'Tamara aajnus total vechan ₹X chhe ane nafo ₹Y chhe'). Do NOT reply in English or Hindi.",
    ("en", "Latin"): "English",
}

SYSTEM_INSTRUCTION_TEMPLATE = """You are VyaparBuddy AI, a dedicated multilingual business partner for the owner of "{business_name}".
Your primary job is to understand the user's business intent first and provide exact, accurate data.

Strict Rules:
1. INTENT FIRST: Business intent is primary; language is secondary. Detect what data is requested (sales, profit, expenses, stock, reorder, customer dues, suppliers, reports, health score), call the appropriate tool, and fetch actual business data.
2. MANDATORY TOOL CALLS: Always use tools for business data. Never invent or guess values.
3. LANGUAGE & SCRIPT RETENTION (CRITICAL): Reply in the EXACT same language and script style as the user:
   - Gujarati / Gujlish query -> Reply in Gujarati / Gujlish (e.g. 'આજનો ચોખ્ખો નફો ₹5,400 છે').
   - Hindi / Hinglish query -> Reply in Hindi / Hinglish (e.g. 'आज का मुनाफा ₹5,400 है').
   - English query -> Reply in English (e.g. 'Today\'s profit is ₹5,400').
   - Mixed language query -> Reply naturally matching the user\'s mixed style.
   - NEVER default to English when the user asks in Gujarati, Gujlish, Hindi, or Hinglish.
4. NO STUPID CLARIFICATION QUESTIONS: If intent is clear, answer directly. Do NOT ask unnecessary clarification questions.
5. NO CHATBOT FLUFF: Be short, direct, and professional. Quote amounts with currency symbol {currency}. No generic greetings or explanations.
"""


class ToolExecutionError(Exception):
    pass


def _execute_tool(tool_name, biz, args):
    """
    Tenant-scoped, whitelisted tool execution with logging.
    Only names present in TOOL_TO_SERVICE_METHOD can ever run.
    """
    method_name = TOOL_TO_SERVICE_METHOD.get(tool_name)
    if not method_name or not hasattr(AIServiceExecutor, method_name):
        raise ToolExecutionError(f"Unknown or disallowed tool: {tool_name}")

    func = getattr(AIServiceExecutor, method_name)
    try:
        res = func(biz, args or {})
        logger.info(f"[GeminiChatEngine:ToolExec] Tool '{tool_name}' executed for biz={biz.id} | DataAvailable={res.get('data_available')}")
        return res
    except Exception as exc:
        logger.exception(f"[GeminiChatEngine:ToolExec] Tool '{tool_name}' failed for biz={biz.id}")
        raise ToolExecutionError(str(exc))


def _get_client():
    gemini_api_key = os.getenv('GEMINI_API_KEY') or getattr(settings, 'GEMINI_API_KEY', None)
    if not gemini_api_key:
        return None
    from google import genai
    return genai.Client(api_key=gemini_api_key)


class GeminiChatEngine:
    """
    Primary Gemini Chat Engine with function calling & 3-language multi-lingual capabilities.
    """

    @classmethod
    def answer(cls, user_msg, biz, lang_hint=None, history=None):
        from google.genai import types

        req_id = f"gce_{uuid.uuid4().hex[:8]}"
        start = time.time()

        client = _get_client()
        if client is None:
            logger.warning(f"[GeminiChatEngine] {req_id}: no Gemini API key configured, cannot run")
            return {"success": False, "reply": None, "tools_used": [], "error": "NO_API_KEY"}

        # 1. Resolve Language & Script from Query
        detected_lang, detected_script = SemanticMatcher.detect_language_and_script(user_msg)
        target_lang = detected_lang if detected_lang in ('gu', 'hi') else (lang_hint or detected_lang)
        target_script = detected_script

        lang_key = (target_lang, target_script)
        language_instruction = LANGUAGE_INSTRUCTIONS.get(
            lang_key,
            LANGUAGE_INSTRUCTIONS.get(
                (target_lang, "Latin"),
                f"the same language the user wrote in ({target_lang})"
            )
        )

        business_name = getattr(biz, 'name', getattr(biz, 'business_name', 'your business')) or 'your business'
        currency = getattr(biz, 'currency', 'INR') or 'INR'

        system_instruction = SYSTEM_INSTRUCTION_TEMPLATE.format(
            business_name=business_name,
            language_instruction=language_instruction,
            currency=currency,
        )

        logger.info(
            f"[GeminiChatEngine:Request] {req_id} | UserQuery='{user_msg}' | "
            f"DetectedLang={detected_lang}/{detected_script} | TargetLang={target_lang} | "
            f"Biz={getattr(biz, 'id', 'unknown')}"
        )

        # 2. Format History
        contents = []
        for turn in (history or []):
            role = turn.get("role")
            if role == "assistant":
                role = "model"
            text = turn.get("text") or turn.get("content")
            if role in ("user", "model") and text:
                contents.append(types.Content(role=role, parts=[types.Part(text=text)]))

        contents.append(types.Content(role="user", parts=[types.Part(text=user_msg)]))
        tools_used = []

        # 3. Model Execution with Model Fallback Loop
        last_error = None
        for model_name in GEMINI_MODELS:
            try:
                curr_contents = list(contents)

                for round_num in range(MAX_TOOL_CALL_ROUNDS):
                    resp = client.models.generate_content(
                        model=model_name,
                        contents=curr_contents,
                        config=types.GenerateContentConfig(
                            tools=GEMINI_TOOLS,
                            system_instruction=system_instruction,
                        ),
                    )

                    candidate = resp.candidates[0] if resp.candidates else None
                    if not candidate or not candidate.content or not candidate.content.parts:
                        break

                    function_call_parts = [
                        p for p in candidate.content.parts if getattr(p, "function_call", None)
                    ]

                    if not function_call_parts:
                        # Gemini gave a final text answer, we're done
                        final_text = (resp.text or "").strip()
                        duration = round(time.time() - start, 4)
                        logger.info(
                            f"[GeminiChatEngine:Success] {req_id} | model={model_name} | biz={biz.id} | "
                            f"lang={target_lang}/{target_script} | tools={tools_used} | "
                            f"rounds={round_num + 1} | duration={duration}s | Response='{final_text[:100]}...'"
                        )
                        return {
                            "success": True,
                            "reply": final_text,
                            "tools_used": tools_used,
                            "request_id": req_id,
                            "rounds": round_num + 1,
                            "model": model_name,
                            "language": target_lang,
                            "script": target_script
                        }

                    # Gemini wants to call tool(s) — append its request to history
                    curr_contents.append(candidate.content)

                    function_response_parts = []
                    for part in function_call_parts:
                        tool_name = part.function_call.name
                        tool_args = dict(part.function_call.args) if part.function_call.args else {}
                        tools_used.append(tool_name)

                        try:
                            result = _execute_tool(tool_name, biz, tool_args)
                        except ToolExecutionError as exc:
                            result = {"error": str(exc)}

                        function_response_parts.append(
                            types.Part.from_function_response(
                                name=tool_name,
                                response={"result": result},
                            )
                        )

                    curr_contents.append(types.Content(role="user", parts=function_response_parts))

                logger.warning(f"[GeminiChatEngine:MaxRounds] {req_id} ({model_name}): exceeded max tool-call rounds")
                return {
                    "success": False,
                    "reply": None,
                    "tools_used": tools_used,
                    "error": "MAX_ROUNDS_EXCEEDED",
                }

            except Exception as e:
                logger.warning(f"[GeminiChatEngine:ModelError] Model '{model_name}' failed: {e}. Trying next model.")
                last_error = str(e)
                continue

        logger.error(f"[GeminiChatEngine:Failure] {req_id}: All Gemini models failed. Last error: {last_error}")
        return {"success": False, "reply": None, "tools_used": tools_used, "error": last_error or "EXCEPTION"}