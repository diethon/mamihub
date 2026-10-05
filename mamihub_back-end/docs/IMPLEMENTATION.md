# Mamihub backend implementation

The user confirmed on 2026-10-03 that no API contract exists yet. The API will be
defined from `mevabe_front-end/src/types`, pages and `DemoProvider` operations.
Platform roles remain USER and ADMIN; SALE and FREE_EXCHANGE share one Listing.
The existing UI layout and appearance must be preserved.

## Implementation map

All marketplace endpoints use `/api`. IDs are opaque strings. Public lists use
`page` and `limit`, returning `{ items, page, limit, total }`. Entity responses
retain frontend field names. No success envelope is added. Errors use Nest's
`{ statusCode, message, error }` shape; internal errors are sanitized.

| Endpoint group | Module / service | Access | Entities | Frontend consumer |
| --- | --- | --- | --- | --- |
| POST /auth/register, /login, /google | Auth | Public, throttled | User, Session | Register/Login/GoogleButton |
| POST /auth/verify-email, /resend-verification | Auth + Mail | Public, throttled | EmailVerification | OtpVerification |
| POST /auth/forgot-password, /reset-password | Auth + Mail | Public, throttled | PasswordReset, Session | ForgotPassword/OtpVerification |
| POST /auth/refresh, /logout | Auth | Refresh session | Session | API client, Header |
| GET/PATCH /users/me | Users | Authenticated | User | Profile |
| GET /users/:id | Users | Public, safe projection | User | Seller cards/ProductDetail |
| GET/POST /addresses; PATCH/DELETE /addresses/:id | Users | Owner | Address | Checkout/Profile |
| GET /categories | Categories | Public | Category | Home/Explore/CreateListing |
| GET /products, /products/:id | Listings | Public ACTIVE only | Listing, ListingImage | Home/Explore/GuestExplore/ProductDetail |
| GET /users/me/products | Listings | Owner | Listing | Profile |
| POST /products; PATCH/DELETE /products/:id | Listings | Owner, no self approval | Listing, ListingImage | CreateListing/Profile |
| POST /uploads/images; DELETE /uploads/images/:id | Uploads | Owner | Upload | CreateListing |
| GET /favorites; PUT/DELETE /favorites/:productId | Favorites | Owner | Favorite, Listing | Cards/Explore |
| GET /cart; PUT/DELETE /cart/items/:productId | Cart | Owner, SALE only | CartItem, Listing | Cart/Checkout |
| POST /cart/quote | Cart | Owner | CartItem, Listing | Cart/Checkout totals |
| POST/GET /orders; GET /orders/:id | Orders | Buyer; seller projection separately | Order, OrderItem, Address | Checkout/OrderTracking |
| GET /seller/orders | Orders | Seller, own items only | OrderItem | Seller management |
| POST /orders/:id/inspection | Orders | Buyer, valid state | Order | Inspection |
| POST /exchanges; GET /exchanges; PATCH /exchanges/:id | Exchange | Requester/owner, valid transitions | ExchangeRequest, Listing | FREE_EXCHANGE actions |
| POST /reports | Reports | Authenticated | Report | Listing/user report actions |
| GET /admin/stats, /users, /products, /reports, /categories | Admin | ADMIN | Domain entities | AdminPage |
| PATCH /admin/users/:id, /products/:id, /reports/:id | Admin | ADMIN | User, Listing, Report | Moderation |
| POST/PATCH /admin/categories[/:id] | Categories | ADMIN | Category | Category management |

## Scope and gaps

- Password login, registration verification and token-based recovery now use
  NestJS. Default frontend has no automatic mock fallback.
- AdminPage, ReportButton and ExchangePage use real authenticated REST endpoints
  and existing UI primitives. Seller orders use a limited own-item projection.
- Chat, notifications, reviews and recommendation engines are optional under
  AGENTS.md; current demo fixtures do not authorize implementing these services.
  Keep optional demonstrations clearly identified and outside protected data.
- ESCROW_QR and CARD are mock payment options, with no payment provider in the
  brief. Do not mark orders paid or claim escrow/payment processing. Implement
  COD checkout; make unsupported options explicitly unavailable in real mode.
- Distance, verified/sanitized badges and courier data currently come from demo
  fixtures. Do not present these as verified production facts.
- Prisma 7 was explicitly selected for stable transaction and stock support.
  Inspect the supplied database read-only before any migration. Never reset it.

## Implemented and verified

- Modular services, strict DTOs, live JWT/role guards, owner checks, sanitized
  errors, helmet, exact-origin CORS and rate limits.
- Prisma 7 schema, initial constraints/indexes, verification attempt migration
  and backend-only Supabase RLS migration. All three migrations were applied
  after inspecting the initially empty supplied public schema; no reset/drop.
- Rerunnable development seed (categories applied; demo/admin opt-in).
- React API client and TanStack Query integration for all MVP domains. Existing
  component styles retained; order views use immutable API snapshots.
- Swagger request/query/response schemas plus [complete contract](API.md).
- 27 business/config unit tests, 10 HTTP/database tests and 4 Playwright live
  browser/API/database flows. Fixtures are isolated and cleaned by ID.
- SMTP verification and Cloudinary ping succeeded. Supabase anon role sees zero
  User rows with RLS; backend HTTP tests still pass using its database role.

## External checks and intentional exclusions

Live Cloudinary upload/persistence/resource cleanup also passed. Mailbox
delivery and real Google consent/login are manual checks. Browser tests mock
only email/image providers. No production
deployment was performed. QR/card/escrow, automated refunds, real courier
tracking, reviews, recommendations and advanced analytics are excluded. Chat is now an MVP feature; see the October 2026 extensions in API.md.
Prisma CLI transitive npm audit advisories remain upstream; no unsafe forced
major dependency change was applied.
