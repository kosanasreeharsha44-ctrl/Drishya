# Drishya Security Specification & Data Invariants

## 1. Data Invariants
1. **Default Deny Catch-All**: Any unmatched document path under `/databases/{database}/documents` returns `PERMISSION_DENIED` for all reads and writes.
2. **Zero-Trust Admin Authorization (`/admins/{uid}`)**: Only verified Google accounts (`email_verified == true`) matching the studio owner allowlist or an active owner-granted `/admins/{uid}` record (`active == true`, `role in ['owner', 'admin']`) pass `isOwner()`. Non-owners and unverified emails cannot read admin data or elevate privileges.
3. **PII Isolation**:
   - `bookings`, `customers`, `inquiries`, `creative_concepts`, `payment_records`, `payment_verifications`, `status_history`, and `/studio_config/private` are strictly readable and listable only by `isOwner()`.
   - Slot occupancy checks for public booking use `/slot_reservations`, which stores zero client PII (only date, slot key, label, and status).
4. **Atomic Slot Locking & Anti-Double-Booking**:
   - Creating a booking requires an atomic `slot_reservations` lock (`existsAfter`) and `payment_records` creation inside the same Firestore transaction.
   - Public cannot update existing `slot_reservations`, ensuring concurrent requests for the same date and slot fail atomically without overwriting each other.
5. **Strict Initial Booking & Manual Verification Gate**:
   - Public booking creation forces `bookingStatus == 'Pending Verification'`, `paymentStatus in ['Not Paid Yet', 'Pending Verification']`, `paidAmountInr == 0`, and empty `verifiedAt`/`verifiedBy`.
   - Public UTR submissions create `/payment_verifications` records forced to `verificationStatus == 'Pending'` linked to an existing booking; only `isOwner()` can verify payments and advance booking status to `CONFIRMED` / `PAID`.
6. **Portfolio & Review Visibility Gate**:
   - Public `get` and `list` queries on `portfolio`, `portfolio_media`, `services`, `available_slots`, and `reviews` enforce `isVisible == true`, `isPublic == true`, `isActive == true`, or `isApproved == true` directly inside rules.
7. **Immutable Audit Trail & Structural Bounds**:
   - Every collection enforces `isValidId(docId)` (`^[a-zA-Z0-9_-]{1,128}$`), strict `keys().hasAll(...)` / `keys().hasOnly(...)`, `.size()` caps on every string and array, immutable `id` and `createdAt` on updates, and `allow update: if false` on `status_history`.

## 2. Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Public draft portfolio scrape**: Unauthenticated `list /portfolio` without `where('isVisible', '==', true)` -> Denied.
2. **Unauthorized admin escalation**: Non-owner authenticated user tries `create /admins/{uid}` with `role: 'owner'` -> Denied.
3. **Unverified email spoofing**: Auth token matching owner email with `email_verified: false` attempts `update /studio_config/public` -> Denied.
4. **Ghost field injection**: Client submits extra `isVerified: true` or `fakeLikes: 9999` on `/bookings` or `/portfolio` -> Denied by `keys().hasOnly(...)`.
5. **Oversized document ID poisoning**: Client attempts `create /bookings/aaaa...200` -> Denied (`isValidId` rejects `> 128`).
6. **Self-confirmed booking or payment spoofing**: Public client creates `/bookings/b1` with `bookingStatus: 'Confirmed'` or `paymentStatus: 'Advance Verified'` -> Denied.
7. **Public PII scraping**: Unauthenticated or non-owner calls `get` or `list` on `/bookings`, `/customers`, `/inquiries`, `/payment_records`, or `/payment_verifications` -> Denied.
8. **Slot reservation hijack**: Public client attempts `update` or `delete` on an occupied `/slot_reservations/{id}` -> Denied.
9. **Paid amount spoofing on creation**: Public transaction creates `/payment_records/{id}` with `paidAmountInr: 5000` or `paymentStatus: 'Paid in Full'` -> Denied.
10. **Self-verified UTR submission**: Public user creates `/payment_verifications/{id}` with `verificationStatus: 'Verified'` or non-empty `verifiedBy` -> Denied.
11. **Status history tampering**: User or admin attempts `update` on `/status_history/{id}` -> Denied (`allow update: if false`).
12. **Unlisted collection or private config read**: Unauthenticated user calls `get /studio_config/private` or writes `/system/backdoor` -> Denied.
