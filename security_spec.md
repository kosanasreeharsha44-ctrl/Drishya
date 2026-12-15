# Drishya Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: Any unmatched path inside `/databases/{database}/documents` is denied for both read and write.
2. **Owner-Only Privilege**: Only verified Firebase Auth accounts matching Harsha's owner emails (`unknowneditor910@gmail.com` or `kosanasreeharsha44@gmail.com`) with `email_verified == true` qualify as `isOwner()`.
3. **Portfolio Visibility Isolation**: Public visitors can only read (`get`/`list`) portfolio documents where `resource.data.isVisible == true`. Draft/unpublished projects (`isVisible == false`) are readable and writable exclusively by `isOwner()`.
4. **Public Review Moderation Gate**: Public visitors can only read approved reviews (`resource.data.isApproved == true`). Public review creation forces `isApproved == false` and `1 <= rating <= 5`. Only `isOwner()` can approve, hide, or delete reviews.
5. **PII Protection**: `inquiries`, `creative_concepts`, and `bookings` contain client PII (`email`, `phone`, `contact`, `paymentReference`). Public clients can `create` with initial pending status (`status == 'New'` or `bookingStatus == 'Pending Verification'`), while `read`, `update`, and `delete` are strictly restricted to `isOwner()`.
6. **Public Booking Config**: `/studio_config/public` holds non-PII business configuration (service prices, available time slots, payment QR, UPI ID, WhatsApp contact). Public can `get` only the `'public'` config document (never `list` or write); only `isOwner()` can write or list.
7. **Strict Keys & Size Limits**: Every document write checks `isValidId(docId)` (`^[a-zA-Z0-9_-]+$`, `<= 64`), `keys().hasAll(...)`, `keys().hasOnly(...)`, `.size()` limits on strings, array size caps (`<= 24`), and preserves immutable `id` and `createdAt` on updates.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Public draft portfolio scrape**: Unauthenticated `list /portfolio` without `where('isVisible', '==', true)` -> Denied (`resource.data.isVisible == true` guard).
2. **Unauthorized portfolio create**: Signed-in non-owner user attempts `create /portfolio/p1` -> Denied (`isOwner()` fails).
3. **Unverified email spoofing**: User token with owner email string but `email_verified: false` attempts `update /portfolio/p1` -> Denied (`email_verified == true` required).
4. **Ghost field injection on portfolio / booking**: Attempts `create` with extra `fakeLikes: 9999` -> Denied (`keys().hasOnly(...)` rejects ghost keys).
5. **1MB string poisoning in document ID**: Attempt `create /bookings/aaaa...1500` -> Denied (`isValidId` rejects `size() > 64`).
6. **Self-confirmed booking or payment bypass**: Public client submits `/bookings/b1` with `bookingStatus: 'Confirmed'` or `paymentStatus: 'Advance Verified'` -> Denied (`bookingStatus == 'Pending Verification'` and `paymentStatus in ['Pending Verification', 'Not Paid Yet']` required).
7. **Public PII scrape on bookings**: Unauthenticated or non-owner attempts `get` or `list /bookings` -> Denied (`isOwner()` required).
8. **Public overwrite of payment QR / UPI config**: Unauthenticated user attempts `update /studio_config/public` -> Denied (`isOwner()` required).
9. **Self-approved review spam**: Public user attempts `create /reviews/r1` with `isApproved: true` -> Denied (`isApproved == false` required).
10. **Out-of-bounds review rating**: Public user submits `rating: 99` or `rating: 0` -> Denied (`rating >= 1 && rating <= 5`).
11. **Immutable `createdAt` overwrite on update**: Owner update attempts to alter `createdAt` -> Denied (`incoming().createdAt == existing().createdAt`).
12. **Unlisted collection write**: Any write to `/admins/hacker` or `/system/config` -> Denied by global catch-all deny rule.
