from django.contrib import admin
from .models import *

admin.site.register(Customer)
admin.site.register(SaleTransaction)
admin.site.register(ExpenseTransaction)
admin.site.register(FixedMonthlyExpense)
admin.site.register(PaymentRecord)
admin.site.register(MonthlyTarget)