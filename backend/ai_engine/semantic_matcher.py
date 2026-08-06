import re
import logging
from .intent_registry import MASTER_INTENT_REGISTRY, IntentEnum

logger = logging.getLogger(__name__)


class SemanticMatcher:
    """
    Multilingual Semantic Matcher & Language Classifier.
    Detects language, script, token similarity, and cross-lingual equivalence.
    Supports Romanized Gujarati (Gujlish), Romanized Hindi (Hinglish), Gujarati, Hindi, and English.
    """

    DEVANAGARI_RANGE = re.compile(r'[\u0900-\u097F]')
    GUJARATI_RANGE = re.compile(r'[\u0A80-\u0AFF]')

    ENGLISH_INDICATORS = {'who', 'what', 'where', 'when', 'how', 'which', 'i', 'you', 'me', 'my', 'we', 'owe', 'money', 'sales', 'profit', 'expenses', 'stock', 'reorder', 'total'}

    HI_ROMAN_KEYWORDS = {
        'munafa', 'kamaya', 'bacha', 'bikri', 'dukan', 'fayda', 'kitna', 'kitne', 'kitni',
        'kya', 'hai', 'hain', 'kaunsa', 'kisse', 'kise', 'ko', 'dena', 'se', 'shuru',
        'aaj', 'aajka', 'aajki', 'kharcha', 'kharch', 'udhari', 'grahak', 'paisa',
        'lena', 'kis', 'sabse', 'zyada', 'bikne', 'wala', 'maal', 'mal', 'kaun', 'badhane',
        'salah', 'bhi', 'meri', 'kaise', 'chahiye', 'ab', 'tak', 'kul', 'hua', 'hui', 'ki', 'ka', 'ke'
    }

    GU_ROMAN_KEYWORDS = {
        'aaje', 'aajnu', 'aajni', 'nafo', 'thayo', 'thayu', 'thai', 'ketlu', 'ketlo', 'ketli',
        'bachyu', 'kamani', 'vechan', 'kharch', 'ochu', 'mal', 'su', 'chhe', 'mara', 'par', 'udhar',
        'udhari', 'batavo', 'mate', 'sujhav', 'aapo', 'kaya', 'kaye', 'kaho', 'ni', 'nu', 'na',
        'ne', 'dhandho', 'baki', 'kone', 'pase', 'levana', 'aapvana', 'vastu', 'thiyu', 'mari',
        'dukan', 'kevi', 'chale', 'badhavani', 'joie'
    }

    DISTINCT_GUJARATI_MARKERS = {
        'chhe', 'aaje', 'aajnu', 'aajni', 'thayo', 'thayu', 'thai', 'ketlo', 'ketli', 'ketlu',
        'aapo', 'levana', 'aapvana', 'sujhav', 'vadharvani', 'kevi', 'kone', 'vechan', 'nafo', 'batavo'
    }

    DISTINCT_HINDI_MARKERS = {
        'hai', 'hain', 'kitna', 'kitni', 'kitne', 'hua', 'hui', 'dena', 'lena',
        'zyada', 'sabse', 'badhane', 'kisse', 'kise', 'chahiye', 'batao', 'munafa',
        'grahak', 'ki', 'ka', 'ke'
    }

    @classmethod
    def detect_language_and_script(cls, query: str) -> tuple:
        """
        Returns (language, script).
        Languages: 'en', 'hi', 'gu'
        Scripts: 'Devanagari', 'Gujarati', 'Latin'
        """
        if not query or not query.strip():
            return ('en', 'Latin')

        # 1. Unicode Range Check for Native Scripts
        if cls.DEVANAGARI_RANGE.search(query):
            return ('hi', 'Devanagari')
        if cls.GUJARATI_RANGE.search(query):
            return ('gu', 'Gujarati')

        # 2. Vocabulary Check for Romanized Text
        tokens = set(re.findall(r'\b\w+\b', query.lower()))

        en_matches = len(tokens.intersection(cls.ENGLISH_INDICATORS))
        gu_markers = len(tokens.intersection(cls.DISTINCT_GUJARATI_MARKERS))
        hi_markers = len(tokens.intersection(cls.DISTINCT_HINDI_MARKERS))

        # English protection: if English words dominate and no distinct Indic markers exist
        if en_matches >= 2 and gu_markers == 0 and hi_markers == 0:
            return ('en', 'Latin')

        if gu_markers > hi_markers:
            return ('gu', 'Latin')
        elif hi_markers > gu_markers:
            return ('hi', 'Latin')
        elif gu_markers > 0 and gu_markers == hi_markers:
            # Tie-breaker for mixed queries: strong Gujarati verb markers win
            if tokens.intersection({'thai', 'thayo', 'thayu', 'chhe', 'aaje'}):
                return ('gu', 'Latin')
            return ('hi', 'Latin')

        # Fallback to general keyword counts
        gu_matches = len(tokens.intersection(cls.GU_ROMAN_KEYWORDS))
        hi_matches = len(tokens.intersection(cls.HI_ROMAN_KEYWORDS))

        if gu_matches > hi_matches:
            return ('gu', 'Latin')
        elif hi_matches > 0:
            return ('hi', 'Latin')

        return ('en', 'Latin')

    @classmethod
    def match_intent(cls, query: str, context_lang: str = None) -> dict:
        """
        Calculates semantic match score against MASTER_INTENT_REGISTRY.
        Resolves cross-lingual equivalences across English, Hindi, and Gujarati.
        """
        if not query or not query.strip():
            return {
                "intent": IntentEnum.NEEDS_CLARIFICATION,
                "confidence": 0.0,
                "language": "en",
                "script": "Latin",
                "candidate_intents": [],
                "needs_clarification": True
            }

        lang, script = cls.detect_language_and_script(query)
        if context_lang:
            lang = context_lang

        q_low = query.lower().strip()

        # Dead Stock Direct Matchers (Must run before low stock!)
        if any(p in q_low for p in ["dead stock", "nahi bik raha", "nahi vechatu", "slow moving", "unsold stock"]):
            return {
                "intent": IntentEnum.GET_DEAD_STOCK,
                "confidence": 0.95,
                "language": lang,
                "script": script,
                "candidate_intents": [{"intent": IntentEnum.GET_DEAD_STOCK, "score": 0.95}],
                "needs_clarification": False
            }

        # Today's Sales Direct Matchers
        if any(w in q_low for w in ["aaj", "aaje", "today"]) and any(w in q_low for w in ["sale", "sales", "vechan", "bikri"]):
            return {
                "intent": IntentEnum.GET_TODAY_SALES,
                "confidence": 0.95,
                "language": lang,
                "script": script,
                "candidate_intents": [{"intent": IntentEnum.GET_TODAY_SALES, "score": 0.95}],
                "needs_clarification": False
            }

        # Total Sales / All-Time Revenue Direct Matchers
        if any(p in q_low for p in ["total sales", "all time revenue", "total sale", "total vechan", "kul vechan", "kul bikri", "kul sale", "overall sales"]):
            return {
                "intent": IntentEnum.GET_TOTAL_SALES,
                "confidence": 0.95,
                "language": lang,
                "script": script,
                "candidate_intents": [{"intent": IntentEnum.GET_TOTAL_SALES, "score": 0.95}],
                "needs_clarification": False
            }

        # Today's Profit Direct Matchers
        if any(p in q_low for p in ["aaj no nafo", "aaj nafo", "aaje nafo", "aaj kitna munafa", "ketlu bachyu", "aaj kitna bacha", "how much did we earn", "today's profit", "today profit"]):
            return {
                "intent": IntentEnum.GET_TODAY_PROFIT,
                "confidence": 0.95,
                "language": lang,
                "script": script,
                "candidate_intents": [{"intent": IntentEnum.GET_TODAY_PROFIT, "score": 0.95}],
                "needs_clarification": False
            }

        # Supplier Payables Direct Matchers
        if any(p in q_low for p in ["supplier ne ketla", "supplier ko kitna", "kise paisa dena", "dealer dues", "supplier dues", "who do i owe"]):
            return {
                "intent": IntentEnum.GET_PENDING_DEALER_PAYMENTS,
                "confidence": 0.95,
                "language": lang,
                "script": script,
                "candidate_intents": [{"intent": IntentEnum.GET_PENDING_DEALER_PAYMENTS, "score": 0.95}],
                "needs_clarification": False
            }

        # Customer Receivables Direct Matchers
        if any(p in q_low for p in ["mara par ketlu udhar", "udhar chhe", "kisse kitna paisa", "grahak ki udhari", "pending customer", "who owes me", "koni pase paisa levana"]):
            return {
                "intent": IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS,
                "confidence": 0.95,
                "language": lang,
                "script": script,
                "candidate_intents": [{"intent": IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS, "score": 0.95}],
                "needs_clarification": False
            }

        # Low Stock Direct Matchers
        if any(p in q_low for p in ["low stock", "stock batavo", "kaun sa maal kam hai", "kaunsa mal khatam", "kai vastu ochi"]):
            return {
                "intent": IntentEnum.GET_LOW_STOCK,
                "confidence": 0.95,
                "language": lang,
                "script": script,
                "candidate_intents": [{"intent": IntentEnum.GET_LOW_STOCK, "score": 0.95}],
                "needs_clarification": False
            }

        # Reorder / Stock Predictions Direct Matchers
        if any(p in q_low for p in ["items need reordering", "which items need reordering", "stock predictions", "what to reorder"]):
            return {
                "intent": IntentEnum.GET_STOCK_PREDICTION,
                "confidence": 0.95,
                "language": lang,
                "script": script,
                "candidate_intents": [{"intent": IntentEnum.GET_STOCK_PREDICTION, "score": 0.95}],
                "needs_clarification": False
            }

        # Report / Sales Trend Direct Matchers
        if any(p in q_low for p in ["this week ni report", "report aapo", "weekly report", "this week report"]):
            return {
                "intent": IntentEnum.ANALYZE_SALES_TREND,
                "confidence": 0.95,
                "language": lang,
                "script": script,
                "candidate_intents": [{"intent": IntentEnum.ANALYZE_SALES_TREND, "score": 0.95}],
                "needs_clarification": False
            }

        # Top Products Direct Matchers
        if any(p in q_low for p in ["top products", "top products kaya chhe", "best selling", "sabse zyada bikne", "sauthi vadhu vechati"]):
            return {
                "intent": IntentEnum.GET_TOP_PRODUCTS,
                "confidence": 0.95,
                "language": lang,
                "script": script,
                "candidate_intents": [{"intent": IntentEnum.GET_TOP_PRODUCTS, "score": 0.95}],
                "needs_clarification": False
            }

        # Health Score Direct Matchers
        if any(p in q_low for p in ["business health score", "health score aapo", "dukan kaisi", "grade"]):
            return {
                "intent": IntentEnum.GET_BUSINESS_HEALTH_SCORE,
                "confidence": 0.95,
                "language": lang,
                "script": script,
                "candidate_intents": [{"intent": IntentEnum.GET_BUSINESS_HEALTH_SCORE, "score": 0.95}],
                "needs_clarification": False
            }

        # Recommendations Direct Matchers
        if any(p in q_low for p in ["sujhav aapo", "business mate", "salah do", "recommendations"]):
            return {
                "intent": IntentEnum.GENERATE_RECOMMENDATIONS,
                "confidence": 0.95,
                "language": lang,
                "script": script,
                "candidate_intents": [{"intent": IntentEnum.GENERATE_RECOMMENDATIONS, "score": 0.95}],
                "needs_clarification": False
            }

        # General Semantic Scoring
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

                jaccard = len(intersection) / len(union) if union else 0.0
                overlap = len(intersection) / len(phrase_tokens) if phrase_tokens else 0.0
                score = (jaccard * 0.4) + (overlap * 0.6)

                if score > max_score:
                    max_score = score

            if max_score > 0:
                scores.append({"intent": intent_key, "score": round(max_score, 4)})

        scores.sort(key=lambda x: x["score"], reverse=True)

        if not scores or scores[0]["score"] < 0.25:
            return {
                "intent": IntentEnum.NEEDS_CLARIFICATION,
                "confidence": 0.0,
                "language": lang,
                "script": script,
                "candidate_intents": [],
                "needs_clarification": True
            }

        best_match = scores[0]

        return {
            "intent": best_match["intent"],
            "confidence": best_match["score"],
            "language": lang,
            "script": script,
            "candidate_intents": scores[:3],
            "needs_clarification": False
        }
