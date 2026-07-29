from __future__ import annotations
import uuid
import datetime
from django.db import models
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin, BaseUserManager

class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class TenantScopedManager(models.Manager):
    def for_business(self, business):
        return self.get_queryset().filter(business=business)


class TenantScopedModel(models.Model):
    business = models.ForeignKey('users.BusinessProfile', on_delete=models.CASCADE, db_index=True)
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    objects = TenantScopedManager()

    class Meta:
        abstract = True


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("Email is required")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin, TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=200, blank=True)
    business_name = models.CharField(max_length=200, blank=True)
    is_staff = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    objects = UserManager()

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.email


class BusinessProfile(TimeStampedModel):
    BUSINESS_TYPES = [
        ("retail_apparel", "Retail — Apparel & Textiles"),
        ("retail_grocery", "Retail — Grocery & FMCG"),
        ("retail_electronics", "Retail — Electronics"),
        ("retail_furniture", "Retail — Furniture & Home"),
        ("wholesale", "Wholesale / Distribution"),
        ("manufacturing", "Manufacturing"),
        ("services", "Services"),
        ("other", "Other"),
    ]

    GST_FILING_FREQ = [
        ("monthly", "Monthly"),
        ("quarterly", "Quarterly"),
        ("not_registered", "Not GST Registered"),
    ]

    # One User can own/create multiple Business profiles
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="business_profiles",
    )
    business_id = models.UUIDField(
        default=uuid.uuid4,
        editable=False,
        unique=True,
    )
    name = models.CharField(max_length=200)
    owner_name = models.CharField(max_length=150)
    business_type = models.CharField(
        max_length=30,
        choices=BUSINESS_TYPES,
        default="retail_apparel",
    )
    phone = models.CharField(max_length=10, blank=True)
    alternate_phone = models.CharField(max_length=10, blank=True)
    email = models.EmailField(blank=True)
    website = models.URLField(blank=True)
    address = models.TextField(blank=True)
    city = models.CharField(max_length=100, blank=True)
    district = models.CharField(max_length=100, blank=True)
    state = models.CharField(max_length=100, default="Gujarat")
    pin_code = models.CharField(max_length=6, blank=True)
    gstin = models.CharField(max_length=15, blank=True)
    pan_number = models.CharField(max_length=10, blank=True)
    gst_filing_freq = models.CharField(
        max_length=20,
        choices=GST_FILING_FREQ,
        default="quarterly",
    )
    established_date = models.DateField(null=True, blank=True)
    logo = models.ImageField(upload_to="business/logos/", null=True, blank=True)
    currency = models.CharField(max_length=3, default="INR")
    timezone_pref = models.CharField(max_length=50, default="Asia/Kolkata")
    language = models.CharField(max_length=10, default="en")
    setup_completed = models.BooleanField(default=False)


    # Schedule & Notification settings
    daily_reminder_enabled = models.BooleanField(default=True)
    first_reminder_time = models.TimeField(default=datetime.time(19, 0))
    follow_up_reminder_time = models.TimeField(default=datetime.time(20, 0))
    daily_report_time = models.TimeField(default=datetime.time(21, 0))
    daily_report_enabled = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name

    @property
    def is_gst_registered(self):
        return bool(self.gstin)


class UserBusinessMembership(TimeStampedModel):
    ROLE_CHOICES = [
        ('owner', 'Owner'),
        ('staff', 'Staff'),
        ('accountant', 'Accountant'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="memberships")
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="memberships")
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='staff')

    class Meta:
        unique_together = ("user", "business")

    def __str__(self):
        return f"{self.user.email} - {self.business.name} ({self.role})"


class Employee(TenantScopedModel):
    employee_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=20, blank=True)

    class Meta:
        ordering = ["employee_name"]

    def __str__(self):
        return self.employee_name


class EmployeeLog(models.Model):
    ATTENDANCE_CHOICES = [
        ('Present', 'Present'),
        ('Absent', 'Absent'),
        ('Leave', 'Leave'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="employee_logs")
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="logs")
    date = models.DateField(auto_now_add=True, db_index=True)
    attendance = models.CharField(max_length=20, choices=ATTENDANCE_CHOICES)
    salary_paid = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    incentives = models.DecimalField(max_digits=15, decimal_places=4, default=0.0000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date"]


class SalaryPayment(TenantScopedModel):
    PAYMENT_MODE_CHOICES = [
        ('cash', 'Cash'),
        ('upi', 'UPI / QR'),
        ('bank', 'Bank Transfer'),
    ]

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name="salary_payments")
    payment_date = models.DateField(auto_now_add=True, db_index=True)
    amount = models.DecimalField(max_digits=15, decimal_places=4)
    payment_mode = models.CharField(max_length=20, choices=PAYMENT_MODE_CHOICES, default='cash')
    description = models.TextField(blank=True)

    class Meta:
        ordering = ["-payment_date"]

    def __str__(self):
        return f"Salary for {self.employee.employee_name}: {self.amount}"