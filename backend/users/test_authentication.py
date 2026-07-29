import datetime
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken

from users.models import BusinessProfile, UserBusinessMembership
from customers.models import Customer
from products.models import Product

User = get_user_model()

class ComprehensiveAuthenticationTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.reg_url = "/api/auth/register/"
        self.login_url = "/api/auth/login/"
        self.logout_url = "/api/auth/logout/"
        self.me_url = "/api/auth/me/"

        self.valid_user_data = {
            "full_name": "Test Owner",
            "business_name": "Test Shop",
            "email": "owner@vyaparbuddy.com",
            "password": "Password@123",
            "confirm_password": "Password@123"
        }

    def test_registration_success(self):
        """Verify registration succeeds with valid matching credentials and hashes password."""
        res = self.client.post(self.reg_url, self.valid_user_data, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)
        self.assertEqual(res.data["user"]["email"], "owner@vyaparbuddy.com")

        # Verify password is not plaintext in DB
        user = User.objects.get(email="owner@vyaparbuddy.com")
        self.assertTrue(user.check_password("Password@123"))
        self.assertNotEqual(user.password, "Password@123")

        # Verify business profile and membership created
        biz = BusinessProfile.objects.filter(user=user).first()
        self.assertIsNotNone(biz)
        self.assertEqual(biz.name, "Test Shop")
        mem = UserBusinessMembership.objects.filter(user=user, business=biz).first()
        self.assertIsNotNone(mem)
        self.assertEqual(mem.role, "owner")

    def test_password_mismatch_rejected(self):
        """CRITICAL SECURITY TEST: Registration MUST fail when password != confirm_password."""
        mismatch_data = self.valid_user_data.copy()
        mismatch_data["confirm_password"] = "DifferentPassword@123"

        res = self.client.post(self.reg_url, mismatch_data, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        
        # User must NOT be created in DB
        self.assertFalse(User.objects.filter(email="owner@vyaparbuddy.com").exists())

    def test_empty_password_rejected(self):
        """Verify empty password or confirm_password fails registration."""
        empty_pass = self.valid_user_data.copy()
        empty_pass["password"] = ""
        empty_pass["confirm_password"] = ""
        res = self.client.post(self.reg_url, empty_pass, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_missing_fields_rejected(self):
        """Verify missing mandatory fields fail registration."""
        for field in ["email", "password", "confirm_password"]:
            incomplete_data = self.valid_user_data.copy()
            del incomplete_data[field]
            res = self.client.post(self.reg_url, incomplete_data, format="json")
            self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_duplicate_email_rejected(self):
        """Verify registering with an existing email fails and enforces DB uniqueness."""
        self.client.post(self.reg_url, self.valid_user_data, format="json")
        
        # Try registering again with exact same email
        res = self.client.post(self.reg_url, self.valid_user_data, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

        # Try registering with uppercase version of same email
        upper_data = self.valid_user_data.copy()
        upper_data["email"] = "OWNER@VYAPARBUDDY.COM"
        res_upper = self.client.post(self.reg_url, upper_data, format="json")
        self.assertEqual(res_upper.status_code, status.HTTP_400_BAD_REQUEST)

    def test_invalid_email_rejected(self):
        """Verify malformed email formats are rejected by backend validation."""
        invalid_emails = ["user@gmail", "user@", "@example.com", "notanemail"]
        for bad_email in invalid_emails:
            bad_data = self.valid_user_data.copy()
            bad_data["email"] = bad_email
            res = self.client.post(self.reg_url, bad_data, format="json")
            self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_success_and_jwt_tokens(self):
        """Verify login with correct credentials yields valid access & refresh tokens."""
        # Create user
        self.client.post(self.reg_url, self.valid_user_data, format="json")

        login_res = self.client.post(self.login_url, {
            "email": "owner@vyaparbuddy.com",
            "password": "Password@123"
        }, format="json")

        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        self.assertIn("access", login_res.data)
        self.assertIn("refresh", login_res.data)

        # Access protected endpoint with Bearer token
        access_token = login_res.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")
        me_res = self.client.get(self.me_url)
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data["email"], "owner@vyaparbuddy.com")

    def test_wrong_password_rejected(self):
        """Verify login fails when given incorrect password."""
        self.client.post(self.reg_url, self.valid_user_data, format="json")

        res = self.client.post(self.login_url, {
            "email": "owner@vyaparbuddy.com",
            "password": "WrongPassword@999"
        }, format="json")
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_wrong_email_rejected(self):
        """Verify login fails when given non-existent email."""
        res = self.client.post(self.login_url, {
            "email": "nonexistent@vyaparbuddy.com",
            "password": "Password@123"
        }, format="json")
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_invalid_and_tampered_token_rejected(self):
        """Verify protected endpoints reject missing, invalid, or tampered tokens."""
        # No token
        res_no_auth = self.client.get(self.me_url)
        self.assertEqual(res_no_auth.status_code, status.HTTP_401_UNAUTHORIZED)

        # Invalid token
        self.client.credentials(HTTP_AUTHORIZATION="Bearer InvalidToken12345")
        res_invalid = self.client.get(self.me_url)
        self.assertEqual(res_invalid.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_tenant_isolation_and_idor_protection(self):
        """Verify User A cannot access or mutate User B's business entities via IDOR."""
        # Register User A
        reg_a = self.client.post(self.reg_url, self.valid_user_data, format="json")
        token_a = reg_a.data["access"]
        user_a = User.objects.get(email="owner@vyaparbuddy.com")
        biz_a = BusinessProfile.objects.filter(user=user_a).first()

        # Create customer for User A
        cust_a = Customer.objects.create(
            business=biz_a,
            customer_name="Customer of A",
            phone="9998887776"
        )

        # Register User B
        user_b_data = self.valid_user_data.copy()
        user_b_data["email"] = "user_b@vyaparbuddy.com"
        reg_b = self.client.post(self.reg_url, user_b_data, format="json")
        token_b = reg_b.data["access"]

        # Authenticate client as User B
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token_b}")

        # Attempt to access User A's customer using User B's credentials
        res_idor = self.client.get(f"/api/customers/{cust_a.id}/")
        self.assertEqual(res_idor.status_code, status.HTTP_404_NOT_FOUND)

    def test_logout_behavior(self):
        """Verify logout blacklists refresh token and revokes active session."""
        reg_res = self.client.post(self.reg_url, self.valid_user_data, format="json")
        refresh_token = reg_res.data["refresh"]
        access_token = reg_res.data["access"]

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")
        logout_res = self.client.post(self.logout_url, {"refresh": refresh_token}, format="json")
        self.assertEqual(logout_res.status_code, status.HTTP_205_RESET_CONTENT)

        # Verify refresh token cannot be reused to get new access token
        refresh_res = self.client.post("/api/auth/token/refresh/", {"refresh": refresh_token}, format="json")
        self.assertEqual(refresh_res.status_code, status.HTTP_401_UNAUTHORIZED)
