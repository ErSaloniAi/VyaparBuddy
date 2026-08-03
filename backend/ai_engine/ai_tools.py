from .intent_registry import MASTER_INTENT_REGISTRY


def get_gemini_tool_declarations() -> list:
    """
    Generates Gemini Function Declarations dynamically from MASTER_INTENT_REGISTRY.
    Includes multi-language example prompts in descriptions to maximize cross-lingual accuracy.
    """
    tools = []
    for meta in MASTER_INTENT_REGISTRY.values():
        tool_name = meta["tool_name"]
        desc = meta["description"]
        examples = meta.get("example_phrases", {})
        
        # Build multi-language example string
        example_str = " (e.g., " + ", ".join(
            examples.get("en", [])[:2] +
            examples.get("hi_roman", [])[:2] +
            examples.get("gu_roman", [])[:2]
        ) + ")"

        tools.append({
            "name": tool_name,
            "description": desc + example_str,
            "parameters": {
                "type": "OBJECT",
                "properties": {},
                "required": []
            }
        })

    return tools
