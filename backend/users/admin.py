from django.contrib import admin

# Register your models here.
from .models import User, BusinessProfile

admin.site.register(User)
admin.site.register(BusinessProfile)
