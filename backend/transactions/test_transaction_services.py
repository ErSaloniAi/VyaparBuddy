import threading
from decimal import Decimal
from unittest.mock import patch
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITransactionTestCase
from rest_framework_simplejwt.tokens import RefreshToken

from users.models import User, BusinessProfile, UserBusinessMembership
from products.models import Category, Product, InventoryStock
from customers.models import Customer
from suppliers.models import Supplier
from transactions.models import Invoice, InvoiceItem, PurchaseBill, PurchaseItem, StockMovement, PaymentLog, IdempotencyRecord
from transactions.services import SalesService, PurchaseService
from transactions.exceptions import InsufficientStockError, ProductNotFoundError
from audit.models import AuditLog


class TransactionServicesTestCase(APITransactionTestCase):
    def setUp(self):
        # 1. Setup User and Business Profile
        self.user = User.objects.create_user(
            email="testowner@vyaparbuddy.com",
            full_name="Test Owner",
            password="testpassword123"
        )
        self.business = BusinessProfile.objects.create(
            user=self.user,
            name="Test Biz",
            owner_name="Test Owner"
        )
        # Establish membership
        UserBusinessMembership.objects.create(
            user=self.user,
            business=self.business,
            role="owner"
        )

        # 2. Setup Category, Products and Stock
        self.cat_a = Category.objects.create(business=self.business, name="Electronics")
        self.prod_a = Product.objects.create(
            business=self.business,
            category=self.cat_a,
            product_name="Gadget A",
            sku="SKU-A",
            cost_price=Decimal("80.00"),
            selling_price=Decimal("120.00")
        )
        self.stock_a = InventoryStock.objects.create(
            business=self.business,
            product=self.prod_a,
            stock_quantity=Decimal("10.000")
        )

        # 3. Setup Customer and Supplier
        self.cust_a = Customer.objects.create(
            business=self.business,
            customer_name="Customer A",
            phone="9999988888",
            opening_balance=Decimal("0.00")
        )
        self.supp_a = Supplier.objects.create(
            business=self.business,
            supplier_name="Supplier A",
            phone="8888877777",
            opening_balance=Decimal("0.00")
        )

        # 4. Generate SimpleJWT Authentication
        self.token = RefreshToken.for_user(self.user)
        self.token["business_id"] = str(self.business.id)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token.access_token}")

    def test_sales_service_create_invoice_success(self):
        invoice_data = {
            "customer": self.cust_a,
            "total_amount": Decimal("120.00"),
            "discount": Decimal("10.00"),
            "tax_amount": Decimal("19.80"),
            "payment_status": "unpaid",
            "payment_mode": "cash",
        }
        items_data = [
            {
                "product": self.prod_a,
                "qty": Decimal("1.000"),
                "selling_price": Decimal("120.00"),
                "discount": Decimal("10.00"),
                "tax_rate": Decimal("18.00"),
            }
        ]

        invoice = SalesService.create_invoice(
            business=self.business,
            invoice_data=invoice_data,
            items_data=items_data,
            user=self.user
        )

        self.assertEqual(invoice.status, "finalized")
        self.assertEqual(invoice.invoice_number.startswith("INV/"), True)

        # Verify stock decremented
        self.stock_a.refresh_from_db()
        self.assertEqual(self.stock_a.stock_quantity, Decimal("9.000"))

        # Verify Customer dues updated
        self.cust_a.refresh_from_db()
        self.assertEqual(self.cust_a.opening_balance, Decimal("120.00"))

        # Verify StockMovement written
        self.assertEqual(StockMovement.objects.filter(product=self.prod_a, qty_changed=-1).exists(), True)

        # Verify AuditLog written
        self.assertEqual(AuditLog.objects.filter(business=self.business, action="CREATE_INVOICE").exists(), True)

    @patch("audit.models.AuditLog.objects.create")
    def test_sales_service_failure_injection_rolls_back(self, mock_audit_create):
        # Inject failure at the AuditLog step
        mock_audit_create.side_effect = ValueError("Simulated logging failure")

        invoice_data = {
            "customer": self.cust_a,
            "total_amount": Decimal("120.00"),
            "discount": Decimal("10.00"),
            "tax_amount": Decimal("19.80"),
            "payment_status": "unpaid",
            "payment_mode": "cash",
        }
        items_data = [
            {
                "product": self.prod_a,
                "qty": Decimal("1.000"),
                "selling_price": Decimal("120.00"),
                "discount": Decimal("10.00"),
                "tax_rate": Decimal("18.00"),
            }
        ]

        with self.assertRaises(ValueError):
            SalesService.create_invoice(
                business=self.business,
                invoice_data=invoice_data,
                items_data=items_data,
                user=self.user
            )

        # Assert Rollbacks:
        # 1. Invoice is not created
        self.assertEqual(Invoice.objects.count(), 0)
        # 2. Stock quantity is unchanged (remains 10)
        self.stock_a.refresh_from_db()
        self.assertEqual(self.stock_a.stock_quantity, Decimal("10.000"))
        # 3. Customer outstanding balance remains unchanged
        self.cust_a.refresh_from_db()
        self.assertEqual(self.cust_a.opening_balance, Decimal("0.00"))
        # 4. StockMovement is not written
        self.assertEqual(StockMovement.objects.count(), 0)

    @patch("audit.models.AuditLog.objects.create")
    def test_purchase_service_failure_injection_rolls_back(self, mock_audit_create):
        # Inject failure at the AuditLog step
        mock_audit_create.side_effect = ValueError("Simulated logging failure")

        bill_data = {
            "supplier": self.supp_a,
            "total_amount": Decimal("80.00"),
            "tax_amount": Decimal("14.40"),
            "payment_status": "unpaid",
            "payment_mode": "cash",
        }
        items_data = [
            {
                "product": self.prod_a,
                "qty": Decimal("5.000"),
                "cost_price": Decimal("80.00"),
                "tax_rate": Decimal("18.00"),
            }
        ]

        with self.assertRaises(ValueError):
            PurchaseService.create_bill(
                business=self.business,
                bill_data=bill_data,
                items_data=items_data,
                user=self.user
            )

        # Assert Rollbacks:
        # 1. PurchaseBill is not created
        self.assertEqual(PurchaseBill.objects.count(), 0)
        # 2. Stock quantity is unchanged (remains 10)
        self.stock_a.refresh_from_db()
        self.assertEqual(self.stock_a.stock_quantity, Decimal("10.000"))
        # 3. Supplier outstanding balance remains unchanged
        self.supp_a.refresh_from_db()
        self.assertEqual(self.supp_a.opening_balance, Decimal("0.00"))
        # 4. StockMovement is not written
        self.assertEqual(StockMovement.objects.count(), 0)

    def test_api_view_idempotency(self):
        # Mock payload for creating sale invoice via API
        url = reverse("invoice-list")
        payload = {
            "customer": str(self.cust_a.uuid),
            "total_amount": "120.00",
            "discount": "0.00",
            "tax_amount": "21.60",
            "payment_status": "unpaid",
            "payment_mode": "cash",
            "items": [
                {
                    "product": str(self.prod_a.uuid),
                    "qty": "2.000",
                    "selling_price": "120.00",
                    "discount": "0.00",
                    "tax_rate": "18.00"
                }
            ]
        }

        # Send first request with idempotency key
        idem_key = "11111111-2222-3333-4444-555555555555"
        response1 = self.client.post(url, payload, format="json", HTTP_IDEMPOTENCY_KEY=idem_key)
        self.assertEqual(response1.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Invoice.objects.count(), 1)
        invoice1_uuid = response1.data["uuid"]

        # Send duplicate request with identical idempotency key
        response2 = self.client.post(url, payload, format="json", HTTP_IDEMPOTENCY_KEY=idem_key)
        self.assertEqual(response2.status_code, status.HTTP_201_CREATED)
        # Assert same UUID is returned (the cached result)
        self.assertEqual(response2.data["uuid"], invoice1_uuid)
        # Verify no duplicate database entry is created (count is still 1)
        self.assertEqual(Invoice.objects.count(), 1)

    def test_concurrency_simultaneous_sales(self):
        # Set stock of product A to exactly 1
        stock = InventoryStock.objects.get(product=self.prod_a)
        stock.stock_quantity = Decimal("1.000")
        stock.save()

        results = []
        exceptions = []

        def perform_sale():
            from django.db import connection
            connection.close() # forces new connection in this thread
            try:
                invoice_data = {
                    "customer": self.cust_a,
                    "total_amount": Decimal("120.00"),
                    "discount": Decimal("0.00"),
                    "tax_amount": Decimal("21.60"),
                    "payment_status": "unpaid",
                    "payment_mode": "cash",
                }
                items_data = [
                    {
                        "product": self.prod_a,
                        "qty": Decimal("1.000"),
                        "selling_price": Decimal("120.00"),
                        "discount": Decimal("0.00"),
                        "tax_rate": Decimal("18.00"),
                    }
                ]
                inv = SalesService.create_invoice(self.business, invoice_data, items_data, user=self.user)
                results.append(inv)
            except Exception as e:
                import traceback
                print("CONCURRENCY EXCEPTION:", e)
                traceback.print_exc()
                exceptions.append(e)

        # Run both threads
        t1 = threading.Thread(target=perform_sale)
        t2 = threading.Thread(target=perform_sale)

        t1.start()
        t2.start()

        t1.join()
        t2.join()

        # Assertions:
        # Exactly one should succeed
        self.assertEqual(len(results), 1)
        # Exactly one should fail
        self.assertEqual(len(exceptions), 1)
        # The failure exception should be InsufficientStockError
        self.assertIsInstance(exceptions[0], InsufficientStockError)
        # Remaining stock should be 0
        stock.refresh_from_db()
        self.assertEqual(stock.stock_quantity, Decimal("0.000"))
