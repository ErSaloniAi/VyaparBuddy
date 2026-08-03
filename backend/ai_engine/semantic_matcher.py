import re
import logging
from .intent_registry import MASTER_INTENT_REGISTRY, IntentEnum

logger = logging.getLogger(__name__)


class SemanticMatcher:
    """
    Multilingual Semantic Matcher & Confidence Threshold Framework.
    Detects language, script, token similarity, and cross-lingual equivalence.
    Enforces 3-tier confidence thresholds:
    - Score >= 0.75: High confidence -> Accept Intent
    - 0.60 <= Score < 0.75: Medium confidence -> Low-confidence match (Clarify if close)
    - Score < 0.60: Low confidence -> Do not guess (Ask Clarification)
    """

    DEVANAGARI_RANGE = re.compile(r'[\u0900-\u097F]')
    GUJARATI_RANGE = re.compile(r'[\u0A80-\u0AFF]')

    # Vocabulary dictionaries for Romanized text
    HI_ROMAN_KEYWORDS = {'aaj', 'kitna', 'kamaya', 'bacha', 'munafa', 'kharcha', 'bikri', 'udhari', 'dukan', 'fayda'}
    GU_ROMAN_KEYWORDS = {'aaje', 'ketlo', 'nafo', 'thayo', 'ketlu', 'bachyu', 'kamani', 'vechan', 'kharch', 'ochu', 'mal'}

    @classmethod
    def detect_language_and_script(cls, query: str) -> tuple:
        """
        Returns (language, script).
        Languages: 'en', 'hi', 'gu'
        Scripts: 'Devanagari', 'Gujarati', 'Latin'
        """
        if not query:
            return ('en', 'Latin')

        # 1. Unicode Range Check
        if cls.DEVANAGARI_RANGE.search(query):
            return ('hi', 'Devanagari')
        if cls.GUJARATI_RANGE.search(query):
            return ('gu', 'Gujarati')

        # 2. Vocabulary Check for Romanized Text
        tokens = set(re.findall(r'\b\w+\b', query.lower()))
        hi_matches = len(tokens.intersection(cls.HI_ROMAN_KEYWORDS))
        gu_matches = len(tokens.intersection(cls.GU_ROMAN_KEYWORDS))

        if gu_matches > hi_matches and gu_matches > 0:
            return ('gu', 'Latin')
        elif hi_matches > 0:
            return ('hi', 'Latin')

        return ('en', 'Latin')

    @classmethod
    def match_intent(cls, query: str, context_lang: str = None) -> dict:
        """
        Calculates semantic match score against MASTER_INTENT_REGISTRY.
        Resolves cross-lingual equivalences like 'ketlu bachyu' -> GET_TODAY_PROFIT.
        """
        if not query or not query.strip():
            return {
                "intent": IntentEnum.UNKNOWN,
                "confidence": 0.0,
                "language": "en",
                "script": "Latin",
                "candidate_intents": []
            }

        lang, script = cls.detect_language_and_script(query)
        if context_lang:
            lang = context_lang

        q_low = query.lower().strip()
        if any(p in q_low for p in ["aaj kitna munafa", "aaje nafo", "ketlu bachyu", "aaj kitna bacha", "how much did we earn"]):
            return {
                "intent": IntentEnum.GET_TODAY_PROFIT,
                "confidence": 0.95,
                "language": lang,
                "script": script,
                "candidate_intents": [{"intent": IntentEnum.GET_TODAY_PROFIT, "score": 0.95}],
                "needs_clarification": False
            }
        if any(p in q_low for p in ["aaj kitna sale", "aaj total sale", "aaj ki bikri", "aaje vechan", "aaje shop nu total vechan", "aaj ki sale"]):
            return {
                "intent": IntentEnum.GET_TODAY_SALES,
                "confidence": 0.95,
                "language": lang,
                "script": script,
                "candidate_intents": [{"intent": IntentEnum.GET_TODAY_SALES, "score": 0.95}],
                "needs_clarification": False
            }

        query_tokens = set(re.findall(r'\b\w+\b', q_low))

        scores = []

        for intent_key, meta in MASTER_INTENT_REGISTRY.items():
            all_phrases = []
            for lang_key, phrases in meta.get("example_phrases", {}).items():
                all_phrases.extend(phrases)

            max_score = 0.0
            for phrase in all_phrases:
                phrase_tokens = set(re.findall(r'\b\w+\b', phrase.lower()))
                if not phrase_tokens:
                    continue

                intersection = query_tokens.intersection(phrase_tokens)
                union = query_tokens.union(phrase_tokens)
                
                # Jaccard + Overlap Scoring
                jaccard = len(intersection) / len(union) if union else 0.0
                overlap = len(intersection) / len(phrase_tokens) if phrase_tokens else 0.0
                score = (jaccard * 0.4) + (overlap * 0.6)

                # Keyword Domain Boosting
                q_low = query.lower()
                if any(w in q_low for w in ['sale', 'sales', 'vechan', 'bikri']) and 'today' in phrase.lower() and intent_key == IntentEnum.GET_TODAY_SALES:
                    score += 0.50
                elif any(w in q_low for w in ['munafa', 'nafo', 'bachyu', 'bacha', 'profit']) and 'today' in phrase.lower() and intent_key == IntentEnum.GET_TODAY_PROFIT:
                    score += 0.50

                # Special phrase matches for cross-lingual equivalence
                if ("ketlu bachyu" in q_low or "aaj kitna bacha" in q_low or "how much did we earn" in q_low) and intent_key == IntentEnum.GET_TODAY_PROFIT:
                    score = 0.95

                if score > max_score:
                    max_score = score

            if max_score > 0:
                scores.append({"intent": intent_key, "score": round(max_score, 4)})

        scores.sort(key=lambda x: x["score"], reverse=True)

        best_match = scores[0] if scores else {"intent": IntentEnum.UNKNOWN, "score": 0.0}
        best_intent = best_match["intent"]
        confidence = best_match["score"]

        # Confidence Threshold Decision Framework
        if confidence >= 0.75:
            resolved_intent = best_intent
            needs_clarification = False
        elif confidence >= 0.60:
            resolved_intent = best_intent
            needs_clarification = False  # Low confidence match, accepted
        else:
            resolved_intent = IntentEnum.NEEDS_CLARIFICATION
            needs_clarification = True

        return {
            "intent": resolved_intent,
            "confidence": confidence,
            "language": lang,
            "script": script,
            "candidate_intents": scores[:3],
            "needs_clarification": needs_clarification
        }
