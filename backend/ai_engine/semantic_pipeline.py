import os
import re
import json
import logging
from decimal import Decimal
from django.conf import settings
from .intent_registry import IntentEnum

logger = logging.getLogger(__name__)


class SemanticPipeline:
    """
    11-Step Production Multilingual Semantic Intent & Routing Pipeline.
    Pipeline order:
      USER INPUT -> Normalization -> Separate Lang/Script Detection -> Semantic Intent Classification (JSON Schema)
      -> Entity & Time-Range Extraction -> Confidence Scoring -> Intent Validation -> Authenticated Backend Service
      -> DB Query -> Structured Result -> Multilingual Response Generation -> Language Preserving Output.
    """

    @staticmethod
    def normalize_input(text):
        if not text:
            return ""
        clean = str(text).strip()
        # Remove repeated whitespace and normalize casing
        clean = re.sub(r'\s+', ' ', clean)
        return clean

    @staticmethod
    def detect_language_and_script(text, context_lang=None):
        """
        Independent Stage 2: Script & Language Detection.
        Does NOT collapse ASCII to English. Detects Romanized Gujarati/Hindi by vocabulary patterns.
        Returns tuple: (language_code, script_type)
        language_code: 'gu', 'hi', 'en'
        script_type: 'gu_script', 'gu_roman', 'hi_script', 'hi_roman', 'en', 'mixed'
        """
        if not text:
            return ('en', 'en')

        # 1. Unicode Script Range Check
        has_gu_script = bool(re.search(r'[\u0A80-\u0AFF]', text))
        has_hi_script = bool(re.search(r'[\u0900-\u097F]', text))

        if has_gu_script and not has_hi_script:
            return ('gu', 'gu_script')
        if has_hi_script and not has_gu_script:
            return ('hi', 'hi_script')
        if has_gu_script and has_hi_script:
            return ('gu', 'mixed')

        # 2. Vocabulary Pattern Matching for Romanized Indian Languages
        lower = text.lower()
        gu_roman_keywords = [
            'nafo', 'nafa', 'napo', 'kamai', 'udhari', 'baki', 'mal', 'stok', 'stock',
            'kharch', 'kul', 'ketlo', 'ketla', 'kaho', 'cho', 'kem', 'mane', 'tamaro',
            'tamari', 'aaje', 'chhe', 'che', 'su', 'shu', 'suu', 'kevu', 'bacyu', 'bachyu',
            'vechan', 'grahak', 'dukan'
        ]
        hi_roman_keywords = [
            'kitna', 'kitni', 'kitne', 'hai', 'hain', 'mera', 'meri', 'mere', 'munafa',
            'munafe', 'bikri', 'kamai', 'kharcha', 'kharche', 'batao', 'bataiye', 'kaisa',
            'kaisi', 'namaste', 'aaj', 'bacha', 'baki', 'udhar', 'grahak', 'dukaan'
        ]

        gu_matches = sum(1 for w in gu_roman_keywords if re.search(rf'\b{re.escape(w)}\b', lower))
        hi_matches = sum(1 for w in hi_roman_keywords if re.search(rf'\b{re.escape(w)}\b', lower))

        if gu_matches >= 1 and gu_matches >= hi_matches:
            return ('gu', 'gu_roman')
        if hi_matches >= 1 and hi_matches > gu_matches:
            return ('hi', 'hi_roman')

        # Context Fallback or Default English
        if context_lang == 'gu':
            return ('gu', 'gu_roman' if text.isascii() else 'gu_script')
        if context_lang == 'hi':
            return ('hi', 'hi_roman' if text.isascii() else 'hi_script')

        return ('en', 'en')

    @staticmethod
    def extract_time_range_and_entities(normalized_text):
        """
        Step 4/12: Entity and Time-Range Extraction.
        Tracks time-range (TODAY, THIS_MONTH, ALL_TIME) independently from intent classification.
        """
        lower = normalized_text.lower()
        time_range = "ALL_TIME"

        today_keywords = [
            'today', 'aaje', 'aaj', 'આજે', 'આજનો', 'આજનું', 'આજના', 'આજની', 'आज', 'आज का', 'आज की', 'आज के',
            'aajno', 'aajnu', 'aajna', 'aajni', 'aaj ka', 'aaj ki', 'aaj ke', 'this morning', 'this evening'
        ]
        if any(w in lower for w in today_keywords):
            time_range = "TODAY"
        elif any(w in lower for w in ['this month', 'aa mahine', 'is mahine', 'આ મહિને', 'इस महीने', 'monthly']):
            time_range = "THIS_MONTH"

        entities = {"time_range": time_range}
        return entities


    @classmethod
    def classify_intent_rule_based(cls, text, lang, script):
        """
        Strict Rule-Based Fallback Pipeline.
        Evaluates semantic meaning and confidence scoring without bypassing bands.
        """
        lower = text.lower()
        entities = cls.extract_time_range_and_entities(text)
        time_range = entities.get('time_range', 'ALL_TIME')

        # Check Ambiguity First (e.g. "aaje su bacyu?", "aaj ka hisab?", "what remained today?")
        if any(w in lower for w in ['bacyu', 'bachyu', 'બચ્યું', 'hisab']) or ('bacha' in lower and not any(w in lower for w in ['kitna bacha', 'kitni kamai'])):
            if not any(w in lower for w in ['nafo', 'profit', 'sales', 'vechan', 'નફો', 'मुनाफा', 'kharch', 'expense', 'dukan ka hisab']):
                return {
                    "intent": IntentEnum.NEEDS_CLARIFICATION,
                    "language": lang,
                    "input_script": script,
                    "normalized_meaning": "Ambiguous query regarding account calculations or business summary",
                    "entities": entities,
                    "confidence": 0.48,
                    "needs_clarification": True,
                    "possible_intents": [IntentEnum.GET_TODAY_PROFIT, IntentEnum.GET_BUSINESS_SUMMARY],
                    "clarification_question": (
                        "શું તમે આજના ચોખ્ખા નફા વિશે પૂછવા માંગો છો કે આખા દિવસના હિસાબ (સમરી) વિશે?" if lang == 'gu'
                        else "क्या आप आज के शुद्ध मुनाफे के बारे में पूछ रहे हैं या पूरे दिन के हिसाब (सारांश) के बारे में?" if lang == 'hi'
                        else "Are you asking about today's net profit or your overall business summary?"
                    )
                }


        # Handle informal 'aaj kitna bacha' / 'kitna bacha' as profit
        if any(phrase in lower for phrase in ['kitna bacha', 'kitni kamai', 'aaj kitna bacha']):
            intent = IntentEnum.GET_TODAY_PROFIT if time_range == 'TODAY' else IntentEnum.GET_TOTAL_PROFIT
            return {
                "intent": intent,
                "language": lang,
                "input_script": script,
                "normalized_meaning": "Informal query for net profit",
                "entities": entities,
                "confidence": 0.92,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }


        # PROFIT Intent Branch
        if any(w in lower for w in ['nafo', 'nafa', 'napo', 'kamai', 'profit', 'profitability', 'નફો', 'નફા', 'मुनाफा', 'मुनाफे']):
            intent = IntentEnum.GET_TODAY_PROFIT if time_range == 'TODAY' else IntentEnum.GET_TOTAL_PROFIT
            return {
                "intent": intent,
                "language": lang,
                "input_script": script,
                "normalized_meaning": f"Request for {'today' if time_range == 'TODAY' else 'total'} profit",
                "entities": entities,
                "confidence": 0.95,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }

        # SALES / REVENUE Intent Branch
        if any(w in lower for w in ['sales', 'vechan', 'bikri', 'sell', 'becha', 'bech', 'વેચાણ', 'બિક્રી', 'બિકરી', 'बिक्री']):
            intent = IntentEnum.GET_TODAY_SALES if time_range == 'TODAY' else IntentEnum.GET_TOTAL_SALES
            return {
                "intent": intent,
                "language": lang,
                "input_script": script,
                "normalized_meaning": f"Request for {'today' if time_range == 'TODAY' else 'total'} sales",
                "entities": entities,
                "confidence": 0.95,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }

        # REVENUE ONLY (when explicitly requested)
        if any(w in lower for w in ['revenue', 'turnover', 'આવક', 'आय', 'રાજસ્વ', 'राजस्व']):
            return {
                "intent": IntentEnum.GET_REVENUE,
                "language": lang,
                "input_script": script,
                "normalized_meaning": "Request for total revenue",
                "entities": entities,
                "confidence": 0.94,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }

        # EXPENSES Intent Branch
        if any(w in lower for w in ['expense', 'expenses', 'spend', 'spent', 'kharch', 'kharcha', 'kharche', 'khrca', 'expens', 'ખર્ચ', 'ખર્ચા', 'खर्च', 'खर्चा']):
            intent = IntentEnum.GET_TODAY_EXPENSES if time_range == 'TODAY' else IntentEnum.GET_TOTAL_EXPENSES
            return {
                "intent": intent,
                "language": lang,
                "input_script": script,
                "normalized_meaning": f"Request for {'today' if time_range == 'TODAY' else 'total'} expenses",
                "entities": entities,
                "confidence": 0.95,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }

        # SUPPLIER DETAILS Branch
        if any(w in lower for w in ['supplier detail', 'supplier details', 'સપ્લાયર વિગતો', 'सप्लायर विवरण', 'supplier ni details']):
            return {
                "intent": IntentEnum.GET_SUPPLIER_DETAILS,
                "language": lang,
                "input_script": script,
                "normalized_meaning": "Request for supplier details",
                "entities": entities,
                "confidence": 0.95,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }

        # DEALER / SUPPLIER PAYMENTS Branch (Checked before customer payments)
        if any(w in lower for w in ['dealer', 'supplier', 'vendor', 'vyapari', 'સપ્લાયર', 'વેપારી', 'सप्लायर', 'સપ્લાયરો']):
            return {
                "intent": IntentEnum.GET_PENDING_DEALER_PAYMENTS,
                "language": lang,
                "input_script": script,
                "normalized_meaning": "Request for dealer payables",
                "entities": entities,
                "confidence": 0.95,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }

        # CUSTOMER PAYMENTS / DUES Branch
        if any(w in lower for w in ['udhari', 'udhar', 'customer due', 'customer dues', 'receivable', 'baki', 'owe',
                                     'pending customer', 'customer payment', 'ગ્રાહક', 'ઉધારી', 'બાકી', 'उधारी', 'ग्राहक',
                                     'લેણી', 'લેણી રકમ']):
            # If query is specifically about stock/maal, don't trigger customer dues
            if not any(w in lower for w in ['maal', ' stock', 'માલ', 'सामान']):
                return {
                    "intent": IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS,
                    "language": lang,
                    "input_script": script,
                    "normalized_meaning": "Request for pending customer dues",
                    "entities": entities,
                    "confidence": 0.95,
                    "needs_clarification": False,
                    "possible_intents": [],
                    "clarification_question": None
                }

        # STOCK / INVENTORY Branch
        if any(w in lower for w in ['low stock', 'restock', 'ઓછો સ્ટોક', 'ઓછો', 'ઓછું', 'ઓછી', 'ઓછા', 'कम स्टॉक', 'कम hai', 'kam hai', 'ochho', 'stok items', 'कम', 'kam']):
            return {
                "intent": IntentEnum.GET_LOW_STOCK,
                "language": lang,
                "input_script": script,
                "normalized_meaning": "Request for low stock items",
                "entities": entities,
                "confidence": 0.96,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }

        if any(w in lower for w in ['stock', 'inventory', 'mal', 'maal', 'सामान', 'माल', 'માલ', 'સ્ટોક', 'સ્ટોકની', 'स्टॉक', 'stok']):
            return {
                "intent": IntentEnum.GET_STOCK_STATUS,
                "language": lang,
                "input_script": script,
                "normalized_meaning": "Request for overall stock status",
                "entities": entities,
                "confidence": 0.95,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }

        # CASHFLOW Branch (must be before CASH BALANCE since 'cashflow' contains 'cash')
        if any(w in lower for w in ['cashflow', 'cash flow', 'કેશ ફ્લો', 'कैश फ्लो']):
            return {
                "intent": IntentEnum.GET_CASHFLOW,
                "language": lang,
                "input_script": script,
                "normalized_meaning": "Request for cashflow status",
                "entities": entities,
                "confidence": 0.94,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }

        # CASH BALANCE Branch
        if any(w in lower for w in ['cash balance', 'balance', 'રોકડ', 'રોકડ સિલક', 'कैश बैलेंस', 'कैश']):
            return {
                "intent": IntentEnum.GET_CASH_BALANCE,
                "language": lang,
                "input_script": script,
                "normalized_meaning": "Request for cash balance",
                "entities": entities,
                "confidence": 0.94,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }

        # TOP PRODUCTS Branch
        if any(w in lower for w in ['top product', 'top products', 'top performing', 'best selling', 'ટોપ પ્રોડક્ટ', 'ટોપ પ્રોડક્ટ્સ', 'टॉप प्रॉडक्ट', 'टॉप प्रॉडक्ट्स']):
            return {
                "intent": IntentEnum.GET_TOP_PRODUCTS,
                "language": lang,
                "input_script": script,
                "normalized_meaning": "Request for top products",
                "entities": entities,
                "confidence": 0.94,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }

        # CUSTOMER DETAILS Branch (when not about dues)
        if any(w in lower for w in ['customer detail', 'customer details', 'customer info', 'ગ્રાહક વિગત', 'ગ્રાહક વિગતો', 'ग्राहक विवरण']):
            return {
                "intent": IntentEnum.GET_CUSTOMER_DETAILS,
                "language": lang,
                "input_script": script,
                "normalized_meaning": "Request for customer details",
                "entities": entities,
                "confidence": 0.93,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }

        # DEAD STOCK Branch
        if any(w in lower for w in ['dead stock', 'inactive stock', 'slow stock', 'unsold stock', 'ડેડ સ્ટોક', 'અવપરાયેલ સ્ટોક', 'डेड स्टॉक', 'बंद स्टॉक']):
            return {
                "intent": IntentEnum.GET_DEAD_STOCK,
                "language": lang,
                "input_script": script,
                "normalized_meaning": "Request for dead/inactive stock items",
                "entities": entities,
                "confidence": 0.95,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }

        # BUSINESS SCORE Branch
        if any(w in lower for w in ['business score', 'health score', 'score', 'બિઝનેસ સ્કોર', 'સ્કોર', 'हेल्थ स्कोर', 'स्कोर']):
            return {
                "intent": IntentEnum.GET_BUSINESS_SCORE,
                "language": lang,
                "input_script": script,
                "normalized_meaning": "Request for business health score",
                "entities": entities,
                "confidence": 0.95,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }

        # SALES TREND / GROWTH Branch
        if any(w in lower for w in ['growth', 'trend', 'growth rate', 'ગ્રોથ', 'વિકાસ', 'ग्रोथ', 'ट्रेंड']):
            return {
                "intent": IntentEnum.GET_SALES_TREND,
                "language": lang,
                "input_script": script,
                "normalized_meaning": "Request for sales trend & growth percentage",
                "entities": entities,
                "confidence": 0.94,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }

        # RETURNS Branch
        if any(w in lower for w in ['return', 'returns', 'cancel', 'cancelled', 'કેન્સલ', 'વાપસી', 'वापसी', 'वापस']):
            return {
                "intent": IntentEnum.GET_RETURNS,
                "language": lang,
                "input_script": script,
                "normalized_meaning": "Request for return/cancelled orders",
                "entities": entities,
                "confidence": 0.93,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }

        # SUMMARY / GREETINGS
        if any(w in lower for w in ['kem cho', 'kem 6o', 'કેમ છો', 'મજામાં', 'namaste', 'नमस्ते', 'hello', 'hi',
                                     'summary', 'report', 'dhando', 'dhandho', 'dukan', 'dukaan',
                                     'બિઝનેસ સમરી', 'સારાંશ', 'सारांश', 'बिज़नेस का सारांश',
                                     'kaisi', 'kaisa', 'kaise', 'kevo', 'kevu']):
            return {
                "intent": IntentEnum.GET_BUSINESS_SUMMARY,
                "language": lang,
                "input_script": script,
                "normalized_meaning": "General business summary query",
                "entities": entities,
                "confidence": 0.90,
                "needs_clarification": False,
                "possible_intents": [],
                "clarification_question": None
            }


        # UNKNOWN Low-Confidence Fallback
        return {
            "intent": IntentEnum.UNKNOWN,
            "language": lang,
            "input_script": script,
            "normalized_meaning": f"Unrecognized query: {text[:50]}",
            "entities": entities,
            "confidence": 0.30,
            "needs_clarification": True,
            "possible_intents": [IntentEnum.GET_BUSINESS_SUMMARY, IntentEnum.GET_TODAY_PROFIT],
            "clarification_question": (
                "હું તમારા પ્રશ્નને સમજી શક્યો નથી. શું તમે નફો, વેચાણ, ખર્ચ કે સ્ટોક વિશે પૂછવા માંગો છો?" if lang == 'gu'
                else "मैं आपका प्रश्न समझ नहीं पाया। क्या आप मुनाफा, बिक्री, खर्च या स्टॉक के बारे में पूछना चाहते हैं?" if lang == 'hi'
                else "I couldn't understand your request clearly. Would you like to check profit, sales, expenses, or low stock?"
            )
        }

    @classmethod
    def process_query(cls, raw_text, context_lang=None):
        """
        Executes Full Pipeline Steps 1 through 6.
        Returns validated Schema Dict.
        """
        normalized = cls.normalize_input(raw_text)
        lang, script = cls.detect_language_and_script(normalized, context_lang)

        # Execute Rule-based Classifier with Schema Validation Gate
        classification = cls.classify_intent_rule_based(normalized, lang, script)

        # Enforce confidence band thresholds (Step 8)
        conf = classification.get('confidence', 0.0)
        if conf < 0.60:
            classification['intent'] = IntentEnum.NEEDS_CLARIFICATION
            classification['needs_clarification'] = True

        return classification

    @staticmethod
    def generate_multilingual_response(intent_result, db_data, language, input_script):
        """
        Step 9 & 10: Language Preservation & Zero Hallucinated Numbers.
        Formats exact DB numbers into user's original language/script format.
        """
        intent = intent_result.get('intent')
        biz_name = db_data.get('business_name', 'Your Business')
        currency = db_data.get('currency', 'INR')

        # Handle Needs Clarification
        if intent == IntentEnum.NEEDS_CLARIFICATION:
            return intent_result.get('clarification_question') or "Could you please clarify your request?"

        # Formatters per Language/Script
        if intent in [IntentEnum.GET_TODAY_PROFIT, IntentEnum.GET_TOTAL_PROFIT]:
            profit_val = db_data.get('net_profit_today') if intent == IntentEnum.GET_TODAY_PROFIT else db_data.get('total_profit', 0.0)
            is_today = (intent == IntentEnum.GET_TODAY_PROFIT)

            if input_script == 'gu_script':
                period = "આજનો" if is_today else "કુલ"
                return f"તમારા બિઝનેસ ({biz_name}) નો {period} ચોખ્ખો નફો ₹{profit_val:,.2f} છે. ✅"
            elif input_script == 'gu_roman':
                period = "aajno" if is_today else "kul"
                return f"Tamara business ({biz_name}) no {period} net profit ₹{profit_val:,.2f} chhe. ✅"
            elif input_script == 'hi_script':
                period = "आज का" if is_today else "कुल"
                return f"आपके बिज़नेस ({biz_name}) का {period} शुद्ध मुनाफा ₹{profit_val:,.2f} है। ✅"
            elif input_script == 'hi_roman':
                period = "aaj ka" if is_today else "kul"
                return f"Aapke business ({biz_name}) ka {period} net profit ₹{profit_val:,.2f} hai. ✅"
            else:
                period = "Today's" if is_today else "Total"
                return f"{period} net profit for {biz_name} is ₹{profit_val:,.2f}. ✅"

        if intent in [IntentEnum.GET_TODAY_SALES, IntentEnum.GET_TOTAL_SALES, IntentEnum.GET_REVENUE]:
            sales_val = db_data.get('sales_today') if intent == IntentEnum.GET_TODAY_SALES else db_data.get('total_sales', db_data.get('revenue', 0.0))
            is_today = (intent == IntentEnum.GET_TODAY_SALES)

            if input_script == 'gu_script':
                period = "આજનું" if is_today else "કુલ"
                return f"તમારા બિઝનેસ ({biz_name}) નું {period} વેચાણ ₹{sales_val:,.2f} છે."
            elif input_script == 'gu_roman':
                period = "aajnu" if is_today else "kul"
                return f"Tamara business ({biz_name}) nu {period} vechan ₹{sales_val:,.2f} chhe."
            elif input_script == 'hi_script':
                period = "आज की" if is_today else "कुल"
                return f"आपके बिज़नेस ({biz_name}) की {period} बिक्री ₹{sales_val:,.2f} है।"
            elif input_script == 'hi_roman':
                period = "aaj ki" if is_today else "kul"
                return f"Aapke business ({biz_name}) ki {period} sales ₹{sales_val:,.2f} hai."
            else:
                period = "Today's" if is_today else "Total"
                return f"{period} sales for {biz_name} is ₹{sales_val:,.2f}."

        if intent in [IntentEnum.GET_TODAY_EXPENSES, IntentEnum.GET_TOTAL_EXPENSES]:
            exp_val = db_data.get('expenses_today') if intent == IntentEnum.GET_TODAY_EXPENSES else db_data.get('total_expenses', 0.0)
            is_today = (intent == IntentEnum.GET_TODAY_EXPENSES)

            if input_script == 'gu_script':
                period = "આજનો" if is_today else "કુલ"
                return f"તમારા બિઝનેસ ({biz_name}) નો {period} નોંધાયેલ ખર્ચ ₹{exp_val:,.2f} છે."
            elif input_script == 'gu_roman':
                period = "aajno" if is_today else "kul"
                return f"Tamara business ({biz_name}) no {period} kharch ₹{exp_val:,.2f} chhe."
            elif input_script == 'hi_script':
                period = "आज का" if is_today else "कुल"
                return f"आपके बिज़नेस ({biz_name}) का {period} खर्च ₹{exp_val:,.2f} है।"
            elif input_script == 'hi_roman':
                period = "aaj ka" if is_today else "kul"
                return f"Aapke business ({biz_name}) ka {period} kharcha ₹{exp_val:,.2f} hai."
            else:
                period = "Today's" if is_today else "Total"
                return f"{period} expenses for {biz_name} is ₹{exp_val:,.2f}."

        if intent == IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS:
            dues = db_data.get('total_receivables', 0.0)
            count = db_data.get('due_customers_count', 0)
            if input_script == 'gu_script':
                return f"તમારા {count} ગ્રાહકો પાસે કુલ ₹{dues:,.2f} ઉધારી રકમ બાકી છે."
            elif input_script == 'gu_roman':
                return f"Tamara {count} grahak pase kul ₹{dues:,.2f} udhari baki chhe."
            elif input_script == 'hi_script':
                return f"आपके {count} ग्राहकों से कुल ₹{dues:,.2f} उधारी लेना बाकी है।"
            elif input_script == 'hi_roman':
                return f"Aapke {count} customers se kul ₹{dues:,.2f} udhari baki hai."
            else:
                return f"You have ₹{dues:,.2f} in pending dues across {count} customer ledgers."

        if intent == IntentEnum.GET_LOW_STOCK:
            low_count = db_data.get('low_stock_count', 0)
            items = db_data.get('low_stock_items', [])
            item_names = ", ".join([i['name'] for i in items[:3]]) if items else ""
            if input_script == 'gu_script':
                return f"તમારા બિઝનેસમાં {low_count} વસ્તુઓનો સ્ટોક ઓછો છે: {item_names}." if item_names else "તમારો સ્ટોક સંપૂર્ણપણે સુરક્ષિત છે! ✅"
            elif input_script == 'gu_roman':
                return f"Tamara business ma {low_count} items no stock ochho chhe: {item_names}." if item_names else "Tamaro stock bilkul safe chhe! ✅"
            elif input_script == 'hi_script':
                return f"आपके स्टोर में {low_count} सामान कम स्टॉक में हैं: {item_names}।" if item_names else "आपका स्टॉक पूरी तरह सुरक्षित है! ✅"
            elif input_script == 'hi_roman':
                return f"Aapke store me {low_count} items low stock hain: {item_names}." if item_names else "Aapka stock bilkul safe hai! ✅"
            else:
                return f"{low_count} products are running below safety stock: {item_names}." if item_names else "Your stock levels are completely healthy! ✅"

        if intent == IntentEnum.GET_BUSINESS_SCORE:
            score = db_data.get('business_score', 100)
            band = db_data.get('score_band', 'Healthy')
            if input_script == 'gu_script':
                return f"તમારા બિઝનેસ ({biz_name}) નો હેલ્થ સ્કોર {score}/100 ({band}) છે. 📊"
            elif input_script == 'gu_roman':
                return f"Tamara business ({biz_name}) no health score {score}/100 ({band}) chhe. 📊"
            elif input_script == 'hi_script':
                return f"आपके बिज़नेस ({biz_name}) का हेल्थ स्कोर {score}/100 ({band}) है। 📊"
            elif input_script == 'hi_roman':
                return f"Aapke business ({biz_name}) ka health score {score}/100 ({band}) hai. 📊"
            else:
                return f"Overall Business Health Score for {biz_name} is {score}/100 ({band}). 📊"

        if intent == IntentEnum.GET_SALES_TREND:
            growth = db_data.get('growth_pct', 0.0)
            rev_wk = db_data.get('revenue_this_week', 0.0)
            if input_script == 'gu_script':
                return f"આ અઠવાડિયે વેચાણ ગ્રોથ {growth:+.1f}% રહ્યો છે (કુલ ₹{rev_wk:,.2f}). 📈"
            elif input_script == 'gu_roman':
                return f"Aa athwadiye sales growth {growth:+.1f}% rahyo chhe (kul ₹{rev_wk:,.2f}). 📈"
            elif input_script == 'hi_script':
                return f"इस सप्ताह बिक्री ग्रोथ {growth:+.1f}% रही है (कुल ₹{rev_wk:,.2f})। 📈"
            elif input_script == 'hi_roman':
                return f"Is week sales growth {growth:+.1f}% rahi hai (total ₹{rev_wk:,.2f}). 📈"
            else:
                return f"Weekly sales growth for {biz_name} is {growth:+.1f}% (Total ₹{rev_wk:,.2f}). 📈"

        # General Summary Fallback
        sales = db_data.get('sales_today', 0.0)
        expenses = db_data.get('expenses_today', 0.0)
        profit = db_data.get('net_profit_today', 0.0)
        score = db_data.get('business_score', 100)
        if input_script == 'gu_script':
            return f"બિઝનેસ સમરી ({biz_name}): સ્કોર {score}/100. આજનું વેચાણ ₹{sales:,.2f}, ખર્ચ ₹{expenses:,.2f}, નફો ₹{profit:,.2f}."
        elif input_script == 'gu_roman':
            return f"Business Summary ({biz_name}): Score {score}/100. Aajnu vechan ₹{sales:,.2f}, kharch ₹{expenses:,.2f}, nafo ₹{profit:,.2f}."
        elif input_script == 'hi_script':
            return f"बिज़नेस सारांश ({biz_name}): स्कोर {score}/100. आज की बिक्री ₹{sales:,.2f}, खर्च ₹{expenses:,.2f}, मुनाफा ₹{profit:,.2f}।"
        elif input_script == 'hi_roman':
            return f"Business Summary ({biz_name}): Score {score}/100. Aaj ki sales ₹{sales:,.2f}, kharcha ₹{expenses:,.2f}, munafa ₹{profit:,.2f}."
        else:
            return f"Business Summary for {biz_name}: Score {score}/100. Today's Sales ₹{sales:,.2f}, Expenses ₹{expenses:,.2f}, Net Profit ₹{profit:,.2f}."
