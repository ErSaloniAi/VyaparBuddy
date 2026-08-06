import uuid
from decimal import Decimal
from datetime import date
from django.test import TestCase
from django.utils import timezone
from users.models import User, BusinessProfile
from products.models import Product, Category, InventoryStock
from transactions.models import Invoice, InvoiceItem, Expense, PurchaseBill, CreditNote
from dashboard.services import DashboardService


class FinancialEngineMathTestCase(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="finance_owner@vyaparbuddy.com",
            password="testpassword123",
            full_name="Finance Auditor"
        )
        self.business = BusinessProfile.objects.create(
            user=self.user,
            name="Audit Store",
            owner_name="Finance Auditor"
        )
        self.category = Category.objects.create(
            business=self.business,
            name="Electronics"
        )
        self.product_a = Product.objects.create(
            business=self.business,
            product_name="Laptop Pro",
            cost_price=Decimal('40000.00'),
            selling_price=Decimal('50000.00'),
            category=self.category
        )
        InventoryStock.objects.create(
            business=self.business,
            product=self.product_a,
            stock_quantity=Decimal('10.00')
        )

    def test_revenue_and_profit_math(self):
        today = timezone.localdate()
        
        # 1. Create Invoice 1: Total 50,000 (COGS 40,000)
        inv = Invoice.objects.create(
            business=self.business,
            invoice_number="INV-001",
            date=today,
            total_amount=Decimal('50000.00'),
            discount=Decimal('2000.00'),
            payment_status="paid",
            payment_mode="cash"
        )
        InvoiceItem.objects.create(
            business=self.business,
            invoice=inv,
            product=self.product_a,
            qty=Decimal('1.00'),
            selling_price=Decimal('50000.00')
        )

        # 2. Create Expense: 3,000
        Expense.objects.create(
            business=self.business,
            category="Utilities",
            amount=Decimal('3000.00'),
            date=today,
            payment_mode="cash"
        )

        stats = DashboardService.get_today_kpis(self.business)

        # Revenue = Gross (50,000) - Discount (2,000) = 48,000
        self.assertEqual(stats["revenue_today"], 48000.0)
        self.assertEqual(stats["revenue_this_month"], 48000.0)
        
        # COGS = 1 * 40,000 = 40,000
        self.assertEqual(stats["cogs_today"], 40000.0)

        # Net Profit = Revenue (48,000) - COGS (40,000) - Expenses (3,000) = 5,000
        self.assertEqual(stats["net_profit"], 5000.0)

        # Cash Balance = Opening (0) + Cash Sales (50,000) - Cash Expense (3,000) = 47,000
        self.assertEqual(stats["cash_balance"], 47000.0)
        self.assertEqual(stats["bank_balance"], 0.0)
        self.assertEqual(stats["total_liquidity"], 47000.0)

        # Business Health Score must be >= 80 for profitable business with strong liquidity
        self.assertGreaterEqual(stats["business_health_score"], 80)
