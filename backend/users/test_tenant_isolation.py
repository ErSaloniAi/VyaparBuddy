from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken
from decimal import Decimal

from users.models import User, BusinessProfile, UserBusinessMembership, Employee, SalaryPayment
from products.models import Category, Brand, Product
from customers.models import Customer
from suppliers.models import Supplier
from transactions.models import Invoice, Expense, DailyCashEntry

class TenantIsolationTestCase(APITestCase):
    def setUp(self):
        # 1. Create Business A + Owner A
        self.user_a = User.objects.create_user(
            email="owner_a@vyaparbuddy.com",
            password="password123",
            full_name="Owner A",
            business_name="Business A"
        )
        self.business_a = BusinessProfile.objects.create(
            user=self.user_a,
            name="Business A",
            owner_name="Owner A"
        )
        UserBusinessMembership.objects.create(
            user=self.user_a,
            business=self.business_a,
            role="owner"
        )

        # 2. Create Business B + Owner B
        self.user_b = User.objects.create_user(
            email="owner_b@vyaparbuddy.com",
            password="password123",
            full_name="Owner B",
            business_name="Business B"
        )
        self.business_b = BusinessProfile.objects.create(
            user=self.user_b,
            name="Business B",
            owner_name="Owner B"
        )
        UserBusinessMembership.objects.create(
            user=self.user_b,
            business=self.business_b,
            role="owner"
        )

        # 3. Create Tenant Scoped Entities for Business A
        self.cat_a = Category.objects.create(business=self.business_a, name="A Category")
        self.brand_a = Brand.objects.create(business=self.business_a, name="A Brand")
        self.prod_a = Product.objects.create(
            business=self.business_a,
            category=self.cat_a,
            brand=self.brand_a,
            product_name="Product A",
            sku="SKU-A",
            cost_price=Decimal("100.00"),
            selling_price=Decimal("150.00")
        )
        self.cust_a = Customer.objects.create(business=self.business_a, customer_name="Customer A", phone="9999999999")
        self.supp_a = Supplier.objects.create(business=self.business_a, supplier_name="Supplier A")
        self.inv_a = Invoice.objects.create(business=self.business_a, customer=self.cust_a, invoice_number="INV-A", total_amount=Decimal("150.00"))
        self.exp_a = Expense.objects.create(business=self.business_a, category="Rent", amount=Decimal("5000.00"))
        self.emp_a = Employee.objects.create(business=self.business_a, employee_name="Employee A")
        self.sal_a = SalaryPayment.objects.create(business=self.business_a, employee=self.emp_a, amount=Decimal("20000.00"))
        self.cash_a = DailyCashEntry.objects.create(business=self.business_a, entry_type="cash_in", amount=Decimal("1000.00"))

        # 4. Generate Auth Tokens for User B scoped to Business B
        self.token_b = RefreshToken.for_user(self.user_b)
        self.token_b["business_id"] = self.business_b.id
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token_b.access_token}')

    def test_cross_tenant_view_product_forbidden(self):
        url = reverse('product-detail', kwargs={'uuid': str(self.prod_a.uuid)})
        response = self.client.get(url)
        # Should return 404 because the viewset filters the queryset to Business B,
        # so Business A's product doesn't exist in the queryset.
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_cross_tenant_update_product_forbidden(self):
        url = reverse('product-detail', kwargs={'uuid': str(self.prod_a.uuid)})
        response = self.client.put(url, {
            "product_name": "Tampered Product Name",
            "sku": "SKU-A",
            "cost_price": "200.00",
            "selling_price": "250.00"
        })
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_cross_tenant_delete_product_forbidden(self):
        url = reverse('product-detail', kwargs={'uuid': str(self.prod_a.uuid)})
        response = self.client.delete(url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_cross_tenant_view_category_forbidden(self):
        url = reverse('category-detail', kwargs={'uuid': str(self.cat_a.uuid)})
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_cross_tenant_view_brand_forbidden(self):
        url = reverse('brand-detail', kwargs={'uuid': str(self.brand_a.uuid)})
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_cross_tenant_view_customer_forbidden(self):
        url = reverse('customer-detail', kwargs={'uuid': str(self.cust_a.uuid)})
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_cross_tenant_view_supplier_forbidden(self):
        url = reverse('supplier-detail', kwargs={'uuid': str(self.supp_a.uuid)})
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_cross_tenant_view_invoice_forbidden(self):
        url = reverse('invoice-detail', kwargs={'uuid': str(self.inv_a.uuid)})
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_cross_tenant_view_expense_forbidden(self):
        url = reverse('expense-detail', kwargs={'uuid': str(self.exp_a.uuid)})
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_cross_tenant_view_employee_forbidden(self):
        url = reverse('employee-detail', kwargs={'uuid': str(self.emp_a.uuid)})
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_serializer_tampering_validate_category_different_tenant(self):
        # Authenticate as User B, try to create a product in Business B,
        # but supply a category belonging to Business A!
        url = reverse('product-list')
        response = self.client.post(url, {
            "category": str(self.cat_a.uuid),  # Category belonging to Business A!
            "product_name": "New Product B",
            "sku": "SKU-B",
            "cost_price": "50.00",
            "selling_price": "80.00"
        })
        # Should return 400 Bad Request because Category validation fails (belongs to A, not B)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("Category does not belong to the active business.", str(response.data))

    def test_cross_tenant_view_salary_payment_forbidden(self):
        url = reverse('salarypayment-detail', kwargs={'uuid': str(self.sal_a.uuid)})
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_cross_tenant_view_daily_cash_entry_forbidden(self):
        url = reverse('dailycashentry-detail', kwargs={'uuid': str(self.cash_a.uuid)})
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_serializer_tampering_validate_employee_different_tenant(self):
        # Authenticate as User B, try to pay salary in Business B,
        # but supply an employee belonging to Business A!
        url = reverse('salarypayment-list')
        response = self.client.post(url, {
            "employee": str(self.emp_a.uuid),  # Employee belonging to Business A!
            "amount": "25000.00",
            "payment_mode": "bank"
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("Employee does not belong to the active business.", str(response.data))
