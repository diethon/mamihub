# COD purchase and delivery lifecycle

Checkout reserves available stock and creates the order atomically. Cart additions
do not reserve anything. A successful database transaction determines who obtains
the last units; device time and frontend totals are not consulted. If stock becomes
unavailable, return HTTP 409 with a Vietnamese explanation and leave the losing
buyer's cart/order unchanged. The entire selected checkout succeeds or rolls back.

Each seller's OrderItems carry the same lifecycle state. This supports existing
multi-seller carts without creating separate platform roles or order systems.

| Step | Actor | State |
| --- | --- | --- |
| Successful checkout | Buyer + backend | PROCESSING (waiting for seller) |
| ACCEPT | Owning seller | PREPARING |
| SHIP | Owning seller | SHIPPING |
| Accept delivery | Order owner | DELIVERED |
| Refuse delivery | Order owner | RETURN_REQUESTED |
| RECEIVE_RETURN after actual receipt/check | Owning seller | CANCELLED, restore stock |
| REJECT before shipping | Owning seller | CANCELLED, restore stock |
| Cancel before seller accepts | Order owner | CANCELLED, restore stock |

All transitions lock the authenticated order row inside a serializable transaction.
Existing bounded serialization-conflict retries are retained. A repeated or invalid
transition returns 409 and cannot release stock twice. Hidden/deleted/unapproved
listings and suspended sellers are never made public by stock restoration.

Listings with zero available stock become RESERVED while uncompleted purchases
exist; after all reserved purchases finish they become SOLD. RESERVED/SOLD listings
remain readable by direct URL when otherwise public, but cannot be purchased and
do not appear in the active catalog. Manual marking SOLD requires an ACTIVE listing
with no open purchase reservations; this prevents bypassing listing approval.

## API (authenticated USER, buyer and seller ownership enforced by backend)

- POST /api/seller/orders/:id/action — { action: ACCEPT | REJECT | SHIP | RECEIVE_RETURN }.
- POST /api/orders/:id/sellers/:sellerId/inspection — { accepted: boolean }.
- POST /api/orders/:id/sellers/:sellerId/cancel — empty body.
- POST /api/orders/:id/cancel — cancel the entire order only while all groups await confirmation.
- Existing POST /api/orders/:id/inspection is retained for single-seller orders;
  it now requires SHIPPING and rejects ambiguous multi-seller confirmations.

Seller action identity comes from authentication; a client cannot supply sellerId,
userId or role in the DTO. The seller listing returns only their own items/status
and allocated COD total, never another seller's items or the full order amount.

Buyer responses retain existing fields and add fulfillments (sellerId, productIds,
status, inspection, subtotal, shipping, discountAmount, total) and payableTotal.
Order.status summarizes the groups: outstanding PROCESSING/PREPARING takes priority
over shipping, RETURN_REQUESTED takes priority over other outstanding states,
DELIVERED means all groups delivered, CANCELLED means all groups cancelled, and
PARTIALLY_COMPLETED means a terminal mixture of delivered/cancelled groups.

Original prices/totals/coupon snapshots remain unchanged. Discount is allocated
proportionally by original seller subtotal, deterministically rounding cumulative
shares; original shipping is divided across seller groups. Cancelled groups are
excluded from payableTotal. Coupon quota is released only on full cancellation;
redemption history is retained, and cancelled orders do not consume per-user quota.

No automatic reservation expiry, carrier integration, payments/refunds or push
notification service is introduced. Losing checkout requests receive the error
directly. Sellers explicitly report shipping and returned goods.

## Migration and verification

202610080003 adds enum values; 202610080004 adds lifecycle fields to OrderItem,
backfills legacy states, changes legacy rejected receipts to RETURN_REQUESTED,
and separates held zero-stock listings from completed sales. Existing delivered
orders stay delivered. A nonnegative stock CHECK protects database inventory.

orders-postgres.integration.spec.ts uses an isolated UUID-named schema and verifies
competing buyers, cancellation races, ownership, multi-seller isolation, return
handling, coupon quota and backfill. orders-http.spec.ts tests DTO/auth contracts.
The frontend orders.spec.ts uses deterministic mocked REST responses.
