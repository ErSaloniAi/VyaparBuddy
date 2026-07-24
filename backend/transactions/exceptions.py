class VyaparBuddyException(Exception):
    """Base class for all business logic exceptions in VyaparBuddy."""
    code = "SYSTEM_ERROR"
    message = "A system error occurred."
    status_code = 500

    def __init__(self, message=None, code=None, status_code=None):
        if message:
            self.message = message
        if code:
            self.code = code
        if status_code:
            self.status_code = status_code
        super().__init__(self.message)


class InsufficientStockError(VyaparBuddyException):
    code = "INSUFFICIENT_STOCK"
    message = "Insufficient stock for product."
    status_code = 400


class DuplicateInvoiceError(VyaparBuddyException):
    code = "DUPLICATE_INVOICE"
    message = "Invoice already exists."
    status_code = 400


class ProductNotFoundError(VyaparBuddyException):
    code = "PRODUCT_NOT_FOUND"
    message = "Product not found."
    status_code = 404
