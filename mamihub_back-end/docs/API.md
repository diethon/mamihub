# Mamihub REST API v1

## October 2026 extensions: locations, addresses, chat and account security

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
| GET | `/chat/conversations?cursor=...&limit=30` | Auth; `{items:Conversation[],nextCursor:string|null}`, latest first, max 50 |
| POST | `/chat/conversations` | `{participantId,productId?}`; find/create same pair + product; 201 |
| GET | `/chat/conversations/:id` | Member only; Conversation |
| GET | `/chat/conversations/:id/messages?cursor=...&limit=30` | Member; `{items:ChatMessage[],nextCursor}`, newest first, max 50 |
| POST | `/chat/conversations/:id/messages` | Member; `{type:TEXT|IMAGE,content?,uploadId?,clientId:UUIDv4}`; persisted ChatMessage, 201; 30/minute |
| PATCH | `/chat/conversations/:id/read` | Member; `{messageId?}`, read through visible message, or current latest; monotonic watermark |
| GET | `/chat/unread` | Auth; `{unreadCount:number}` across all conversations |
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

Conversation includes public participants `{user,lastReadAt}`, optional compact
product reference `{id,name,price,listingType,status,image}`, last message, unread
count and timestamps. ChatMessage includes id, conversationId, senderId, type,
content, imageUrl/uploadId nullable, clientId and createdAt. TEXT is trimmed and
requires nonempty content, max 4000 chars; IMAGE requires an owned upload through
existing JPEG/PNG/WebP byte validation and 5MB limit. Sender/clientId uniqueness
makes exact retries idempotent. Self-conversations and foreign reads/writes are
rejected (400/404). Locked participants cannot send (409/401). Products must belong
to the selected peer; no duplicate product snapshot is stored.

Socket.IO namespace `/chat`, transport websocket, same HTTP port. Connect with
`auth:{token:accessToken}` and permitted `FRONTEND_URL` origin; server derives user
room from authenticated identity. Session/user are checked on connection, every
typing event and before each private delivery; periodic checks disconnect expired,
revoked or suspended sessions. REST remains authoritative for history and sends.

| Direction | Event | Payload |
| --- | --- | --- |
| server → client | `message.new` | persisted ChatMessage (only after transaction commits) |
| server → client | `conversation.read` | `{conversationId,userId,lastReadAt}` |
| client → server | `typing` | `{conversationId,active:boolean}`; membership validated, 800ms throttle |
| server → client | `typing` | `{conversationId,userId,active}`; transient, UI expires after 3.5s |
| server → client | `session.invalid` | disconnect; client refreshes through existing REST session policy |

Reconnect invalidates REST queries; pending sends show sending/failed with retry.
Messages render as React text, never injected HTML. No separate notification,
presence infrastructure or barter is added. FREE_EXCHANGE remains giveaway 0đ.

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
| POST /orders/:id/inspection | Buyer, `{accepted:boolean}`, PROCESSING and uninspected | 201 Order |

Totals: `{subtotal,shipping,shippingDiscount,voucherDiscount,total,savings}`.
MVP shipping is **30,000 VND per distinct seller**, discounts/savings are 0.
Only COD is implemented. No real payment, escrow, refunds, courier tracking or
VAT calculation is claimed. Cart supports at most 100 distinct listings.
Unavailable/nonpublic listings are omitted from the visible cart. Quote/checkout
revalidate each selected listing's status, type, seller, category, price and stock.
Prices/totals/discounts/ownership are rejected as extra client fields.

Checkout runs in a serializable Prisma transaction: validate address/cart,
calculate totals, conditionally decrement stock, create order/items/address
snapshots, mark exhausted listings SOLD, clear selected cart items. Concurrent
stock conflicts return 409 (client refreshes/retries explicitly, no silent retry).
Order items retain productName/image/unitPrice even after the listing changes.
Seller projection excludes other sellers' items, buyer userId and full order
total. Accepted inspection moves the order to DELIVERED; rejected inspection
records REJECTED without claiming automatic cancellation/refund.

## Free exchange and reports

| Method / path | Access / request | Success |
| --- | --- | --- |
| POST /exchanges | Auth, `{productId,message?}`, not own FREE_EXCHANGE | 201 Exchange |
| GET /exchanges | Requester or listing owner | 200 page with limited product/requester names |
| PATCH /exchanges/:id | Authorized participant, `{status}` | 200 Exchange |
| POST /reports | Auth, exactly one `{productId}` or `{userId}`, plus `{reason,description?}` | 201 Report |

Exchange: PENDING → ACCEPTED/REJECTED (owner) or CANCELLED (requester).
ACCEPTED → COMPLETED (owner). Accepting rejects other pending requests.
Only one accepted request per listing; completion marks the listing SOLD and
prevents further requests. Free items never enter cart/checkout.
Report reasons: SCAM, SPAM, PROHIBITED_PRODUCT, MISLEADING_INFORMATION,
INAPPROPRIATE_CONTENT, OTHER. Report states: PENDING, REVIEWED, IGNORED.

## Administration

Every `/admin` route requires ADMIN from the live authenticated user record.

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
