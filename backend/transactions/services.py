import datetime
from decimal import Decimal
from django.db import transaction
from products.models import InventoryStock, Product
from .models import Invoice, InvoiceItem, PurchaseBill, PurchaseItem, InvoiceCounter
from .decorators import retry_on_deadlock
from .exceptions import InsufficientStockError, ProductNotFoundError

class SalesService:
    @staticmethod
    @retry_on_deadlock(max_attempts=3)
    @transaction.atomic
    def create_invoice(business, invoice_data, items_data, user=None):
        # 1. Validate all products exist and belong to the active business
        product_ids = []
        for item in items_data:
            prod = item.get('product')
            if not prod:
                raise ProductNotFoundError("Product reference is missing.")
            product_ids.append(prod.id)
        
        # Consistent lock ordering: ascending product IDs
        sorted_product_ids = sorted(list(set(product_ids)))
        
        # Acquire locks on Product and InventoryStock records in consistent order
        products_dict = {p.id: p for p in Product.objects.filter(id__in=sorted_product_ids).select_for_update()}
        
        # Validate that all products exist
        for pid in sorted_product_ids:
            if pid not in products_dict:
                raise ProductNotFoundError(f"Product ID {pid} not found.")
            # Validate ownership
            if products_dict[pid].business_id != business.id:
                raise ProductNotFoundError(f"Product {products_dict[pid].product_name} does not belong to this business.")

        # Lock InventoryStock records in consistent order
        stocks = {s.product_id: s for s in InventoryStock.objects.select_for_update().filter(product_id__in=sorted_product_ids).order_by('product_id')}

        # Validate sufficient stock per line item
        for item in items_data:
            prod = item['product']
            qty = Decimal(str(item['qty']))
            stock_rec = stocks.get(prod.id)
            if not stock_rec or stock_rec.stock_quantity < qty:
                available = stock_rec.stock_quantity if stock_rec else Decimal('0.000')
                raise InsufficientStockError(
                    f"Insufficient stock for {prod.product_name}. Available: {available}, requested: {qty}"
                )

        # 2. Concurrency-safe invoice numbering using select_for_update
        prefix = 'INV'
        counter, _ = InvoiceCounter.objects.select_for_update().get_or_create(
            business=business,
            prefix=prefix,
            defaults={"last_value": 0}
        )
        counter.last_value += 1
        counter.save()
        
        current_year = datetime.date.today().year
        invoice_number = f"{prefix}/{current_year}/{counter.last_value:05d}"
        
        # Create Invoice starting as draft
        invoice_data['invoice_number'] = invoice_number
        invoice_data['business'] = business
        invoice_data['status'] = 'draft'
        
        invoice = Invoice.objects.create(**invoice_data)
        
        # Create items, decrement stock, write StockMovements
        for item in items_data:
            qty = Decimal(str(item['qty']))
            rate = Decimal(str(item['selling_price']))
            disc = Decimal(str(item.get('discount', 0)))
            tax_rate = Decimal(str(item.get('tax_rate', 18.0)))
            
            gross = qty * rate
            taxable = gross - disc
            
            half_tax_rate = tax_rate / Decimal('2.0')
            cgst = taxable * (half_tax_rate / Decimal('100.0'))
            sgst = taxable * (half_tax_rate / Decimal('100.0'))
            igst = Decimal('0.0000')
            
            item['taxable_amount'] = taxable
            item['cgst'] = cgst
            item['sgst'] = sgst
            item['igst'] = igst
            item['tax_rate'] = tax_rate
            item['business'] = business
            InvoiceItem.objects.create(invoice=invoice, **item)
            
            # Decrement stock record
            stock_rec = stocks[item['product'].id]
            stock_rec.stock_quantity -= qty
            stock_rec.save()

            # Write StockMovement
            from transactions.models import StockMovement
            StockMovement.objects.create(
                business=business,
                product=item['product'],
                qty_changed=-qty,
                movement_type='Sold',
                reason=f"Sold on Invoice {invoice_number}"
            )
            
        # Update customer's outstanding balance
        customer = invoice.customer
        if customer and invoice.payment_status in ('unpaid', 'partial'):
            customer.opening_balance += invoice.total_amount
            customer.save()

        # Create PaymentLog if payment received at time of sale
        if invoice.payment_status in ('paid', 'partial'):
            from transactions.models import PaymentLog
            paid_amount = Decimal(str(invoice.total_amount or 0)) - Decimal(str(invoice.discount or 0))
            PaymentLog.objects.create(
                business=business,
                party_name=customer.customer_name if customer else "Cash Customer",
                type="payment_in",
                amount=paid_amount,
                payment_mode=invoice.payment_mode
            )

        # Create AuditLog inside the same transaction block
        from audit.models import AuditLog
        AuditLog.objects.create(
            business=business,
            user=user,
            action="CREATE_INVOICE",
            table_name="transactions_invoice",
            record_id=invoice.uuid,
            old_values=None,
            new_values={"invoice_number": invoice.invoice_number, "total_amount": str(invoice.total_amount)}
        )

        # Flip status to finalized at the end of the block
        invoice.status = 'finalized'
        invoice.save()

        # Trigger side-effects post commit
        def send_notification():
            from reports.models import Notification
            Notification.objects.create(
                business=business,
                notification_type="info",
                title="Invoice Finalized",
                message=f"Invoice {invoice.invoice_number} has been finalized and committed successfully."
            )

        transaction.on_commit(send_notification)

        return invoice


class PurchaseService:
    @staticmethod
    @retry_on_deadlock(max_attempts=3)
    @transaction.atomic
    def create_bill(business, bill_data, items_data, user=None):
        # 1. Validate all products exist and belong to the active business
        product_ids = []
        for item in items_data:
            prod = item.get('product')
            if not prod:
                raise ProductNotFoundError("Product reference is missing.")
            product_ids.append(prod.id)
        
        # Consistent lock ordering: ascending product IDs
        sorted_product_ids = sorted(list(set(product_ids)))
        
        # Acquire locks on Product and InventoryStock records in consistent order
        products_dict = {p.id: p for p in Product.objects.filter(id__in=sorted_product_ids).select_for_update()}
        
        # Validate that all products exist
        for pid in sorted_product_ids:
            if pid not in products_dict:
                raise ProductNotFoundError(f"Product ID {pid} not found.")
            # Validate ownership
            if products_dict[pid].business_id != business.id:
                raise ProductNotFoundError(f"Product {products_dict[pid].product_name} does not belong to this business.")

        # Lock InventoryStock records in consistent order
        stocks = {}
        for pid in sorted_product_ids:
            stock_rec, _ = InventoryStock.objects.select_for_update().get_or_create(
                business=business,
                product_id=pid,
                defaults={"stock_quantity": Decimal('0.000')}
            )
            stocks[pid] = stock_rec

        # 2. Concurrency-safe bill numbering
        prefix = 'BILL'
        counter, _ = InvoiceCounter.objects.select_for_update().get_or_create(
            business=business,
            prefix=prefix,
            defaults={"last_value": 0}
        )
        counter.last_value += 1
        counter.save()
        
        current_year = datetime.date.today().year
        bill_number = f"{prefix}/{current_year}/{counter.last_value:05d}"
        
        bill_data['bill_number'] = bill_number
        bill_data['business'] = business
        
        bill = PurchaseBill.objects.create(**bill_data)

        # Create items, increment stock, write StockMovements
        for item in items_data:
            qty = Decimal(str(item['qty']))
            item['business'] = business
            PurchaseItem.objects.create(bill=bill, **item)

            # Increment stock record
            stock_rec = stocks[item['product'].id]
            stock_rec.stock_quantity += qty
            stock_rec.save()

            # Write StockMovement
            from transactions.models import StockMovement
            StockMovement.objects.create(
                business=business,
                product=item['product'],
                qty_changed=qty,
                movement_type='Corrected',
                reason=f"Procured on Purchase Bill {bill_number}"
            )

        # Update supplier's outstanding due
        supplier = bill.supplier
        if supplier and bill.payment_status in ('unpaid', 'partial'):
            supplier.opening_balance += bill.total_amount
            supplier.save()

        # Create PaymentLog if payment sent at time of purchase
        if bill.payment_status in ('paid', 'partial'):
            from transactions.models import PaymentLog
            PaymentLog.objects.create(
                business=business,
                party_name=supplier.supplier_name if supplier else "Cash Supplier",
                type="payment_out",
                amount=bill.total_amount,
                payment_mode=bill.payment_mode
            )

        # Create AuditLog inside the same transaction block
        from audit.models import AuditLog
        AuditLog.objects.create(
            business=business,
            user=user,
            action="CREATE_PURCHASE_BILL",
            table_name="transactions_purchasebill",
            record_id=bill.uuid,
            old_values=None,
            new_values={"bill_number": bill.bill_number, "total_amount": str(bill.total_amount)}
        )

        # Trigger side-effects post commit
        def send_notification():
            from reports.models import Notification
            Notification.objects.create(
                business=business,
                notification_type="info",
                title="Purchase Bill Created",
                message=f"Purchase Bill {bill.bill_number} has been created successfully."
            )

        transaction.on_commit(send_notification)

        return bill
