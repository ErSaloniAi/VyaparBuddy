# Implementation Progress - Phase 3a: Transaction Service Layer

- [x] Create IdempotencyRecord model and enable PostgreSQL RLS policies
- [x] Create deadlock retry decorator
- [x] Implement SalesService.create_invoice with consistent lock ordering and on_commit side-effects
- [x] Implement PurchaseService.create_bill with consistent lock ordering and on_commit side-effects
- [x] Implement custom exception classes and custom DRF exception handler
- [x] Intercept requests inside BaseTenantViewSet for Idempotency-Key headers and serialize responses using DjangoJSONEncoder
- [x] Write transaction service tests verifying rollbacks, idempotency, and thread concurrency
- [x] Verify complete test suite (19/19 tests OK)
