# Security Specification & Red-Team TDD Matrix

## 1. Data Invariants
1. **PII Isolation**: User profiles (`/users/{userId}`) and customer orders (`/orders/{orderId}`) contain email, phone, and shipping addresses. Reads are strictly restricted to the owning `request.auth.uid` or verified admins (`isAdmin()`).
2. **No Self-Assigned Admin Roles**: A user creating or updating `/users/{userId}` can never set `role: "admin"` unless already verified via `isAdmin()`.
3. **Published Catalog Visibility**: Public `list` and `get` on `/products/{productId}` only expose documents where `resource.data.isPublished == true` unless the requester is `isAdmin()`.
4. **Order Integrity & Status Locking**: New orders must be created with `userId == request.auth.uid`, `orderStatus == 'Pending'` (or `'Confirmed'` only when `paymentMethod == 'RAZORPAY' && paymentStatus == 'paid'`), `createdAt == request.time`, and `totalAmount >= 0`. Once `orderStatus` reaches `'Delivered'` or `'Cancelled'`, only `isAdmin()` can modify it.
5. **Stock Integrity**: Non-admin authenticated users may only update `/products/{productId}` during checkout to decrement `variations`, `totalStock`, and increment `popularityScore` with `totalStock >= 0 && totalStock <= existing().totalStock`.
6. **Boundary & Type Guards**: Every document ID is checked with `isValidId()`, every string has explicit `.size()` bounds, and every array is strictly bounded (`<= 12` variations, `<= 50` cart/order items, `<= 100` wishlist items).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Elevation on Signup**: `/users/u1` create with `role: "admin"` by non-admin -> `PERMISSION_DENIED`.
2. **Ghost Field Shadow Write**: `/users/u1` update with `{ displayName: "A", isAdminOverride: true }` -> `PERMISSION_DENIED`.
3. **Cross-User PII Read**: Authenticated `u2` reading `/users/u1` or `/orders/ord1` (`userId: "u1"`) -> `PERMISSION_DENIED`.
4. **Unverified Email Admin Spoof**: Token with `email: "kankroliwalasakina836@gmail.com"` and `email_verified: false` attempting `/products` write -> `PERMISSION_DENIED`.
5. **Blanket List Query Scraping**: Non-admin listing `/orders` without `where('userId', '==', uid)` -> `PERMISSION_DENIED`.
6. **Oversized ID Poisoning**: Creating `/orders/aaaa...200chars` -> `PERMISSION_DENIED`.
7. **Unpublished Product Leak**: Public user reading `/products/p1` with `isPublished: false` -> `PERMISSION_DENIED`.
8. **Product Price Tampering**: Non-admin updating `price` or `discountPrice` on `/products/p1` -> `PERMISSION_DENIED`.
9. **Terminal Order Mutation**: Customer updating `/orders/ord1` when `orderStatus == 'Delivered'` -> `PERMISSION_DENIED`.
10. **Order Total Forgery / Negative Total**: Customer creating `/orders/ord2` with `totalAmount: -500` -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Creating `/orders/ord2` with client-supplied past `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
12. **Unbounded Array Exhaustion**: Creating `/carts/u1` with 60 items (> 50 max) -> `PERMISSION_DENIED`.
