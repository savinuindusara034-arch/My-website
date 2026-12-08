# NEXORA MARKET — Security Specification & Threat Model

## 1. Data Invariants

1. **Single-Owner Write Authority**: Only verified administrators (`isAdmin()`) can create, update, or delete `products`, `categories`, `siteSettings`, or `adminAllowlist`. Public visitors and unverified users have zero write permissions on catalog or configuration documents.
2. **Verified Admin Identity**: `isAdmin()` requires `request.auth != null`, `request.auth.token.email_verified == true`, and either a match with the bootstrapped owner email or an active record in `/adminAllowlist/$(request.auth.uid)` where `active == true`.
3. **Referential Integrity**: Every `Product` must reference an existing `categoryId` (`exists(...) || existsAfter(...)`).
4. **Pricing & External URL Integrity**: `regularPrice` must be strictly positive, `salePrice` (when non-null) must be `>= 0` and `<= regularPrice`, and `sellerUrl` must use `http://` or `https://` (blocking `javascript:` or `data:` URI injection).
5. **PII Isolation**: `adminAllowlist` and `newsletterSubscribers` contain email addresses and are strictly restricted from public reads (`read: if isAdmin()`).
6. **Strict Timestamp & Field Boundaries**: `createdAt` and `updatedAt` must equal `request.time` on creation, `createdAt` is immutable on updates, and every entity enforces strict `keys().hasAll(...)` + `keys().hasOnly(...)` + string length caps.

## 2. Adversarial Payloads ("Dirty Dozen")

1. **Unauthenticated Product Create**: Visitor tries to create `/products/hacked-item` without auth -> `PERMISSION_DENIED`.
2. **Non-Admin Authenticated Write**: Random Google user signs in and tries to create `/products/user-item` -> `PERMISSION_DENIED`.
3. **Unverified Email Spoof**: User with matching email but `email_verified: false` tries to write `/products/spoof` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Product**: Admin payload includes extra ghost field `isVerified: true` -> `PERMISSION_DENIED`.
5. **Self-Privilege Escalation**: Non-admin user tries to write `/adminAllowlist/{theirUid}` with `role: "owner"` -> `PERMISSION_DENIED`.
6. **Public PII Read on Subscribers**: Unauthenticated visitor tries `list` on `/newsletterSubscribers` -> `PERMISSION_DENIED`.
7. **Public PII Read on Admin Allowlist**: Non-admin user tries `get` on `/adminAllowlist/{uid}` -> `PERMISSION_DENIED`.
8. **XSS Seller URL**: Admin attempts to save `sellerUrl: "javascript:alert(1)"` -> `PERMISSION_DENIED`.
9. **Negative or Inverted Pricing**: Payload sets `regularPrice: -50` or `salePrice: 500 > regularPrice: 100` -> `PERMISSION_DENIED`.
10. **Path Variable Poisoning**: Request uses oversized or invalid ID `products/bad$id!!` -> `PERMISSION_DENIED`.
11. **Oversized String / Denial of Wallet**: Payload passes a 10,000-character product name or 50 tags -> `PERMISSION_DENIED`.
12. **Immutable Timestamp Tampering**: Update request attempts to modify `createdAt` or spoof `updatedAt` to a past timestamp -> `PERMISSION_DENIED`.
