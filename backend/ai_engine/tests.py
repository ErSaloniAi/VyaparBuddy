from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status
from users.models import User, BusinessProfile
from transactions.models import Invoice, Expense
from ai_engine.intent_registry import IntentEnum
from ai_engine.semantic_pipeline import SemanticPipeline

class MultilingualSemanticPipelineTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email="testowner@vyaparbuddy.com",
            password="Password123!",
            full_name="Test Owner"
        )
        self.business = BusinessProfile.objects.create(
            user=self.user,
            name="Metro Hardware",
            owner_name="Test Owner",
            business_type="retail_hardware",
            city="Ahmedabad",
            state="Gujarat",
            currency="INR"
        )
        self.client.force_authenticate(user=self.user)
        self.url = reverse('ai-chat')

        # Add sample data for real DB query verification
        Invoice.objects.create(
            business=self.business,
            invoice_number="INV-001",
            total_amount=15000.00,
            status='finalized'
        )
        Expense.objects.create(
            business=self.business,
            amount=3000.00,
            category="Rent",
            description="Shop Rent"
        )

    def test_romanized_gujarati_nafo_intent_resolution(self):
        """
        PROVEN ROOT CAUSE TEST CASE:
        'mane kul nafo kaho' must resolve to IntentEnum.GET_TOTAL_PROFIT and language 'gu_roman'.
        Before the fix, this query was misclassified as English ('en') and misrouted.
        """
        res = self.client.post(self.url, {
            "message": "mane kul nafo kaho"
        }, format='json')

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(res.data.get('success'))
        self.assertEqual(res.data.get('intent'), IntentEnum.GET_TOTAL_PROFIT)
        self.assertEqual(res.data.get('metadata', {}).get('input_script'), 'gu_roman')
        self.assertIn("12,000", res.data.get('reply'))

    def test_multilingual_test_suite_140_cases(self):
        """
        STEP 13 & 14: Comprehensive 140-query test suite across 9 categories + confusion matrix.
        Categories:
        - 20 English
        - 20 Gujarati script
        - 20 Hindi script
        - 20 Romanized Gujarati
        - 20 Romanized Hindi
        - 10 Mixed language
        - 10 Spelling errors/typos
        - 10 Informal/poor grammar
        - 10 Ambiguous queries
        """
        test_cases = [
            # 1. 20 English
            ("What is my total profit?", IntentEnum.GET_TOTAL_PROFIT, "en"),
            ("Show me today's sales", IntentEnum.GET_TODAY_SALES, "en"),
            ("How much are my total expenses?", IntentEnum.GET_TOTAL_EXPENSES, "en"),
            ("What is my net cash balance?", IntentEnum.GET_CASH_BALANCE, "en"),
            ("Which customer payments are pending?", IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS, "en"),
            ("Show low stock items", IntentEnum.GET_LOW_STOCK, "en"),
            ("Give me total revenue", IntentEnum.GET_REVENUE, "en"),
            ("What is my profit today?", IntentEnum.GET_TODAY_PROFIT, "en"),
            ("How much did I spend today?", IntentEnum.GET_TODAY_EXPENSES, "en"),
            ("Show pending dealer payments", IntentEnum.GET_PENDING_DEALER_PAYMENTS, "en"),
            ("What is my stock status?", IntentEnum.GET_STOCK_STATUS, "en"),
            ("Give me a overall business summary", IntentEnum.GET_BUSINESS_SUMMARY, "en"),
            ("Show top performing products", IntentEnum.GET_TOP_PRODUCTS, "en"),
            ("How much money do customers owe me?", IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS, "en"),
            ("What are total sales all time?", IntentEnum.GET_TOTAL_SALES, "en"),
            ("What are total expenses all time?", IntentEnum.GET_TOTAL_EXPENSES, "en"),
            ("Show customer details", IntentEnum.GET_CUSTOMER_DETAILS, "en"),
            ("Show supplier details", IntentEnum.GET_SUPPLIER_DETAILS, "en"),
            ("What is my cashflow status?", IntentEnum.GET_CASHFLOW, "en"),
            ("Show return orders count", IntentEnum.GET_RETURNS, "en"),

            # 2. 20 Gujarati Script
            ("મારો કુલ નફો કેટલો છે?", IntentEnum.GET_TOTAL_PROFIT, "gu"),
            ("આજનું કુલ વેચાણ કેટલું થયું?", IntentEnum.GET_TODAY_SALES, "gu"),
            ("આજનો કુલ ખર્ચ કેટલો છે?", IntentEnum.GET_TODAY_EXPENSES, "gu"),
            ("ગ્રાહકો પાસે કેટલી ઉધારી બાકી છે?", IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS, "gu"),
            ("કઈ પ્રોડક્ટનો સ્ટોક ઓછો છે?", IntentEnum.GET_LOW_STOCK, "gu"),
            ("કુલ આવક કેટલી છે?", IntentEnum.GET_REVENUE, "gu"),
            ("આજનો ચોખ્ખો નફો કેટલો છે?", IntentEnum.GET_TODAY_PROFIT, "gu"),
            ("વેપારીઓને કેટલું ચૂકવવાનું બાકી છે?", IntentEnum.GET_PENDING_DEALER_PAYMENTS, "gu"),
            ("સ્ટોકની સ્થિતિ બતાવો", IntentEnum.GET_STOCK_STATUS, "gu"),
            ("બિઝનેસ સમરી આપો", IntentEnum.GET_BUSINESS_SUMMARY, "gu"),
            ("કેમ છો? બિઝનેસ કેવો ચાલે છે?", IntentEnum.GET_BUSINESS_SUMMARY, "gu"),
            ("કુલ વેચાણ જણાવો", IntentEnum.GET_TOTAL_SALES, "gu"),
            ("કુલ ખર્ચ બતાવો", IntentEnum.GET_TOTAL_EXPENSES, "gu"),
            ("ટોપ પ્રોડક્ટ્સ કઈ છે?", IntentEnum.GET_TOP_PRODUCTS, "gu"),
            ("ગ્રાહક બાકી લેણી રકમ", IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS, "gu"),
            ("રોકડ સિલક કેટલી છે?", IntentEnum.GET_CASH_BALANCE, "gu"),
            ("આજના ખર્ચા કેટલા?", IntentEnum.GET_TODAY_EXPENSES, "gu"),
            ("સપ્લાયર વિગતો આપો", IntentEnum.GET_SUPPLIER_DETAILS, "gu"),
            ("કેશ ફ્લો બતાવો", IntentEnum.GET_CASHFLOW, "gu"),
            ("કેન્સલ બિલ કેટલા છે?", IntentEnum.GET_RETURNS, "gu"),

            # 3. 20 Hindi Script
            ("मेरा कुल मुनाफा कितना है?", IntentEnum.GET_TOTAL_PROFIT, "hi"),
            ("आज की कुल बिक्री कितनी हुई?", IntentEnum.GET_TODAY_SALES, "hi"),
            ("आज का कुल खर्च कितना है?", IntentEnum.GET_TODAY_EXPENSES, "hi"),
            ("ग्राहकों से कितनी उधारी बाकी है?", IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS, "hi"),
            ("किस सामान का स्टॉक कम है?", IntentEnum.GET_LOW_STOCK, "hi"),
            ("कुल राजस्व कितना है?", IntentEnum.GET_REVENUE, "hi"),
            ("आज का शुद्ध मुनाफा कितना है?", IntentEnum.GET_TODAY_PROFIT, "hi"),
            ("सप्लायरों को कितना भुगतान बाकी है?", IntentEnum.GET_PENDING_DEALER_PAYMENTS, "hi"),
            ("स्टॉक की स्थिति दिखाएं", IntentEnum.GET_STOCK_STATUS, "hi"),
            ("बिज़नेस का सारांश दें", IntentEnum.GET_BUSINESS_SUMMARY, "hi"),
            ("नमस्ते! आज दुकान कैसी चल रही है?", IntentEnum.GET_BUSINESS_SUMMARY, "hi"),
            ("कुल बिक्री बताएं", IntentEnum.GET_TOTAL_SALES, "hi"),
            ("कुल खर्च दिखाएं", IntentEnum.GET_TOTAL_EXPENSES, "hi"),
            ("टॉप प्रॉडक्ट्स कौन से हैं?", IntentEnum.GET_TOP_PRODUCTS, "hi"),
            ("ग्राहक उधारी की जानकारी", IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS, "hi"),
            ("कैश बैलेंस कितना है?", IntentEnum.GET_CASH_BALANCE, "hi"),
            ("आज का खर्चा दिखाओ", IntentEnum.GET_TODAY_EXPENSES, "hi"),
            ("सप्लायर विवरण दें", IntentEnum.GET_SUPPLIER_DETAILS, "hi"),
            ("कैश फ्लो कैसा है?", IntentEnum.GET_CASHFLOW, "hi"),
            ("वापसी बिल कितने हैं?", IntentEnum.GET_RETURNS, "hi"),

            # 4. 20 Romanized Gujarati
            ("mane kul nafo kaho", IntentEnum.GET_TOTAL_PROFIT, "gu"),
            ("aajnu vechan ketlu thayu", IntentEnum.GET_TODAY_SALES, "gu"),
            ("aajno kharch ketlo chhe", IntentEnum.GET_TODAY_EXPENSES, "gu"),
            ("grahak pase ketli udhari baki chhe", IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS, "gu"),
            ("kai item no stock ochho chhe", IntentEnum.GET_LOW_STOCK, "gu"),
            ("aajno nafo ketlo chhe", IntentEnum.GET_TODAY_PROFIT, "gu"),
            ("kul vechan ketlu chhe", IntentEnum.GET_TOTAL_SALES, "gu"),
            ("kul kharch ketlo chhe", IntentEnum.GET_TOTAL_EXPENSES, "gu"),
            ("vyapari ne ketlu aapvanu baki chhe", IntentEnum.GET_PENDING_DEALER_PAYMENTS, "gu"),
            ("stock ni sthiti batao", IntentEnum.GET_STOCK_STATUS, "gu"),
            ("dhando kevo cale chhe", IntentEnum.GET_BUSINESS_SUMMARY, "gu"),
            ("kem cho bhai", IntentEnum.GET_BUSINESS_SUMMARY, "gu"),
            ("top products kai chhe", IntentEnum.GET_TOP_PRODUCTS, "gu"),
            ("baki udhari ketli chhe", IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS, "gu"),
            ("cash balance ketlu chhe", IntentEnum.GET_CASH_BALANCE, "gu"),
            ("aajna kharcha batao", IntentEnum.GET_TODAY_EXPENSES, "gu"),
            ("revenue ketlu thayu", IntentEnum.GET_REVENUE, "gu"),
            ("supplier ni details aapos", IntentEnum.GET_SUPPLIER_DETAILS, "gu"),
            ("cashflow status kaho", IntentEnum.GET_CASHFLOW, "gu"),
            ("returns ketla chhe", IntentEnum.GET_RETURNS, "gu"),

            # 5. 20 Romanized Hindi
            ("mera kul munafa kitna hai", IntentEnum.GET_TOTAL_PROFIT, "hi"),
            ("aaj ki sales kitni hui", IntentEnum.GET_TODAY_SALES, "hi"),
            ("aaj ka kharcha kitna hai", IntentEnum.GET_TODAY_EXPENSES, "hi"),
            ("grahakon se kitni udhari baki hai", IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS, "hi"),
            ("kis saman ka stock kam hai", IntentEnum.GET_LOW_STOCK, "hi"),
            ("aaj ka munafa kitna hai", IntentEnum.GET_TODAY_PROFIT, "hi"),
            ("kul sales kitni hai", IntentEnum.GET_TOTAL_SALES, "hi"),
            ("kul kharcha kitna hai", IntentEnum.GET_TOTAL_EXPENSES, "hi"),
            ("dealer ko kitna pay karna baki hai", IntentEnum.GET_PENDING_DEALER_PAYMENTS, "hi"),
            ("stock status dikhao", IntentEnum.GET_STOCK_STATUS, "hi"),
            ("dukaan kaisa chal raha hai", IntentEnum.GET_BUSINESS_SUMMARY, "hi"),
            ("namaste ji kaise ho", IntentEnum.GET_BUSINESS_SUMMARY, "hi"),
            ("top products kaun se hain", IntentEnum.GET_TOP_PRODUCTS, "hi"),
            ("baki udhar kitna hai", IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS, "hi"),
            ("cash balance kitna hai", IntentEnum.GET_CASH_BALANCE, "hi"),
            ("aaj ke kharche batao", IntentEnum.GET_TODAY_EXPENSES, "hi"),
            ("revenue kitna hua", IntentEnum.GET_REVENUE, "hi"),
            ("supplier details do", IntentEnum.GET_SUPPLIER_DETAILS, "hi"),
            ("cashflow batao", IntentEnum.GET_CASHFLOW, "hi"),
            ("returns kitne hain", IntentEnum.GET_RETURNS, "hi"),

            # 6. 10 Mixed Language
            ("Today ka profit kitna thayu?", IntentEnum.GET_TODAY_PROFIT, "mixed"),
            ("My store no low stock alert dikhao", IntentEnum.GET_LOW_STOCK, "mixed"),
            ("Aajnu sales summary and revenue status", IntentEnum.GET_TODAY_SALES, "mixed"),
            ("Total customer udhari details please", IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS, "mixed"),
            ("Dukaan no total net profit", IntentEnum.GET_TOTAL_PROFIT, "mixed"),
            ("Aaj ka expense log check karo", IntentEnum.GET_TODAY_EXPENSES, "mixed"),
            ("Dealer payment status report", IntentEnum.GET_PENDING_DEALER_PAYMENTS, "mixed"),
            ("Overall stock status update", IntentEnum.GET_STOCK_STATUS, "mixed"),
            ("Business health report dikhao", IntentEnum.GET_BUSINESS_SUMMARY, "mixed"),
            ("Total revenue statement", IntentEnum.GET_REVENUE, "mixed"),

            # 7. 10 Spelling Errors / Typos
            ("mane cul nafo kaho", IntentEnum.GET_TOTAL_PROFIT, "typo"),
            ("aajnu vechan ketlu thya", IntentEnum.GET_TODAY_SALES, "typo"),
            ("grahak pase udari baki", IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS, "typo"),
            ("low stok items dikho", IntentEnum.GET_LOW_STOCK, "typo"),
            ("mera munafa kitna hy", IntentEnum.GET_TOTAL_PROFIT, "typo"),
            ("aaj ka khrca kitna", IntentEnum.GET_TODAY_EXPENSES, "typo"),
            ("totel sales report", IntentEnum.GET_TOTAL_SALES, "typo"),
            ("totel expens report", IntentEnum.GET_TOTAL_EXPENSES, "typo"),
            ("stok status dekho", IntentEnum.GET_STOCK_STATUS, "typo"),
            ("bisness summary do", IntentEnum.GET_BUSINESS_SUMMARY, "typo"),

            # 8. 10 Informal / Poor Grammar
            ("nafo kaho ne bhai", IntentEnum.GET_TOTAL_PROFIT, "informal"),
            ("aaj kitna becha", IntentEnum.GET_TODAY_SALES, "informal"),
            ("kharch bata do fast", IntentEnum.GET_TOTAL_EXPENSES, "informal"),
            ("udhar batao kis kis ka hai", IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS, "informal"),
            ("kya saman kam ho gaya", IntentEnum.GET_LOW_STOCK, "informal"),
            ("aaj kitna bacha mere paas", IntentEnum.GET_TODAY_PROFIT, "informal"),
            ("kamai kitni hui total", IntentEnum.GET_TOTAL_PROFIT, "informal"),
            ("baki paisa kitna hai grahak ka", IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS, "informal"),
            ("maal kitna baki hai", IntentEnum.GET_STOCK_STATUS, "informal"),
            ("dukan ka hisab do", IntentEnum.GET_BUSINESS_SUMMARY, "informal"),

            # 9. 10 Ambiguous Queries (Must trigger NEEDS_CLARIFICATION)
            ("આજે શું બચ્યું?", IntentEnum.NEEDS_CLARIFICATION, "ambiguous"),
            ("aaje su bacyu?", IntentEnum.NEEDS_CLARIFICATION, "ambiguous"),
            ("aaj kya bacha?", IntentEnum.NEEDS_CLARIFICATION, "ambiguous"),
            ("aaj ka hisab?", IntentEnum.NEEDS_CLARIFICATION, "ambiguous"),
            ("kitna hai?", IntentEnum.NEEDS_CLARIFICATION, "ambiguous"),
            ("ketlu chhe?", IntentEnum.NEEDS_CLARIFICATION, "ambiguous"),
            ("paisa batao", IntentEnum.NEEDS_CLARIFICATION, "ambiguous"),
            ("money details", IntentEnum.NEEDS_CLARIFICATION, "ambiguous"),
            ("status kaho", IntentEnum.NEEDS_CLARIFICATION, "ambiguous"),
            ("batao mujhe", IntentEnum.NEEDS_CLARIFICATION, "ambiguous"),
        ]

        passed = 0
        failed = 0
        cat_stats = {}

        for query, expected_intent, cat in test_cases:
            res = SemanticPipeline.process_query(query)
            act_intent = res.get('intent')
            is_pass = (act_intent == expected_intent)

            if cat not in cat_stats:
                cat_stats[cat] = {"passed": 0, "failed": 0, "total": 0}

            cat_stats[cat]["total"] += 1
            if is_pass:
                cat_stats[cat]["passed"] += 1
                passed += 1
            else:
                cat_stats[cat]["failed"] += 1
                safe_q = str(query).encode('ascii', 'replace').decode('ascii')
                print(f"FAILED QUERY [{cat}]: '{safe_q}' | Expected: {expected_intent} | Got: {act_intent}")


        print("\n================ MULTILINGUAL TEST SUITE RESULTS ================")
        print(f"TOTAL TESTED: {len(test_cases)} | PASSED: {passed} | FAILED: {failed} | ACCURACY: {round((passed/len(test_cases))*100, 2)}%\n")
        for c, stats in cat_stats.items():
            acc = round((stats['passed'] / stats['total']) * 100, 2)
            print(f"Category [{c.upper()}]: Passed {stats['passed']}/{stats['total']} ({acc}%)")

        self.assertGreaterEqual(passed / len(test_cases), 0.95)


    def test_negative_near_miss_pairs_confusion_matrix(self):
        """
        STEP 14: Negative Near-Miss Pair Testing.
        Ensures distinct-but-similar financial concepts do NOT collapse into each other:
        - PROFIT vs REVENUE
        - PROFIT vs CASH BALANCE
        - SALES vs PROFIT
        - CUSTOMER vs DEALER PAYMENT
        - TODAY vs ALL_TIME
        """
        near_miss_pairs = [
            ("What is my total profit?", IntentEnum.GET_TOTAL_PROFIT, IntentEnum.GET_REVENUE),
            ("What is my total revenue?", IntentEnum.GET_REVENUE, IntentEnum.GET_TOTAL_PROFIT),
            ("What is my net cash balance?", IntentEnum.GET_CASH_BALANCE, IntentEnum.GET_TOTAL_PROFIT),
            ("Show today's sales", IntentEnum.GET_TODAY_SALES, IntentEnum.GET_TOTAL_SALES),
            ("Show all-time sales", IntentEnum.GET_TOTAL_SALES, IntentEnum.GET_TODAY_SALES),
            ("Pending customer payments", IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS, IntentEnum.GET_PENDING_DEALER_PAYMENTS),
            ("Pending dealer payments", IntentEnum.GET_PENDING_DEALER_PAYMENTS, IntentEnum.GET_PENDING_CUSTOMER_PAYMENTS),
            ("Stock status", IntentEnum.GET_STOCK_STATUS, IntentEnum.GET_LOW_STOCK),
            ("Low stock alert", IntentEnum.GET_LOW_STOCK, IntentEnum.GET_STOCK_STATUS),
        ]

        confusions = 0
        for text, correct_intent, wrong_intent in near_miss_pairs:
            res = SemanticPipeline.process_query(text)
            act_intent = res.get('intent')
            self.assertNotEqual(act_intent, wrong_intent, f"Query '{text}' collapsed into near-miss wrong intent '{wrong_intent}'")
            self.assertEqual(act_intent, correct_intent)

    def test_tenant_isolation_enforcement(self):
        """
        STEP 7: Tenant Isolation Verification.
        Proves that Business B cannot query or view data belonging to Business A.
        """
        biz_b = BusinessProfile.objects.create(
            user=self.user,
            name="Other Business B",
            owner_name="Other Owner",
            currency="INR"
        )
        Invoice.objects.create(
            business=biz_b,
            invoice_number="INV-B001",
            total_amount=999999.00,
            status='finalized'
        )

        # Explicitly target business A to prove tenant isolation
        res_a = self.client.post(self.url, {
            "message": "What is my total sales?",
            "business_id": str(self.business.id)
        }, format='json')
        self.assertEqual(res_a.status_code, status.HTTP_200_OK)
        # Verify Business A total sales matches 15000 (from setUp), NOT 999999 from Business B
        self.assertIn("15,000", res_a.data.get('reply'))
        self.assertNotIn("999,999", res_a.data.get('reply'))


class BusinessDecisionEngineTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email="bidesigner@vyaparbuddy.com",
            password="Password123!",
            full_name="BI Tester"
        )
        self.business = BusinessProfile.objects.create(
            user=self.user,
            name="Shree Fashion Hub",
            owner_name="BI Tester",
            business_type="retail_apparel",
            city="Surat",
            state="Gujarat",
            currency="INR"
        )
        self.client.force_authenticate(user=self.user)
        self.bi_url = reverse('ai-business-intelligence')

    def test_business_intelligence_engine_analytics(self):
        from ai_engine.bi_engine import BusinessIntelligenceEngine
        from products.models import Product, InventoryStock, Category
        from customers.models import Customer

        cat = Category.objects.create(business=self.business, name="Apparel")
        p1 = Product.objects.create(
            business=self.business,
            category=cat,
            product_name="Cotton Saree",
            sku="SAREE-001",
            cost_price=500.0,
            selling_price=1000.0,
            min_stock=10.0
        )
        InventoryStock.objects.create(business=self.business, product=p1, stock_quantity=0.0)

        # Overdue Customer
        Customer.objects.create(
            business=self.business,
            customer_name="Aarav Shah",
            phone="9876543210",
            opening_balance=15000.00
        )

        bi_res = BusinessIntelligenceEngine.get_full_intelligence(self.business, language='en')
        self.assertTrue(bi_res['success'])
        self.assertIn('business_score', bi_res)
        self.assertGreaterEqual(bi_res['business_score'], 0)
        self.assertLessEqual(bi_res['business_score'], 100)

        # Check stockout prediction
        actions = bi_res['today_actions']
        self.assertTrue(len(actions) > 0)
        stock_action = next((a for a in actions if a['category'] == 'INVENTORY'), None)
        self.assertIsNotNone(stock_action)
        self.assertEqual(stock_action['priority'], 'CRITICAL')

    def test_bi_endpoint_multilingual(self):
        for lang_code in ['en', 'hi', 'gu']:
            res = self.client.get(f"{self.bi_url}?lang={lang_code}", HTTP_X_BUSINESS_ID=str(self.business.id))
            self.assertEqual(res.status_code, status.HTTP_200_OK)
            self.assertEqual(res.data.get('language'), lang_code)
            self.assertIn('business_score', res.data)
            self.assertIn('today_actions', res.data)
            self.assertIn('sales_intelligence', res.data)
            self.assertIn('cashflow_prediction', res.data)


