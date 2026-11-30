# DukaanSathi AI — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Shop Isolation**: Every shop document is keyed by `shopId == request.auth.uid`. No authenticated user can read, list, create, update, or delete any document under `/shops/{otherShopId}` where `otherShopId != request.auth.uid`.
2. **Verified Identity Mandate**: All read and write operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **Master Gate Parent Integrity**: Subcollection single-document writes and reads (`products`, `customers`, `sales`, `purchases`, `udhaarLedger`, `auditLogs`, `dailyClosings`) verify via `get()` that `/shops/{shopId}` exists and `ownerId == request.auth.uid`.
4. **Immutable Ledger & Audit Integrity**: `sales`, `udhaarLedger`, `auditLogs`, and `dailyClosings` are append-only (`update` and `delete` forbidden) so financial and agent audit histories cannot be tampered with.
5. **Temporal Integrity**: `createdAt == request.time` on creation and `updatedAt == request.time` on updates; `createdAt` and `shopId`/`ownerId` are immutable after creation.
6. **Terminal State Locking**: A `Purchase` with `status == 'confirmed'` cannot be reverted to `'draft_po'` or altered post-confirmation.
7. **Volumetric & Schema Guarding**: Every string has bounded `.size()`, arrays are capped (`aliases <= 10`, `items <= 25`), and extra ghost fields are rejected via `keys().hasOnly(...)`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Shop Read/Write (IDOR)**: User `uid_A` attempts `get` or `create` on `/shops/uid_B/products/prod_1`. -> `PERMISSION_DENIED`.
2. **Unverified Email Spoofing**: User with `email_verified: false` attempts to create `/shops/uid_A`. -> `PERMISSION_DENIED`.
3. **Ghost Field Injection (Shadow Write)**: User `uid_A` creates a product with `{ ..., isAdminOverride: true }`. -> `PERMISSION_DENIED` (`hasOnly` rejects unknown key).
4. **Owner Spoofing**: User `uid_A` writes `/shops/uid_A` with `ownerId: "uid_B"`. -> `PERMISSION_DENIED`.
5. **Negative Stock / Price Poisoning**: User writes a product with `stockQty: -5` or `sellingPricePkr: -100`. -> `PERMISSION_DENIED`.
6. **Oversized ID Poisoning**: User writes `/shops/uid_A/products/<150-char-id>` or special chars `../../etc`. -> `PERMISSION_DENIED` (`isValidId`).
7. **1MB String Exhaustion**: User writes a `name` string of 5,000 characters. -> `PERMISSION_DENIED` (`size() <= 100`).
8. **Client-Forged Timestamp**: User creates a sale with `createdAt: Timestamp(2020-01-01)`. -> `PERMISSION_DENIED` (`createdAt == request.time`).
9. **Immutable Ledger Tampering**: User attempts `update` or `delete` on `/shops/uid_A/auditLogs/log_1` or `sales/sale_1`. -> `PERMISSION_DENIED`.
10. **Terminal State Regression**: User attempts to update a `confirmed` purchase back to `draft_po`. -> `PERMISSION_DENIED`.
11. **Unbounded Array Attack**: User creates a product with 50 `aliases` or a sale with 100 `items`. -> `PERMISSION_DENIED`.
12. **Blanket List Query Scraping**: User `uid_A` queries `collection(db, 'shops/uid_B/customers')` without matching `shopId == uid_A`. -> `PERMISSION_DENIED`.
