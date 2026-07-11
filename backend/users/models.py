from __future__ import annotations

import uuid

from django.db import models
from django.contrib.auth.models import (
    AbstractBaseUser,
    PermissionsMixin,
    BaseUserManager,
)


# ============================================================
# Base Model
# ============================================================

class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


# ============================================================
# Custom User Manager
# ============================================================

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

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")

        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")

        return self.create_user(email, password, **extra_fields)


# ============================================================
# Custom User
# ============================================================

class User(AbstractBaseUser, PermissionsMixin, TimeStampedModel):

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


# ============================================================
# Business Profile
# ============================================================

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

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="business_profile",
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

    established_date = models.DateField(
        null=True,
        blank=True,
    )

    logo = models.ImageField(
        upload_to="business/logos/",
        null=True,
        blank=True,
    )

    currency = models.CharField(
        max_length=3,
        default="INR",
    )

    report_email = models.EmailField(blank=True)

    timezone_pref = models.CharField(
        max_length=50,
        default="Asia/Kolkata",
    )

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name

    @property
    def is_gst_registered(self):
        return bool(self.gstin)


class Employee(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name="employees")
    employee_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=20, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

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