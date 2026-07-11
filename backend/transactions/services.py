from decimal import Decimal
from django.db import transaction
from products.models import InventoryStock
from products.services import InventoryService
from .models import Invoice, InvoiceItem, PurchaseBill, PurchaseItem

class SalesService:
    @staticmethod
    @transaction.atomic
    def create_invoice(business, invoice_data, items_data):
        invoice = Invoice.objects.create(**invoice_data)
        
        for item in items_data:
            InvoiceItem.objects.create(invoice=invoice, **item)
            
            # Atomically adjust inventory stock and write movement log
            qty_val = item['qty']
            InventoryService.adjust_stock(
                product_id=item['product'].id,
                qty_changed=-qty_val,
                movement_type='Sold',
                reason=f"Sold on Invoice {invoice.invoice_number}"
            )
            
        # Update customer's outstanding balance if it is a credit/unpaid transaction
        customer = invoice.customer
        if customer and invoice.payment_status in ('unpaid', 'partial'):
            due = invoice.total_amount
            # If partial, let's assume half was credit (or handle custom cash paid if fields existed)
            # For simplicity, we add the full unpaid credit limit balance
            customer.opening_balance += Decimal(str(due))
            customer.save()

        return invoice


class PurchaseService:
    @staticmethod
    @transaction.atomic
    def create_bill(business, bill_data, items_data):
        bill = PurchaseBill.objects.create(**bill_data)

        for item in items_data:
            PurchaseItem.objects.create(bill=bill, **item)

            # Atomically increase inventory levels
            qty_val = item['qty']
            InventoryService.adjust_stock(
                product_id=item['product'].id,
                qty_changed=qty_val,
                movement_type='Corrected',
                reason=f"Procured on Purchase Bill {bill.bill_number}"
            )

        # Update supplier outstanding balance if credit purchase
        supplier = bill.supplier
        if supplier and bill.payment_status in ('unpaid', 'partial'):
            supplier.opening_balance += Decimal(str(bill.total_amount))
            supplier.save()

        return bill
