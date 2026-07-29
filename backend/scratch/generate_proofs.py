import os
import sys
import json
import subprocess

sys.path.insert(0, r'c:\Users\Lenovo\OneDrive\VyaparBuddy\SEM4_PROJECT\VyaparBuddy\backend')
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

import django
django.setup()

from django.conf import settings
if 'testserver' not in settings.ALLOWED_HOSTS:
    settings.ALLOWED_HOSTS.append('testserver')

from django.test import Client
from rest_framework import status
from users.models import User, BusinessProfile
from transactions.models import Invoice, Expense, PurchaseBill, PaymentLog
from customers.models import Customer
from suppliers.models import Supplier
from products.models import Product, InventoryStock
from ai_engine.intent_registry import IntentEnum
from ai_engine.semantic_pipeline import SemanticPipeline
from ai_engine.services import AIServiceExecutor

out_dir = r'c:\Users\Lenovo\OneDrive\VyaparBuddy\SEM4_PROJECT\VyaparBuddy\backend\scratch'
os.makedirs(out_dir, exist_ok=True)

# ----------------------------------------------------
# 1. RAW VERBOSE TEST OUTPUT (django test -v 2)
# ----------------------------------------------------
print("Running verbose django test runner...")
proc = subprocess.run(
    [sys.executable, "manage.py", "test", "ai_engine", "-v", "2"],
    cwd=r'c:\Users\Lenovo\OneDrive\VyaparBuddy\SEM4_PROJECT\VyaparBuddy\backend',
    capture_output=True,
    text=True,
    encoding='utf-8',
    errors='replace'
)
with open(os.path.join(out_dir, "raw_test_v2_output.txt"), "w", encoding="utf-8") as f:
    f.write(proc.stdout)
    f.write("\n--- STDERR ---\n")
    f.write(proc.stderr)

# ----------------------------------------------------
# Setup Test DB Data for Live DRF & Service Traces
# ----------------------------------------------------
user, _ = User.objects.get_or_create(email="audit_user@vyaparbuddy.com", defaults={"full_name": "Audit User"})
user.set_password("Password123!")
user.save()

biz, _ = BusinessProfile.objects.get_or_create(
    user=user,
    name="Metro Electronics",
    defaults={
        "owner_name": "Audit Owner",
        "business_type": "retail_hardware",
        "currency": "INR"
    }
)

# Seed DB records
from django.utils import timezone
today = timezone.localdate()

Invoice.objects.filter(business=biz).delete()
Expense.objects.filter(business=biz).delete()
Customer.objects.filter(business=biz).delete()
Supplier.objects.filter(business=biz).delete()
Product.objects.filter(business=biz).delete()

Invoice.objects.create(business=biz, invoice_number="INV-101", total_amount=25000.00, status="finalized", date=today)
Invoice.objects.create(business=biz, invoice_number="INV-102", total_amount=15000.00, status="finalized", date=today)

Expense.objects.create(business=biz, category="Rent", amount=5000.00, description="Shop Rent", date=today)
Expense.objects.create(business=biz, category="Electricity", amount=2000.00, description="Monthly Power", date=today)

cust1 = Customer.objects.create(business=biz, customer_name="Ramesh Bhai", phone="9876543210", opening_balance=8500.00, is_active=True)
cust2 = Customer.objects.create(business=biz, customer_name="Suresh Patel", phone="9876543211", opening_balance=4200.00, is_active=True)

supp1 = Supplier.objects.create(business=biz, supplier_name="Gujarat Hardware Traders", phone="9988776655", opening_balance=18000.00, is_active=True)

prod1 = Product.objects.create(business=biz, product_name="Copper Wire 1mm", sku="CW-001", unit="meter", cost_price=90.00, min_stock=50, selling_price=120.00, is_active=True)
InventoryStock.objects.create(business=biz, product=prod1, stock_quantity=12)


# ----------------------------------------------------
# 2. NOVEL PHRASINGS TEST (10 unseen queries)
# ----------------------------------------------------
novel_queries = [
    "What's my net profit balance for today?",
    "aaj ni total biki ketli thaye chhe?",
    "aaj me kitna kharcha hua mera?",
    "apna store ka total turnover bataiye",
    "kya koi item ka stock katham hone wala hai?",
    "dokan ma kevo faydo thayo?",
    "hamare customers ke kitne paise baaki hain?",
    "dealer bill kitna baki hai bhai?",
    "shoppig center ka summary report do",
    "mujhe kuch samajh nahi aa raha",
]

novel_results = []
for q in novel_queries:
    res = SemanticPipeline.process_query(q)
    novel_results.append({
        "query": q,
        "language": res.get("language"),
        "script": res.get("input_script"),
        "intent": res.get("intent"),
        "confidence": res.get("confidence"),
        "meaning": res.get("normalized_meaning"),
    })

with open(os.path.join(out_dir, "novel_phrasings_output.txt"), "w", encoding="utf-8") as f:
    f.write(json.dumps(novel_results, indent=2, ensure_ascii=False))

# ----------------------------------------------------
# 3. REAL INPUT -> OUTPUT EXAMPLES (8 REQUIRED TRACES)
# ----------------------------------------------------
sample_inputs = [
    # 1. English
    "What is my total profit?",
    # 2. Gujarati script
    "મારો કુલ નફો કેટલો છે?",
    "ગ્રાહકો પાસે કેટલી ઉધારી બાકી છે?",
    # 3. Romanized Gujarati
    "mane kul nafo kaho",
    "aajnu vechan ketlu thayu",
    # 4. Hindi script
    "आज की कुल बिक्री कितनी हुई?",
    # 5. Mixed language
    "Total customer udhari details please",
    # 6. Ambiguous
    "aaj ka hisab?"
]

traces = []
for inp in sample_inputs:
    cls_res = SemanticPipeline.process_query(inp)
    intent = cls_res.get('intent')
    lang = cls_res.get('language')
    script = cls_res.get('input_script')
    meaning = cls_res.get('normalized_meaning')
    conf = cls_res.get('confidence')
    entities = cls_res.get('entities')
    needs_clar = cls_res.get('needs_clarification')

    if needs_clar or conf < 0.60 or intent == IntentEnum.NEEDS_CLARIFICATION:
        backend_func = "NONE_CLARIFICATION"
        db_query = "NO_DB_QUERY_EXECUTED (Clarification requested)"
        db_data = {}
        final_resp = cls_res.get('clarification_question')
    else:
        from ai_engine.intent_registry import INTENT_FUNCTION_MAP
        backend_func = INTENT_FUNCTION_MAP.get(intent, "UNKNOWN")
        db_query = f"AIServiceExecutor.{backend_func}(biz={biz.name}, entities={entities})"
        db_data = AIServiceExecutor.execute_intent(intent, biz, entities)
        final_resp = SemanticPipeline.generate_multilingual_response(cls_res, db_data, lang, script)

    traces.append({
        "INPUT": inp,
        "normalized_meaning": meaning,
        "language_script_detected": f"{lang} / {script}",
        "intent": intent,
        "confidence": conf,
        "entities": entities,
        "backend_function_called": backend_func,
        "DB_query_executed": db_query,
        "raw_DB_result": db_data,
        "final_response_returned_to_user": final_resp
    })

with open(os.path.join(out_dir, "traces_8_examples.txt"), "w", encoding="utf-8") as f:
    for i, t in enumerate(traces, 1):
        f.write(f"========================================\n")
        f.write(f"EXAMPLE #{i}\n")
        f.write(f"INPUT: \"{t['INPUT']}\"\n")
        f.write(f"  -> normalized_meaning: {t['normalized_meaning']}\n")
        f.write(f"  -> language/script detected: {t['language_script_detected']}\n")
        f.write(f"  -> intent: {t['intent']}\n")
        f.write(f"  -> confidence: {t['confidence']}\n")
        f.write(f"  -> entities: {t['entities']}\n")
        f.write(f"  -> backend function called: {t['backend_function_called']}\n")
        f.write(f"  -> DB query executed: {t['DB_query_executed']}\n")
        f.write(f"  -> raw DB result: {json.dumps(t['raw_DB_result'], ensure_ascii=False)}\n")
        f.write(f"  -> final response returned to user: \"{t['final_response_returned_to_user']}\"\n\n")

# ----------------------------------------------------
# 4. LIVE DRF END-TO-END HTTP REQUESTS
# ----------------------------------------------------
from rest_framework.test import APIClient
client = APIClient()
client.force_authenticate(user=user)

http_test_cases = [
    ("English", "What is my total sales?"),
    ("Gujarati Script", "આજનો ચોખ્ખો નફો કેટલો છે?"),
    ("Romanized Gujarati", "mane kul nafo kaho"),
    ("Hindi Script", "आज की कुल बिक्री कितनी हुई?"),
    ("Mixed Language", "Total customer udhari details please"),
]

http_results = []
for cat, msg in http_test_cases:
    req_body = {
        "message": msg,
        "business_id": str(biz.id),
        "context": {"language": "gu", "screen": "today"}
    }
    resp = client.post(
        "/api/ai/chat/",
        data=req_body,
        format="json",
        HTTP_X_BUSINESS_ID=str(biz.id)
    )
    http_results.append({
        "category": cat,
        "request_url": "POST /api/ai/chat/",
        "request_headers": {"X-Business-Id": str(biz.id), "Content-Type": "application/json"},
        "request_body": req_body,
        "response_status": resp.status_code,
        "response_json": resp.json() if resp.status_code == 200 else resp.content.decode('utf-8')
    })


with open(os.path.join(out_dir, "live_http_responses.txt"), "w", encoding="utf-8") as f:
    f.write(json.dumps(http_results, indent=2, ensure_ascii=False))

# ----------------------------------------------------
# 5. TIME-RANGE ENTITY EXTRACTION TEST SUITE (15 Cases)
# ----------------------------------------------------
time_phrasings = [
    ("What is my profit today?", "TODAY"),
    ("Show today's sales", "TODAY"),
    ("aajno nafo ketlo chhe", "TODAY"),
    ("aajnu vechan ketlu thayu", "TODAY"),
    ("aajna kharcha batao", "TODAY"),
    ("આજનું કુલ વેચાણ કેટલું થયું?", "TODAY"),
    ("આજનો કુલ ખર્ચ કેટલો છે?", "TODAY"),
    ("आज का कुल खर्च कितना है?", "TODAY"),
    ("आज की कुल बिक्री कितनी हुई?", "TODAY"),
    ("Show expenses for this month", "THIS_MONTH"),
    ("aa mahine ketlu vechan thayu", "THIS_MONTH"),
    ("is mahine ka profit batao", "THIS_MONTH"),
    ("આ મહિને કેટલો ખર્ચ થયો?", "THIS_MONTH"),
    ("Show total sales all time", "ALL_TIME"),
    ("kul vechan ketlu chhe", "ALL_TIME"),
]

timerange_results = []
passed_tr = 0
for text, exp_tr in time_phrasings:
    ents = SemanticPipeline.extract_time_range_and_entities(text)
    got_tr = ents.get("time_range")
    is_ok = (got_tr == exp_tr)
    if is_ok: passed_tr += 1
    timerange_results.append({
        "phrasing": text,
        "expected_time_range": exp_tr,
        "extracted_time_range": got_tr,
        "pass": is_ok
    })

with open(os.path.join(out_dir, "timerange_entity_tests.txt"), "w", encoding="utf-8") as f:
    f.write(f"TIME-RANGE EXTRACTION TEST RESULTS: Passed {passed_tr}/{len(time_phrasings)}\n\n")
    f.write(json.dumps(timerange_results, indent=2, ensure_ascii=False))

print("All proof files generated successfully in backend/scratch!")
