# Mamihub REST API v1

## PR-3A.1 quote/confirmation — isolated sandbox only (13 October 2026)

These extend the test-only PR-2C.2 application. Production AppModule does not mount them; production-shaped HTTP tests require 404. All routes use real JWT/session authorization and `Cache-Control: no-store` on success and errors. ADMIN is not a participant override. No Order, stock allocation or counterpart contact access is provided.

| Method/path | Contract |
| --- | --- |
| GET `/api/seller/purchase-requests` | Own seller rows, bounded page/limit as buyer list |
| GET `/api/seller/purchase-requests/:id` | Own commercial detail; foreign/missing indistinguishable 404 |
| POST `/api/seller/purchase-requests/:id/reject` | PENDING to REJECTED, trusted resolvedAt; repeated REJECTED returns current state |
| POST `/api/seller/purchase-requests/:id/quote` | Structured quote and seller consent in one transaction |
| POST `/api/purchase-requests/:id/confirm` | Buyer latest quote confirmation and consent event |
| POST `/api/purchase-requests/:id/delivery-selection` | Buyer replaces own immutable selection and renews SELF consent |
| POST `/api/purchase-requests/:id/withdraw-consent` | Either participant withdraws their own CONTACT; only buyer may withdraw CONFIRMATION |

All POST actions return 200 and reject query parameters/unknown body fields, including couponCode null/empty. Revision base is `{expectedVersion, expectedQuoteRevision}`, positive Int32 version and nonnegative Int32 quote revision.

- Quote additionally requires `deliveryMethod`, `requiresDeliveryAddress`, integer nonnegative `shippingFee`, `collectionTerms`, owned immutable `selectionId/selectionVersion`, `consentGiven=true`, exact `policyVersion="mamihub-transaction-contact-v1"`. No caller price, quantity or total. Collection allowlist: collector SELLER/CARRIER, sellerAdvancesShipping=true, buyerPaysConfirmedTotal=true, optional boolean carrierCodSupportedDeclared. SELLER_DELIVERY requires SELLER; MANUAL_CARRIER requires a delivery address, CARRIER and declared COD support=true. Meeting is SELLER_DELIVERY/address-required=false, no PICKUP enum. Declaration is not payment verification.
- Confirm additionally requires `expectedQuoteFingerprint` (64 lowercase hex), `expectedSelectionId/expectedSelectionVersion`, `confirmationGiven=true`, exact policy version. A valid unchanged confirmed revision replay does not append evidence or renew TTL. Stale commercial preconditions return409.
- Delivery selection additionally requires owned `selectionId/selectionVersion`, optional owned `deliveryAddressId` UUID (not null), recipientKind=SELF, selfDeclared=true, consentGiven=true and exact policy. After a complete quote, mode must match the seller proposal. Contact change requires a new selection version, invalidates buyer confirmation and requires renewed seller quote consent. Internal staging is not an HTTP contact-capture endpoint.
- Withdrawal adds `target=CONTACT|CONFIRMATION`; server derives the actor's current predecessor. Append-only WITHDRAWAL, no delete/rewrite/cancel/stock effects; repeated withdrawal is unchanged replay. Only unexpired PENDING evidence is writable under existing SQL16; post-terminal privacy requests need future reviewed support handling.

Buyer GET detail and seller list/detail add `version`, `quoteFingerprint`, `quote` (delivery mode, fee, collection summary, subtotal, discountAmount=0,total) and `buyerConfirmed` to the existing safe request projection. No selection/Address/envelope/event entities or private contact are returned. Buyer GET list retains its PR-2C.2 compact shape. Action hints are advisory; mutation services revalidate eligibility and evidence.

Server snapshot price/quantity are immutable here. Current Listing price or product name mismatch returns409 requiring deliberate new intent; no silent repricing. Material quote changes increment revision and clear confirmation; unchanged quote replay does neither. Default unpublished policy fails closed503 for new grants. All clocks remain server-owned, TTL stays48h, overdue actions commit EXPIRED then return409 without allocating inventory. See [actual technical contract §12.10](../../docs/PR_2C1_IMPLEMENTATION_SPEC.md) and [baseline §22](../../docs/BASELINE_TEST_REPORT.md).

## PR-2C.2 buyer requests — isolated sandbox contract, NOT production routes

Production `AppModule` does not import this controller. The guarded test module lives under `test/`; there is no production environment switch. All four routes require the existing JWT/session guard and return `Cache-Control: no-store`, including denied/error responses.

| Method/path (global prefix included) | Success | Scope |
| --- | --- | --- |
| POST `/api/purchase-requests` | 201, including same-key replay | Create one SALE intent with no inventory/order/cart writes |
| GET `/api/purchase-requests?page=1&limit=24` | 200 | Own rows only; page 1–100000, limit 1–100 |
| GET `/api/purchase-requests/:id` | 200 | Own detail; foreign or missing ID 404 |
| POST `/api/purchase-requests/:id/cancel`, body `{}` | 200 | Own PENDING→CANCELLED, overdue→EXPIRED; repeated CANCELLED/EXPIRED returns unchanged state; other terminal states 409 |

Create body: `listingId` UUID, integer `quantity` 1–99, `requestKey` 8–128 ASCII letters/digits/underscore/hyphen, `selectionId` UUID, positive integer `selectionVersion`, `recipientKind="SELF"`, `selfDeclared=true`, `consentGiven=true`, `policyVersion="mamihub-transaction-contact-v1"`, optional owned `deliveryAddressId` UUID (not null). Unknown fields and create/cancel query parameters are rejected; couponCode rejected even null/empty. Actor, seller, price, times and policy digest are server-owned. Selection staging is an **internal adapter**, not a public endpoint; caller must retain the opaque immutable reference before retries.

Response allowlist: `id`, product `{id,name,image}`, `quantity`, `unitPrice`, effective `status`, `createdAt`, `expiresAt`, `effectiveExpired`, `quoteRevision`, `confirmationRequired`, coarse `deliveryArea`, `actions.cancel`. List wraps `items,total,page,limit`. No Address/selection/envelope/consent/User entity or counterpart contact. Same key/different intent 409; different key/live owned pending pair 409 with owned `requestId`. Unknown/unpublished policy fails closed; synthetic policy is not legally published consent. See [implementation contract](../../docs/PR_2C1_IMPLEMENTATION_SPEC.md).

## Production MVP: no Coupon/Voucher (09 October 2026)

`POST /api/orders` and `POST /api/cart/quote` reject `couponCode` in body or query with HTTP 400, including empty/null values. Checkout/quote DTOs no longer advertise that field; service policy rejects direct coupon calls before mutations. New orders store `couponId=null`, `couponCode=null`, `discountAmount=0`, server-calculated `subtotal=Σ(unitPrice×quantity)` and `total=subtotal+shipping`. Client price/total/discount/seller authority remains forbidden.

`/api/admin/coupons` routes are not registered in the MVP (404). Legacy module/controller/service source, tables, migrations and Order read fields remain for compatibility; historical nonzero discount/code/total snapshots are returned unchanged. Future Model B PurchaseRequest/confirm/accept contracts must reject coupons too; those endpoints are not implemented by this change. See root `docs/PRODUCT_DECISIONS.md` DR-A10 and baseline report section 10. Coupon documentation below or in COUPONS_AND_AUDIT.md describes retained legacy source, not an enabled production feature.

## Privacy-L1 legacy Order read contract (12 October 2026)

- `GET /api/seller/orders`: JWT/session required; summaries contain only owned items, id/status/inspection/createdAt and seller subtotal/shipping/discountAmount/total. No Address snapshot, buyer email/phone, coordinates or other seller items.
- **New legacy-only** `GET /api/seller/orders/:id`: authenticated actor must own an OrderItem; missing/foreign Order returns404, invalid/missing/revoked session401. Response combines the same summary with `delivery`.
- Delivery is `{ available: true, address: { recipientName, phone, address, instructions? } }` only for an unlinked legacy Order with a uniform owned item group in PREPARING/SHIPPING and a usable snapshot. PROCESSING, RETURN_REQUESTED, CANCELLED, DELIVERED, mixed groups, invalid snapshots and linked Model B Orders return `{ available: false, reason }` without private fields. Reasons: NOT_IN_DELIVERY_STATE, AMBIGUOUS_GROUP, INVALID_SNAPSHOT, LINKED_ORDER_UNSUPPORTED. No role=ADMIN override; actual item ownership is required.
- `GET /api/admin/orders` and `GET /api/admin/orders/:id`: operational/financial projections only, buyer `{ id, name }`; no address/addressId/addressSnapshot, private buyer email, phone or delivery data. Case-scoped sensitive admin reads are not implemented by this PR.
- Buyer-owned `/api/orders` list/detail/create/action responses preserve financial history, discounts, multi-seller groups and known Address fields through a typed JSON allowlist; arbitrary snapshot keys/nested entities are not passed through. Ownership remains backend enforced.
- Order routes set `Cache-Control: no-store` before guards/filters, including authorization errors. Seller detail loads on demand, not through global MarketplaceProvider or persistent browser storage. RLS/schema/migrations/snapshots/stock/lifecycle/email behavior are unchanged.

This is not Model B contact handover, consent capture,7-day contact enforcement, retention or support case authorization. Gate1B remains NOT COMPLETE; Model B activation remains blocked. See root baseline section17 for actual verification results.

## Listing metadata (October 2026)

`POST /api/products` and owner-only `PATCH /api/products/:id` retain their routes,
upload ownership and moderation behavior. Product responses now include:

- Optional nullable `brand` / `model` (100 chars each).
- Nullable `usageDuration`: `UNUSED`, `UNDER_3_MONTHS`, `THREE_TO_SIX_MONTHS`,
  `SIX_TO_TWELVE_MONTHS`, `ONE_TO_TWO_YEARS`, `OVER_TWO_YEARS`.
- Nullable `hasDefects`, `defectDescription` (1500 chars; at least 3 when defects
  are declared). A false/unknown defect flag clears its description.
- `accessories` (unique enum array, default empty): `COMPLETE_SET`, `BOX`,
  `MANUAL`, `RECEIPT`, `EXTRA_ACCESSORIES`, `OTHER`; `accessoriesOther` (300 chars)
  only when OTHER is selected.
- Nullable `warrantyStatus` (`NONE` / `ACTIVE`) and optional date-only
  `warrantyExpiresAt` (`YYYY-MM-DD`), cleared unless warranty is ACTIVE.
- `negotiable` (default false, always false for FREE_EXCHANGE).
- Category-specific nullable `clothingSize` (50), `material` (100), `expiresAt`
  (date-only), `isSealed` and `quantityLabel` (50).

PATCH preserves omitted fields; send null to clear nullable fields, [] to clear
accessories. SALE still requires a positive price; FREE_EXCHANGE requires 0.
Description must contain at least 10 characters. Search also matches brand/model.
Run `npm run prisma:generate` and `npm run prisma:migrate` before deploying the
updated API. Migration `202610050001_listing_metadata` adds columns and enums
without deleting old listing data. Pricing is documented below and in
[AI_PRICING.md](AI_PRICING.md); product contexts exclude account contacts and
detailed delivery addresses.

## October 2026 extensions: locations, addresses and account security

All endpoints retain the `/api` prefix and direct response convention. Protected
routes derive the actor from JWT plus the live, unrevoked session. Request fields
not declared in the DTO are rejected, including forged sender/owner identifiers.

| Method | Endpoint | Request / response |
| --- | --- | --- |
| GET | `/locations/provinces` | Public; `Province[]{code:string,name}` |
| GET | `/locations/provinces/:code/wards` | Public; `Ward[]{code,name,provinceCode}` |
| GET | `/locations/autocomplete?q=...&sessionToken=...` | Auth; q 3–200 chars, UUIDv4 session; suggestions `{placeId,description,mainText,secondaryText}[]`; 30/minute |
| GET | `/locations/places/:id?sessionToken=...` | Auth; selected suggestion in same session, `{placeId,formattedAddress,latitude,longitude}` |
| GET | `/addresses` | Auth; live addresses, default first |
| POST | `/addresses` | Auth; structured address below; returns Address, 201 |
| PATCH | `/addresses/:id` | Owner; complete structured address; returns Address |
| DELETE | `/addresses/:id` | Owner; soft delete, promotes oldest remaining address if needed |
| PATCH | `/addresses/:id/default` | Owner; sets only this live address as default |
| PATCH | `/auth/change-password` | Auth; `{currentPassword,newPassword}`, each 8–128 chars; verifies current hash, updates hash and revokes all sessions; sign in again |

Structured address input: `recipientName` (2–100 chars), Vietnamese `phone`,
`provinceCode` (two digits), `wardCode` (five digits), `addressLine` (3–400 chars),
optional `instructions`, `isDefault`, `placeId`, `latitude`, `longitude` and existing
label/quiet-hour fields. Phone normalizes `+84` to `0`; mobile format is
`0[35789]` plus eight digits. Province/ward names are canonical provider values,
never trusted client values. Address response retains legacy `address` and
`quietHours`, adds the structured fields, formatted address, default and timestamps.
Existing saved rows/orders remain readable without guessed administrative codes;
new writes use province and ward. Orders retain their immutable checkout snapshot
even after an address is edited or deleted. Public profiles and listing locations
never expose saved-address phone or street details.

Provider configuration:

```env
PROVINCES_API_BASE_URL=https://provinces.open-api.vn/api/v2
PHOTON_API_BASE_URL=https://photon.komoot.io
```

At the user's request, free **Photon/OpenStreetMap replaces Google Places**.
No Maps API key or billing is required. Google Login's existing client ID is
unrelated and unchanged. Province Open API v2 supplies current post-July-2025
administrative data; fetch provinces then only the selected province with depth=2.
Administrative cache lasts 24h, deduplicates concurrent requests and serves stale
data on failure. External calls time out after 5s. Photon requests restrict country
to VN and also filter country codes in returned GeoJSON. Query cache lasts 10min,
selection cache is scoped to a random input-session UUID and bounded to 500 entries.
Photon has no Google billing-session requirement: this token correlates a selected
cached result, not billing. Frontend searches after 400ms and at least three chars,
supports keyboard selection and manual entry on errors. Photon data can be less
complete than paid providers; its public demo permits modest traffic without
uptime guarantees. Configure another Photon host if volume grows. Attribution is
visible in suggestions. Sources: [Photon API](https://github.com/komoot/photon/blob/master/docs/api-v1.md),
[public demo policy](https://github.com/komoot/photon),
[Province API](https://provinces.open-api.vn/).

Listings now accept `provinceCode` + `wardCode` together and return those codes and
canonical names; `location` is derived as ward/province. Legacy clients/records can
retain free-text `location`; the React create/edit form requires structured selection.
Product search additionally accepts exact `provinceCode`; legacy free-text filter
is retained for old links. Admin `/admin/users` additionally accepts `search` matching
name/email case-insensitively, with existing pagination. Profile PATCH `/users/me`
accepts `provinceCode` + `wardCode` to set canonical, coarse public seller location,
and `avatarUploadId`, validated against the authenticated upload owner; client
image URL is never trusted. Referenced listing/chat/avatar uploads cannot be deleted.

Messaging is removed from the active MVP. ChatModule is not registered, so chat REST endpoints and the Socket.IO gateway are unavailable. The frontend has no messaging pages, navigation, actions or realtime connection. Existing conversation and message records remain intact; no destructive migration is required.

No pre-existing contract was present. This contract was derived from the React
models/flows with the user's explicit authorization. `/products` represents the
single Prisma `Listing` concept. There are only `USER` and `ADMIN` roles.

Base URL: `BACKEND_URL/api`. Swagger UI: `/api/docs`; OpenAPI JSON:
`/api/docs-json`. The generated document contains request, query and response
schemas. IDs are opaque strings, timestamps ISO 8601, prices integer VND.
Responses are direct entities/arrays, without an extra success envelope.

Protected requests require `Authorization: Bearer <accessToken>`. The server
loads the live session and user; client role/owner/user identifiers never grant
permissions. Suspended users and revoked sessions cannot use access tokens.
Public users and embedded sellers exclude email and password hashes.

List queries use `page=1`, `limit=24` by default, maximum `limit=100`.
They return `{items, total, page, limit}`. Addresses, categories and favorites
return arrays. Errors use `{statusCode, message, error?}`; validation `message`
can be an array. No database error, token or stack is exposed.

## Authentication

All auth endpoints are public but rate limited to 6 calls per endpoint per
minute per IP; general limit is 120 requests per minute per IP.

| Method / path | Body | Success |
| --- | --- | --- |
| POST /auth/register | `{name,email,password}` | 201 `{user,message}`; requires email verification, no tokens |
| POST /auth/login | `{email,password}` | 200 `{accessToken,refreshToken,user}` |
| POST /auth/google | `{credential}` Google ID token | 200 same auth response |
| POST /auth/refresh | `{token}` current refresh JWT | 200 same auth response with rotated tokens |
| POST /auth/logout | `{token}` current refresh JWT | 200 `{message}` |
| POST /auth/verify-email | `{email,code}` six digits | 200 `{message}` |
| POST /auth/resend-verification | `{email}` | 200 generic eligibility message |
| POST /auth/forgot-password | `{email}` | 200 generic eligibility message |
| POST /auth/reset-password | `{token,password}` | 200 `{message}` |

Passwords: 8–128 characters, hashed with Argon2. Emails are normalized lowercase.
Verification codes are HMAC-hashed, expire per env, single use, limited to five
attempts; resend has a database-enforced cooldown. Reset tokens are random,
hashed, expiring and single use; reset revokes every session. Refresh rotation
uses a conditional database update. Reuse of an old token revokes that session.
Google tokens are verified against `GOOGLE_CLIENT_ID` with Google's library;
verified email is required. An existing password account with the same email
returns 409 and must use its existing login (automatic account linking excluded).

Password login returns 401 with `code: "EMAIL_NOT_VERIFIED"` only after the
password is checked successfully for an eligible, unverified account. The UI
then opens email verification and preserves the requested destination. Wrong
credentials and suspended accounts receive a generic 401 without this code.
Verified accounts do not see a verification prompt. Verified Google accounts
can use `/auth/forgot-password` to create a Mamihub password through the same
single-use email reset flow; Google login remains available afterward.
Private User responses (`/users/me` and successful authentication) include
`hasPassword: boolean`, derived from the stored hash. Account security shows
password creation only when false, otherwise password change. Public User
responses never expose this flag, the password hash or Google identity.

## Profiles, categories and listings

| Method / path | Access / request | Success |
| --- | --- | --- |
| GET /users/me | Auth | 200 private User |
| PATCH /users/me | Auth; optional `{name,location,avatarUploadId}` | 200 private User |
| GET /users/:id | Public | 200 public User |
| GET /addresses | Auth / owner | 200 Address[] |
| POST /addresses | Auth; `{recipientName,phone,provinceCode,wardCode,addressLine,isDefault?,placeId?,latitude?,longitude?,label?,instructions?,quietStart?,quietEnd?}` | 201 Address |
| PATCH /addresses/:id | Owner; same structured DTO (recipientName/phone/provinceCode/wardCode/addressLine required) | 200 Address |
| DELETE /addresses/:id | Owner; soft delete | 200 `{message}` |
| GET /categories | Public, visible categories and active listing counts | 200 Category[] |
| GET /products | Public filters below | 200 page of Product |
| GET /products/:id | Public, ID or slug, ACTIVE only | 200 Product |
| GET /users/me/products | Auth / owner, includes nonpublic listings | 200 page of Product |
| POST /products | Auth; listing DTO below | 201 Product, PENDING or DRAFT |
| PATCH /products/:id | Owner; optional listing DTO fields | 200 Product, resubmitted PENDING or DRAFT |
| PATCH /products/:id/state | Owner; `{status:"SOLD"\|"HIDDEN"}` | 200 `{message}` |
| DELETE /products/:id | Owner; soft delete | 200 `{message}` |
| POST /uploads/images | Auth, multipart `files` array (1–8) | 201 Upload[] |
| DELETE /uploads/images/:id | Owner, unattached images only | 200 `{message}` |

Listing DTO: required `name`, `description`, `price`, `categoryId`, `condition`,
`listingType`, `uploadIds`, and either `provinceCode` + `wardCode` or legacy
`location`; optional `originalPrice`, `stock`,
`allowCod`, `allowInspection`, `ageMin`, `ageMax`, `status` (DRAFT or PENDING only).
Stock defaults to 1. SALE requires positive price; FREE_EXCHANGE requires 0.
Condition: NEW, LIKE_NEW, GOOD, USED. Images must be existing uploads owned by
the current user. Only ADMIN can approve. Editing an approved listing resubmits
it for approval. Sold listings and accepted exchanges cannot be edited.
Hidden categories/suspended sellers/nonpublic listings are excluded publicly.

Product responses include nullable `rejectionReason`; the owner's listing list
shows why a rejected listing needs changes. On PATCH, omitting `uploadIds`
preserves existing images. Supplying `uploadIds` replaces the gallery and still
requires upload ownership. New listings always require owned upload IDs.
Password reset emails now link to `/reset-password?token=...`; existing
`/verify-otp?recovery=1&token=...` links remain supported by the frontend.

`GET /products` query: `search`, `category` comma-separated IDs or slugs (existing navigation links), `condition`
comma-separated enum values, `listingType`, `min`, `max`, `location`, `seller`,
`sort` (newest, oldest, price-asc, price-desc), `page`, `limit`. Minimum price
cannot exceed maximum. Unsupported rating, distance and courier filters are
unavailable in the real UI.

Uploads verify MIME and image signature (JPEG/PNG/WebP), maximum 5 MB each.
Cloudinary credentials remain on the backend. Upload returns id/url/publicId/
ownerId/createdAt; listings reference upload IDs. Deleting listings is reversible
and retains their images. Unattached images can be removed explicitly.

## Favorites, cart and COD orders

| Method / path | Access / request | Success |
| --- | --- | --- |
| GET /favorites | Auth / owner, currently public listings | 200 Product[] |
| PUT /favorites/:id | Auth, idempotent composite unique favorite | 200 `{productId}` |
| DELETE /favorites/:id | Owner, idempotent | 200 `{message}` |
| GET /cart | Owner | 200 `{items:[{productId,quantity,product}],totals}` |
| PUT /cart/items/:id | Auth, `{quantity}` 1–99, SALE only, not own | 200 `{productId,quantity}` |
| DELETE /cart/items/:id | Owner, idempotent | 200 `{message}` |
| POST /cart/quote | Owner, `{productIds:[...]}` unique, 1–100 | 200 Totals |
| POST /orders | Owner, `{addressId,productIds,paymentMethod:"COD"}` | 201 Order |
| GET /orders | Buyer / owner | 200 page of Order |
| GET /orders/:id | Buyer / owner | 200 Order |
| GET /seller/orders | Auth; only the seller's own items and shipping address | 200 page of seller Order projection |
| POST /orders/:id/inspection | Buyer, `{accepted:boolean}`, single seller, SHIPPING and uninspected | 201 Order |
| POST /orders/:id/sellers/:sellerId/inspection | Buyer / order owner; shipped seller group only | 201 Order |
| POST /orders/:id/cancel | Buyer / owner; all groups still awaiting seller confirmation | 201 Order |
| POST /orders/:id/sellers/:sellerId/cancel | Buyer / owner; pending group only | 201 Order |
| POST /seller/orders/:id/action | Owning seller; `{action:ACCEPT\|REJECT\|SHIP\|RECEIVE_RETURN}` | 201 Message |

Totals: `{subtotal,shipping,shippingDiscount,voucherDiscount,total,savings}`.
MVP shipping is **30,000 VND per distinct seller**, discounts/savings are 0.
Only COD is implemented. No real payment, escrow, refunds, courier tracking or
VAT calculation is claimed. Cart supports at most 100 distinct listings.
Unavailable/nonpublic listings are omitted from the visible cart. Quote/checkout
revalidate each selected listing's status, type, seller, category, price and stock.
Prices/totals/discounts/ownership are rejected as extra client fields.

Checkout runs in a serializable Prisma transaction: validate address/cart,
calculate totals, conditionally decrement stock, create order/items/address
snapshots, mark exhausted listings RESERVED, clear selected cart items. Concurrent
stock conflicts return 409 (client refreshes/retries explicitly, no silent retry).
Order items retain productName/image/unitPrice even after the listing changes.
Seller projection excludes other sellers' items, buyer userId and full order
total. Seller acceptance moves their group to PREPARING, then SHIP to SHIPPING.
Buyer confirmation is allowed only after SHIPPING. Accepted inspection completes
that group; rejected inspection records REJECTED and RETURN_REQUESTED without
restocking or refunding automatically. Seller RECEIVE_RETURN restores stock only
after actual receipt/check. Cancellation before shipping restores stock exactly
once. Original order totals remain immutable; new fulfillments and payableTotal
describe active seller groups. See [ORDER_LIFECYCLE.md](ORDER_LIFECYCLE.md).

## Free exchange and reports

| Method / path | Access / request | Success |
| --- | --- | --- |
| POST /exchanges | Auth, `{productId,message?}`, not own FREE_EXCHANGE | 201 Exchange |
| GET /exchanges | Requester or listing owner | 200 page with limited product/requester names |
| PATCH /exchanges/:id | Authorized participant, `{status}` | 200 Exchange |
| POST /reports | Auth, exactly one `{productId}` or `{userId}`, plus `{reason,description?}` | 201 Report |

Exchange: PENDING → ACCEPTED/REJECTED (owner) or CANCELLED (requester).
ACCEPTED → COMPLETED (owner) or CANCELLED (either participant). Accepting rejects other pending requests.
Only one accepted request per listing; completion marks the listing SOLD and
prevents further requests. Free items never enter cart/checkout.
Report reasons: SCAM, SPAM, PROHIBITED_PRODUCT, MISLEADING_INFORMATION,
INAPPROPRIATE_CONTENT, OTHER. Report states: PENDING, REVIEWED, IGNORED.

## Administration

Every `/admin` route requires ADMIN from the live authenticated user record.

`POST /admin/orders/:id/sellers/:sellerId/cancel` accepts only `{reason:string}`
(trimmed, 3-1000 characters) and returns 201 `{message}`. Only PROCESSING or
PREPARING groups in legacy orders may be cancelled. The live admin identity is
checked again inside the serializable transaction; stock release, group status,
aggregate order status and CANCEL_ORDER_GROUP audit (targetType ORDER) commit
together. Other seller groups and financial snapshots are preserved. Shipped,
returned, delivered, already cancelled and linked Model B groups return 409.

`GET /cart` also returns `unavailableItems:[{productId,quantity}]`. These owned
cart entries expose no hidden listing content, do not contribute to totals or
checkout selection, and remain removable with `DELETE /cart/items/:id`.

Reports accept public ACTIVE/RESERVED/SOLD listings. Buyers with an order item
and exchange requesters may also report their historical hidden/deleted listing;
this grants no public listing read access. Strangers cannot report private drafts.

An ACCEPTED free exchange may also become CANCELLED by either participant,
including when its listing/category is hidden or the other account is suspended.
Cancellation preserves listing visibility and stock and does not reopen rejected
requests. It serializes with completion; terminal requests cannot be changed.

| Method / path | Request | Success |
| --- | --- | --- |
| GET /admin/stats | — | 200 `{users,listings,pendingListings,orders,pendingReports}` |
| GET /admin/users | pagination | 200 page of private User with `suspended` |
| PATCH /admin/users/:id | `{suspended:boolean}`; cannot suspend admin/self | 200 `{id,suspended}` |
| GET /admin/products | pagination, optional `status` | 200 page of Product with rejectionReason |
| PATCH /admin/products/:id | `{status:"ACTIVE"\|"REJECTED"\|"HIDDEN",reason?}` | 200 Product |
| GET /admin/reports | pagination | 200 page of Report |
| PATCH /admin/reports/:id | `{status:"REVIEWED"\|"IGNORED"}` | 200 Report |
| GET /admin/categories | includes hidden | 200 Category[] |
| POST /admin/categories | `{name,slug,hidden?}` | 201 Category |
| PATCH /admin/categories/:id | optional `{name,slug,hidden}` | 200 Category |

Approval/rejection requires PENDING; approval also requires images, stock and
available seller/category. Rejection requires a reason. Hiding cancels open
exchange requests. Suspending revokes sessions; unlocking does not restore old
tokens. Categories are hidden instead of deleting historical references.

## Error behavior

400 invalid DTO/extra field/type/price/selection; 401 invalid/expired/revoked token
or login; 403 wrong role or exchange actor/self request; 404 unavailable public
listing or protected resource not owned by caller; 409 duplicate/state/stock/
concurrent change; 429 rate limit/cooldown; 503 email/image provider unavailable;
500 sanitized unexpected error. Public queries never return unapproved listings.

Supabase RLS is enabled on all marketplace tables with no browser-access
policies. Prisma connects with a database owner/backend role that bypasses RLS;
Supabase anon/authenticated SDK access is not a marketplace API.

### Listing detailed address

`POST /products` and `PATCH /products/:id` accept optional `addressLine` (trimmed text up to 300 characters; blank or null clears it). The listing owner receives it in save responses and `GET /users/me/products`. Public listing, favorites and cart serializers omit it. Public `location` remains ward/province; detailed addresses are excluded from PricingContext.
## AI pricing

Authenticated `POST /api/products/pricing-suggestion` returns a validated AI or local baseline suggestion for `SALE`, or `INSUFFICIENT_DATA`. Responses add `marketSources: { internalCount, externalCount }`. See [AI_PRICING.md](AI_PRICING.md) and [EXTERNAL_MARKET.md](EXTERNAL_MARKET.md) for request/response, opt-in external references, policy, fallback and configuration. Prices remain seller-controlled. `FREE_EXCHANGE` is rejected. No listing is modified.


## PR-3A.2 atomic seller acceptance ? isolated sandbox only

`POST /api/seller/purchase-requests/:id/accept` returns 200. Live JWT/session and actual Listing seller ownership are required; ADMIN has no bypass. Strict body: `{expectedVersion, expectedQuoteRevision, expectedQuoteFingerprint}`; fingerprint is 64 lowercase hex characters. No query parameters, actor/status/money/quantity/contact overrides. Foreign and absent requests return the same 404; malformed input400, stale/terminal/stock/consent/integrity conflict409, inactive policy/private key unavailable503, invalid session401. Isolated middleware sets `Cache-Control: no-store` on success and errors. AppModule never mounts this API.

Success allowlist: `{requestId, order:{id,status,paymentMethod,subtotal,shipping,discountAmount,total,items:[{id,productId,sellerId,productName,image,quantity,unitPrice,status}]}}`. No Address/User entities, contact payload, selection/envelope/key/event/binding dump. This response does not grant counterpart contact access.

Serializable transaction (bounded3 known serialization attempts): sorted participant Users SHARE ? Category SHARE ? Listing UPDATE ? PurchaseRequest UPDATE ? owned Address SHARE ? sorted immutable selections/evidence SHARE. Revalidate eligibility, original price/name/quantity commitment, latest quote/fingerprint/confirmation, nonwithdrawn SELF buyer and seller evidence, both encrypted frozen selections, current owned nondeleted Address and coarse terms, and fresh database clock after waits. Overdue locked PENDING requests become EXPIRED and return409; no scheduler. Stock CAS decrements available quantity; zero stock becomes RESERVED. Create one PREPARING Order and one PREPARING item, zero discount/null coupons, backend subtotal plus exactly confirmed shipping, COD declaration only. Meeting addressId is null; addressSnapshot is a coarse Model B delivery/collection summary. ACCEPTED/resolvedAt and immutable TransactionContactBinding commit together; any binding or deferred commit failure rolls back inventory and all new records.

Owned ACCEPTED replay validates the committed one-item financial graph and binding, then returns the original Order/current state even with stale valid preconditions or unavailable Listing. No second allocation, consent capture, binding repair, TTL renewal or existing Order UPDATE lock. Missing/inconsistent Order/item/binding is a controlled409. Other buyers remain PENDING; out-of-stock acceptance409. Supported consent/quote writers must change request version/confirmation atomically with events under the same lock protocol; privileged raw append outside that protocol is not an authorized writer.

Legacy Order mutations deny linked Model B Orders before writes; financial history remains readable under existing ownership/privacy projections. Model B fulfillment/support/contact endpoint/UI, SMTP notifications, scheduler, cart revision, retention/key operations and production activation are outside this PR. Gate1B NOT COMPLETE; CONSENT-01 publication/PRIVACY-01/SUPPORT-01 verification PENDING; CONTRACT-01 activation BLOCKED; Production NO-GO.
