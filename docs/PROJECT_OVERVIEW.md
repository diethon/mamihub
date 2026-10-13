# Mamihub — Project overview

**Current source13/10/2026 — sandbox buyer API:** PR-2C.2 có PurchaseRequestsController/Service/DTO cho create/own list/own detail/cancel, internal immutable buyer selection và atomic SELF consent evidence. Chỉ isolated test module trong `test/` đăng ký controller với real JWT/session và synthetic guarded policy; production AppModule/Frontend checkout không import hoặc gọi flow này. Không Order/stock/cart writes, seller quote/accept/contact API hoặc scheduler. Target architecture và activation blockers vẫn giữ; [contract12.9](PR_2C1_IMPLEMENTATION_SPEC.md), [baseline21](BASELINE_TEST_REPORT.md).

**Privacy source/target clarification12/10/2026:** [PRIVACY-01 review](PRIVACY_01_REVIEW.md) xác nhận current seller/admin order responses trả rộng legacy addressSnapshot; chưa có7-day contact endpoint/window, server consent events hoặc assigned-case authorization. Public product serializer bỏ detailed addressLine/phone/email scalars, nhưng free text/images vẫn có rủi ro volunteered PII; địa chỉ nhập tin được nhớ trong localStorage. Target Model B giữ core C1 đã implement, private contact/consent storage riêng PR-3C, case exceptions PR-3D; new linked Order không nên copy rawcontact vào generic financial JSON. Đây là PROPOSED implementation design, không feature đang chạy/approval schema mới. [Notice](MAMIHUB_PRIVACY_NOTICE_DRAFT.md) DRAFT; [decision packet](PRIVACY_01_OWNER_DECISIONS.md) PENDING. Gate1B/C2/3A/Production giữ blocked/NO-GO.

**Consent update11/10/2026 — DR-A12 SELF_ONLY APPROVED:** Model B MVP chỉ buyer dùng contact/delivery của chính mình qua affirmative declaration; không third-party recipient form/OTP/SMS/extra accounts. 3 exact Vietnamese copies và content identifier `mamihub-transaction-contact-v1` OWNER APPROVED, **NOT LIVE/NOT IMPLEMENTED**, ở [registry2c](PRODUCT_DECISIONS.md)/[consent contract3](1B_OPEN_DECISIONS.md). Owned Address/profile name không identity/phone verification, recipientKind SELF là server-recorded declaration future, không feature source đã có. THIRD_PARTY deferred/not required blocker; capture/notice/publication/legal/privacy/support pending. PR-1A/2A/2B/2C.1 COMPLETE giữ, core15/33 tests untouched; Gate1B NOT COMPLETE, C2/3A BLOCKED, Production NO-GO. DR-A11 postcommit contact/tel/copy/no-store/7d/case exceptions/no Chat không đổi; source/API/UI chưa enforce SELF Model B, no activation ở task này.

**Source update 11/10/2026 — scoped PR-2C.1:** PurchaseRequest core schema + 2 enums + nullable Order link/Address expansion hiện có trong working tree; migration 15 chỉ được kiểm thử PostgreSQL sandbox. Không PurchaseRequest service/controller/API/frontend hoặc private contact/consent storage. Current traffic vẫn legacy checkout; target Model B chưa activated. Các phát biểu “chưa có schema/PR-2C.1 BLOCKED/no scoped unlock” của audit/review trước bên dưới được supersede riêng bởi [DR-T06](PRODUCT_DECISIONS.md). Full1B NOT COMPLETE, PR-2C.2/3A BLOCKED, Production NO-GO. [Baseline mục 15](BASELINE_TEST_REPORT.md) là evidence mới, không sửa historical results.

Ngày audit: 09/10/2026 (Asia/Saigon). Phạm vi: working tree tại `D:\FPTU\mevabe-ecomerce`, base commit `e0212e9ea147d201e357caa5d6455452db91d209`. Có nhiều file modified/untracked trước audit; commit này **không đại diện toàn bộ source đang được đánh giá**. Báo cáo dựa trên source hiện tại, không lấy README làm bằng chứng tính năng chạy được.

Đọc cùng [Production audit](PRODUCTION_READINESS_AUDIT.md), [Deployment runbook](DEPLOYMENT_RUNBOOK.md) và [Production fix plan](PRODUCTION_FIX_PLAN.md). Các bước audit/scope trước chỉ sửa tài liệu; cập nhật 10/10/2026 có thêm PR-1A frontend Chat cleanup và tests độc lập. Không sửa backend nghiệp vụ, schema/migration/dependency hoặc deploy; migrations lịch sử chỉ chạy lại trên PostgreSQL sandbox để kiểm thử, không database thật.

**Target Model B APPROVED** theo [PRODUCT_DECISIONS.md](PRODUCT_DECISIONS.md). Source bên dưới vẫn checkout tạo Order/trừ kho trước seller accept: **legacy baseline**, không target giao dịch mới. PurchaseRequest cho SALE chưa có schema/module/API/frontend, chưa migration/test/deploy. Model A REJECTED cho new traffic; đơn cũ và migration history bảo toàn. Audit cũ ghi source tại thời điểm đọc, không override decision mới.

**Update11/10/2026 — Gate1B approvals/static review:**11 business records APPROVED amended, [approval/open blockers](1B_OPEN_DECISIONS.md); PR-2A/2B COMPLETE working tree theo baseline13–14. Contact name/phone/address theo handover, ordinary completed view≤7d và necessary case access exception, seller COD responsibility, lifecycle/replay/cancel/return/free recovery business đã chốt. Consent wording/live version, legal/operational retention90d/backup, actual support channel/operator/capacity vẫn PENDING. **1B APPROVED WITH OPEN BLOCKERS / NOT COMPLETE, PR-2C.1 BLOCKED**. [Schema spec](PR_2C1_IMPLEMENTATION_SPEC.md) chỉ chuẩn bị technical design, no schema/migrations/Model B runtime.

**Contact Handover UX APPROVED11/10:** buyer/seller xem contact cần thiết ngay sau final seller accept+Order commit trong transaction detail, tel/copy actions; seller address chỉ delivery-to-address, meeting no home address/third delivery method. Dedicated backend participant API/no-store/consent/private allowlists + case-specific admin audit theo spec11; proposed TransactionContactCard chưa source. Current seller page là list-expanded cards/full legacy addressSnapshot, chưa seller contact detail endpoint/new consent/storage. Core static review PASS candidate, CONSENT/PRIVACY/SUPPORT và dependent CONTRACT sign-off blocked; no runtime/schema activation.

## 1. Phạm vi Production MVP đã quyết định

**DR-A10 APPROVED — không Coupon/Voucher:** Source checkout/quote reject couponCode/new discount0; coupon Admin API/UI không mounted. Coupon/CouponRedemption/schema/migrations/audit/historical snapshots giữ. Target B authoritative subtotal=Σ(unitPrice×quantity), discount0,total=subtotal+confirmed fee; no coupon intent/quota/discount allocation. Collector/declaration/return business APPROVED1B-01/02/09 ngày11, exact operating evidence/support/consent/retention execution còn blocker. No Model B implementation ở task này; historical coupon baseline10 và PR-1A evidence giữ.

Mamihub **không triển khai nhắn tin trực tiếp giữa người mua và người bán**. Không tích hợp ChatModule, ChatProvider, ChatPage, Socket.IO hoặc WebSocket cho Chat; không thêm socket proxy, Redis/shared adapter, unread polling hoặc notification center dựa trên Chat. P1-001/P1-002 cũ chuyển thành ghi chú ngoài release, không phải blockers. Đây là quyết định scope, không phải yêu cầu sửa bằng cách bật Chat.

Giữ authentication/profile, listing/moderation/search, favorites/cart, đơn COD và seller fulfillment, email xác minh/reset/thông báo đơn hàng, trao đổi 0đ qua ExchangeRequest, reports/categories/admin. AI pricing có baseline là tùy chọn; paid external search cần quota/budget trước khi bật. Không mở rộng reviews, carrier/payment, buyer coupon hoặc notification center chỉ để hoàn tất release.

Source/dependencies/schema/migration Chat cũ vẫn được giữ. Không xóa Conversation, ConversationParticipant, ChatMessage, relations hoặc RLS/FK lịch sử, không tạo drop migration. CTA/copy frontend cần sửa ở đợt sau được liệt kê tại P2-011 và đợt 1 của fix plan; chưa sửa UI ở bước này.

## 1a. Hệ thống thực tế

Mamihub là marketplace mẹ và bé, một tài khoản `USER` vừa mua vừa bán; `ADMIN` là role còn lại. Backend monolith NestJS cung cấp REST, Prisma truy cập PostgreSQL. Supabase là đích hosting được cấu hình/tài liệu hướng tới; audit không kết nối để xác nhận database đang chạy trên Supabase hay schema đã migrate.

Một model `Listing` phục vụ `SALE` và `FREE_EXCHANGE`. Routes vẫn dùng từ `products`, các foreign key thường tên `productId`; đây là tên API/field của cùng Listing, không phải hai hệ thống sản phẩm riêng.

Frontend chạy **MarketplaceProvider gọi API thật** (`mamihub_front-end/src/App.tsx:16`, `src/context/MarketplaceProvider.tsx`). `DemoContext`/`DemoState` vẫn được dùng làm interface thích nghi cho UI. `DemoProvider` còn trong source nhưng không mount từ App. Các file `data/mock` gồm cả dữ liệu mẫu và nội dung trình bày tĩnh; không nên kết luận mọi màn hình mock chỉ vì import có chữ mock. Home/ProductDetail thay dữ liệu sản phẩm bằng dữ liệu API, và ẩn testimonial mẫu ở mode API.

## 2. Stack và phiên bản

Các phiên bản sau lấy từ `package-lock.json` hiện tại, không chỉ range trong package.json:

| Thành phần | Thực tế |
| --- | --- |
| Runtime kiểm tra tại máy audit | Node 22.22.3, npm 10.9.8, Windows PowerShell |
| Frontend | React/React DOM 19.3.0, TypeScript 6.0.3, Vite 8.3.2 |
| UI | Tailwind 4.3.3, Radix/shadcn primitives, lucide-react, Sonner |
| State/forms | TanStack Query, React Hook Form, Zod; React Router |
| Backend | NestJS core 12.1.2, Express adapter, TypeScript 6.0.3 |
| Database | Prisma client/CLI/adapter-pg 7.10.0, pg 8.23.1, PostgreSQL |
| Security | argon2 0.45.1, Nest JWT, class-validator/class-transformer, Helmet, throttler 6.7.1 |
| External | Cloudinary 2.11.0, Nodemailer 10.0.13, Google auth library, fetch OpenRouter |
| Legacy ngoài release | Socket.IO 4.8.4 và source Chat còn trong repository; không tích hợp Production MVP |
| Testing | Backend Vitest 4.1.11; frontend Playwright 1.63.0, ESLint; backend oxlint |
| Deployment source | Multi-stage Docker, Node 22.22.3 Debian slim, Caddy 2.11.2 Alpine, Compose |

Frontend không có Vitest script/dependency trực tiếp trong package hiện tại. Không có workspace package manager, shared package hoặc backend repository abstraction riêng được tìm thấy. Hai app có package/lockfile riêng. Một dependency React xuất hiện ở lockfile backend do tooling; backend nghiệp vụ không phải React app.

## 3. Current Architecture — source hiện có, không Chat

```mermaid
flowchart LR
    U[Browser React SPA] -->|fetch Bearer JWT /api| C[Caddy ingress và static files]
    C -->|/api giữ nguyên prefix| N[NestJS AppModule]
    N --> G[Throttle + JWT session + Roles guards]
    G --> V[DTO ValidationPipe]
    V --> S[Controllers và services]
    S --> P[Prisma 7 adapter-pg]
    P --> DB[(PostgreSQL / Supabase dự kiến)]
    S --> CL[Cloudinary ảnh]
    S --> SMTP[SMTP Nodemailer]
    S --> GOOGLE[Google ID token verification]
    S --> AI[OpenRouter AI và web search tùy chọn]
    S --> LOC[Provinces API và Photon]
    AI --> CACHE[(ExternalMarketCache)]
```

Nginx không phải reverse proxy hiện hữu. Caddy vừa phục vụ static frontend vừa terminate HTTPS và proxy REST. Không có container PostgreSQL trong Compose; database ở ngoài VPS app stack. Không tìm thấy Redis, job worker, message broker, payment gateway, shipping-provider integration, Sentry hoặc CI workflow được check-in.

Backend mặc định bảo vệ route; `@Public()` mở các route công khai. Controller nhận identity qua `@CurrentUser()`, service truy cập Prisma trực tiếp. `configureApp` đặt `/api`, exact-origin CORS, Helmet, validation whitelist/transform/forbidNonWhitelisted, filter lỗi và shutdown hooks. Swagger được tạo khi bootstrap; Caddy chặn ingress docs/test routes.

### 3a. Target Architecture — per-product Model B, chưa implement

Approval **10/10 và11/10/2026**, nguồn [PRODUCT_DECISIONS.md](PRODUCT_DECISIONS.md): per-Listing/whole qty/48h/independent buyer requests; pending noallocation; approved replay/pending dedup+active allocated Order gate, one accepted Order/item both PREPARING. Seller responsibility/direct or real COD carrier/confirmed fee/no discount; delivery/contact/consent material changes reconfirm. Direct meeting mapped SELLER_DELIVERY + address-required flag technical recommendation, no third method/home Address requirement; exact Prisma/SQL/API chưa source. Private snapshot storage/case/retention execution còn blocker, không nhầm partial technical readiness thành1B COMPLETE.

```mermaid
flowchart LR
    B[Buyer React] -->|One Listing + quantity; no allocation| API[NestJS REST]
    API --> PR[(PurchaseRequest core schema exists - API deferred)]
    S[Own seller] -->|Propose method and explicit fee| Q[Server quote revision - PENDING]
    Q -->|Exact price / quantity / method / fee| B
    B -->|Confirm latest revision| C[buyerConfirmedRevision - no Order]
    C --> PR
    S -->|Final accept| TX[Auth / server expiry / latest consent / transaction]
    PR --> TX
    TX -->|Conditional quantity allocation| L[(Listing.stock)]
    TX -->|One atomic commit| O[(One Order + one OrderItem per accepted request)]
    TX --> A[ACCEPTED + unique Order link]
    O --> E[Status email links - no full contact]
    O --> PC[Private contact API - backend participant and consent gate]
    PC --> CC[Transaction detail contact card - call and copy]
    PR -->|48h PENDING expiry / restart catch-up| X[EXPIRED - no stock release]
    F[FREE_EXCHANGE] --> R[ExchangeRequest independent - no SALE TTL]
    OLD[Legacy allocated multi-seller Orders] --> HIST[Existing compatible read / fulfillment]
    O --> HIST
```

Nếu quote đã được confirm và không đổi, không cần confirm lại. Price/quantity/method/ship fee/address/material terms đổi làm consent cũ không hợp lệ; đề xuất revision/CAS, không thêm nhiều enum. Seller quote không là ACCEPTED/reservation. Thiếu quantity không auto partial accept; A accept/B reject độc lập cả khi cùng seller/cart. Concurrent stock1 accept chỉ một committed allocation/Order; accepted replay không allocate/create lần2.

| Source đang chạy | Target và status |
| --- | --- |
| Checkout POST/orders tạo Order/phân bổ kho ngay; legacy fee30k/seller | Pending per-product requests no allocation; final seller accept mới commit, negotiated confirmed shipping, no fixed fee |
| Có Order/OrderItem/ExchangeRequest, chưa PurchaseRequest | Request/status/direct listingId/quantity + nullable unique Order.purchaseRequestId proposal; không RequestItem/parent table nếu không có lý do |
| Order một buyer/multiple sellers | APPROVED1B-07 one new Order/item/accepted request, both PREPARING; old defaults/multi-seller/history giữ, no conversion |
| New checkout/quote reject coupons, discount=0; historical discount còn đọc | Model B subtotal=unitPrice×quantity, discountAmount=0, total=subtotal+shippingFee; snapshots immutable |
| Legacy seller PROCESSING nhận full addressSnapshot; required addressId, buyer thiếu seller logistics | Conditional address/direct handover fields APPROVED1B-03; nullable address expansion/origin-aware reader + separate private consent storage proposed; exact wording/retention/support verification PENDING |
| Chưa request expiry/job | TTL **48h APPROVED**, server time; no refresh/retry/requote extension, EXPIRED no inventory mutation, bounded scan/startup catch-up proposal |
| Old buyer cancel PROCESSING / seller reject PREPARING / receive return | Legacy giữ; target1B-08–11 business APPROVED cancel-request/physical resellable return/no automatic stock/refund/free recovery; named actions/case schema chưa implement |

React/NestJS/Prisma/PostgreSQL-Supabase, Compose+Caddy, VPS2GB giữ. FREE_EXCHANGE/email riêng; no Chat/Socket.IO/coupon/online-payment/escrow/carrier API/Redis/broker. Paid AI chỉ quota/concurrency/budget/fallback đã kiểm thử.

**1B APPROVED WITH OPEN BLOCKERS / NOT COMPLETE**:11 business contracts approved; CONSENT-01/PRIVACY-01/SUPPORT-01 và dependent CONTRACT-01 còn xác minh. Full1B vẫn trước2C/3A, no scoped unlock. PR-1A/2A/2B đã có evidence working tree; Model B chưa code. New schema spec phân biệt DB at-most-one Order FK/unique với exactly-one item/stock transaction service invariant; proposed locks/replay/nullable legacy compatibility chưa runtime proof.

## 4. Repository và module inventory

Quét inventory: 141 file backend `src` (8.985 dòng, loại thư mục generated), 267 file frontend `src` (20.367 dòng), 14 thư mục migration SQL và một migration lock. Số dòng gồm tests, stylesheet, JSON và source; không phải số dòng nghiệp vụ đã review thủ công từng dòng.

```text
AGENTS.md                       quy ước gốc
compose.production.yml          backend, frontend/Caddy, migrate profile tools
deploy/                         env template, manual deploy, release check lịch sử
docs/                           overview, audit, runbook và fix plan
mamihub_back-end/
  src/common/                   auth guards, serializers, filter, pagination, OpenAPI
  src/config/                   startup env validation
  src/database/                 singleton PrismaService và lifecycle
  src/generated/prisma/         generated client (không chỉnh tay)
  src/modules/                  domain controllers/services/DTO/module
  prisma/schema.prisma          22 models, enums và relations
  prisma/migrations/            14 migrations (03–08/10/2026)
  prisma/seed*, *catalog*        development fixtures/import helpers
  test/                         DB HTTP E2E và browser harness, external debug tools
mamihub_front-end/
  src/api/                      REST client, typed facades, pricing NDJSON reader
  src/context/                  MarketplaceProvider, legacy demo, unmounted chat
  src/pages/, components/       actual screens, shadcn UI, forms và static content
  src/routes/                   AppRoutes và screen metadata
  src/lib/, hooks/, types/       conversion, helper và duplicated API-facing types
  src/data/mock/                legacy data và view content còn import
  tests/, scripts/              Playwright mock suites và API DB harness
  public/assets/, stitch-export/ static assets và reference design (nếu có ở app)
```

| Backend module | Vai trò | Runtime AppModule |
| --- | --- | --- |
| Auth + Mail | Register/login, OTP, reset/change password, Google, JWT/session, SMTP | Có, Mail qua imports |
| Users | Public profile, private me, owned avatar, structured addresses | Có |
| Locations | Tỉnh/xã validation; Photon autocomplete/detail | Có |
| Categories | Public category list; admin create/update/hide | Có |
| Listings | Public browse/detail, own listings, create/edit/state/soft delete | Có |
| Favorites | Unique upsert/remove/list | Có |
| Cart | Cart ownership, quantities, quote và authoritative totals | Có |
| Orders | Checkout COD, buyer history, seller fulfillment lifecycle | Có |
| Exchange | Request, accept/reject/cancel/complete | Có |
| Reports | Report listing/user | Có |
| Admin | Dashboard/users/listings/orders/reports/audit log | Có |
| Coupons (legacy) | Giữ service/source/data; không coupon CRUD runtime, không eligibility/redemption mới | Module provider còn qua Cart/Orders imports để giữ constructor compatibility; controller không registered |
| Pricing | Internal comparable SQL, market cache/search, deterministic pricing + AI reason selection | Có |
| Chat (legacy, ngoài release) | Source conversations/messages/read/typing được bảo toàn | **Không tích hợp**; không đưa vào acceptance scope |

## 5. API architecture và contract

Các paths release trong bảng đều dưới `/api`; Socket.IO/Chat không thuộc API release. Đây là nhóm endpoint chính; decorator trong `src/modules/*/*.controller.ts` là nguồn canonical, không phải bảng OpenAPI được bổ sung thủ công.

| Nhóm | Contract chính | Identity/quyền |
| --- | --- | --- |
| Auth | POST register/login/google/refresh/logout/verify-email/resend-verification/forgot-password/reset-password; PATCH change-password | Public auth endpoints; change-password cần JWT; 6/IP/phút mỗi handler |
| User | GET/PATCH users/me; GET users/:id; GET users/me/products | Own identity cho me; public profile chỉ serializer public |
| Address | GET/POST addresses; PATCH/DELETE addresses/:id, chọn default | Query/write theo userId authenticated |
| Listing | GET products, GET products/:id; POST/PATCH/DELETE products; PATCH products/:id/state | List/detail public; write owner, status input chỉ DRAFT/PENDING |
| Category | GET categories; GET/POST/PATCH admin/categories | Public list không hidden; write ADMIN |
| Cart | GET cart; PUT/DELETE cart/items/:productId; POST cart/quote | Owned cart; SALE ACTIVE allowCod, stock và quantity kiểm tra lại |
| Favorite | GET favorites; PUT/DELETE favorites/:productId | Owned favorite, compound PK |
| Orders | POST/GET orders; GET orders/:id; POST inspection/cancel, cả variant sellers/:sellerId | Buyer owns order; path sellerId là chọn group của order đã owned |
| Seller orders | GET seller/orders; POST seller/orders/:id/action | Seller chỉ nhóm items của chính mình |
| Exchange | POST/GET exchanges; PATCH exchanges/:id | Requester create/cancel; owner accept/reject/complete |
| Report | POST reports | Một listing hoặc user, không cả hai |
| Admin | GET stats/dashboard/users/products/orders/reports/audit-logs; PATCH users/products/reports | @Roles('ADMIN') backend |
| Upload | POST uploads/images multipart files; DELETE uploads/images/:id | 1–8 JPEG/PNG/WebP, mỗi ảnh ≤5 MiB, owned upload |
| Pricing | POST products/pricing-suggestion | JWT; 10/IP/phút; JSON hoặc NDJSON progress/result/error |
| Locations | GET locations/provinces, locations/provinces/:code/wards; GET locations/autocomplete, locations/places/:id | Provinces/wards public; autocomplete/detail cần JWT, autocomplete30/IP/phút; provider-backed |

Pagination REST thường `{items,total,page,limit}`; `PaginationDto` page ≥1, limit ≤100. Lists favorite/categories/addresses trả array. Success trả entity/view hoặc `{message}`; không có global success envelope. Nest mặc định POST 201, một số auth và pricing explicit 200. Validation/business errors dùng 400/401/403/404/409/429/503. Prisma P2002/P2025/P2034/P2003 được map; lỗi khác trả generic 500, không gửi raw Prisma error.

Frontend `api<T>` là assertion type lúc compile, không runtime validation toàn bộ response. API client single-flight refresh khi 401; TanStack Query staleTime 30 giây, retry 1. Loading/error/retry shell có trong AppRoutes/MarketplaceProvider; mutation có toast và invalidation. Private datasets được nạp khá rộng trên mỗi authenticated non-admin page (audit P2-001).

## 6. Authentication và authorization

Password dùng Argon2 (không override algorithm/cost trong source). Login kiểm tra suspended và verified email; dummy hash giảm khác biệt xử lý account không tồn tại. Google dùng ID credential phía browser, backend `verifyIdToken` với audience `GOOGLE_CLIENT_ID`, yêu cầu verified email. Không phải redirect OAuth callback/custom state flow; không tự link email trùng account cũ.

Access/refresh JWT HS256, secrets khác nhau, issuer `mamihub`, audience `mamihub-api`, token type, session ID và random jti. Database lưu SHA-256 refresh token, rotate bằng conditional update; reused refresh revokes session. Mọi protected HTTP request đọc session/user hiện tại, nên suspension/revocation/role database có hiệu lực. Reset token ngẫu nhiên 32 bytes, hash trong DB, single-use và expiry; reset/change password revoke sessions. OTP sáu chữ số, HMAC, tối đa 5 attempts, resend cooldown, Serializable transaction.

Frontend lưu cả tokens ở sessionStorage; backend không set auth cookies. `credentials: include` hiện không tạo cookie-auth flow. CSRF truyền thống qua tự động gửi auth cookie chưa áp dụng; XSS có thể đọc tokens. Cần review CSP và retention như audit P2-003. Không tìm thấy role BUYER/SELLER, protected Supabase SDK database write, raw SQL unsafe helper hoặc dangerouslySetInnerHTML trong source app đã quét.

## 7. Luồng source hiện tại/legacy trước Model B

### SALE và người bán

```mermaid
sequenceDiagram
    participant B as Buyer
    participant API as NestJS
    participant DB as PostgreSQL
    participant S as Seller
    B->>API: PUT cart item (không giữ hàng)
    B->>API: POST orders (addressId, productIds, COD)
    API->>DB: Serializable transaction với retry P2034
    API->>DB: Validate cart/address/listing; tính giá và phí
    API->>DB: Conditional stock decrement; hết stock => RESERVED
    API->>DB: Create Order/OrderItems + snapshot; xóa cart đã chọn
    DB-->>API: Commit
    API-->>B: Order view
    API->>API: Fire-and-forget email sau commit
    S->>API: ACCEPT => PREPARING hoặc REJECT => CANCELLED
    S->>API: SHIP => SHIPPING
    B->>API: Nhận => DELIVERED; từ chối => RETURN_REQUESTED
    S->>API: RECEIVE_RETURN => CANCELLED + trả stock
```

Phí ship hiện cố định 30.000đ/mỗi seller, backend authoritative. Order một buyer có nhiều sellers; OrderItem snapshot giá/tên/ảnh/seller và state từng nhóm. `fulfillmentViews` phân bổ shipping và coupon discount; `payableTotal` bỏ nhóm CANCELLED, `totals` giữ snapshot checkout. Không có thanh toán điện tử, escrow, giải ngân, tracking carrier hoặc refund integration; `shipmentIds` trả array rỗng.

Với stock=1, một buyer thắng checkout; buyer khác chưa tạo được đơn. Seller không nhìn thấy queue nhiều order requests cạnh tranh cho chính đơn vị hàng đó. Stock>1 cho phép nhiều đơn đủ số lượng; seller accept/reject từng seller group. Đây là reservation lúc checkout, không phải reservation lúc seller accept. Không có expiry/worker tự trả reservation. Xem P1-003 và mục concurrency trong audit.

Listing create/edit về PENDING hoặc DRAFT; admin duyệt PENDING thành ACTIVE hoặc REJECTED; owner mark SOLD/HIDDEN, delete mềm. Không có enum APPROVED riêng. Public browse chỉ ACTIVE và category/seller hợp lệ; detail cho ACTIVE/RESERVED/SOLD. Mọi edit được review lại. Lỗ hổng invariant khi có order hoặc request cũ xem P1-004/005.

### FREE_EXCHANGE

Listing FREE_EXCHANGE không Cart/SALE Order. Owner accept một người và reject other pending; standard complete SOLD/stock0. Existing SQL partial uniques bảo vệ open requester/listing và single accepted recipient; PR-2B type/eligibility/stock-CAS + service409 đã verified. Admin hide giữ request, accepted unavailable completion vẫn blocked. Accepted recovery/no-show business APPROVED1B-11 nhưng named workflow/case chưa implement, no48h/free autorestock/rejected resurrection. UI/API hiện hữu vẫn current REST flow, không Claim new contact/recovery đã có.

### Admin và profile

Admin hiện tại có dashboard, moderation, users lock/unlock, reports, categories, orders view và audit logs. Coupon quản trị không còn API/UI trong MVP; source cũ giữ lại, audit/order lịch sử vẫn đọc được. RolesGuard dùng role từ DB; suspension chặn phiên đang chạy. Không tìm thấy API self-edit role. Không có workflow thay role admin trong app; bootstrap admin là thao tác vận hành có kiểm soát.

Profile/address/avatar gọi backend thật; upload phải owned, FK Restrict bảo vệ ảnh đã attach. Public serializers bỏ email/password/session và detailed listing address. Seller order view không trả items/total seller khác, nhưng trả toàn bộ addressSnapshot của buyer (cần thu hẹp P2-010).

## 8. Database overview

22 models trong Prisma:

| Cụm | Models và relationships |
| --- | --- |
| Identity | User → Session, EmailVerification, PasswordReset, Address, Upload |
| Marketplace | Category → Listing → ListingImage; User là seller; Upload liên kết ảnh/avatar |
| Buyer | User + Listing → Favorite, CartItem (compound PK); User → Order → OrderItem → Listing |
| Exchange/report | ExchangeRequest → Listing + requester User; Report → reporter và optional Listing/target User |
| Admin/promotion | Coupon → Order/CouponRedemption; AdminAuditLog optional actor User |
| AI cache | ExternalMarketCache unique cacheKey/provider, expiry index |
| Legacy Chat giữ nguyên | Conversation → Participant/User + ChatMessage/User/Upload; không phục vụ release MVP |

Unique: email/googleId, listing slug, category slug, upload publicId, favorite/cart pair, conversation key, message sender/clientId, coupon code/redemption orderId, cache key/provider. Migration-only constraints cần giữ: một live default Address/user (partial unique), verification attempts 0–5, Listing stock nonnegative. Schema-only `db push` không thay thế migration history vì không biểu diễn hết các constraints này.

Các bảng đã được bật RLS qua migrations, kể cả chat/cache/coupon/audit mới; không có policies trong migrations. Ý định là Data API anon/authenticated không truy cập, backend DB role phù hợp mới dùng được. Chưa kiểm chứng grants, policies/drift, role thực tế hoặc migration state của database đang có. `OrderItem. sellerId` là snapshot string không có FK User; product/user relations còn lại giữ referential integrity qua FKs. Listing/address thường soft delete để giữ lịch sử.

Migrations 03–08/10 thêm initial schema, OTP attempts, RLS, chat/address/default constraints, avatar upload, FK Restrict, location, metadata/addressLine, market cache, admin/coupon/audit, enum order lifecycle, rồi item lifecycle/data backfill/stock CHECK. Enum addition và migration dùng enum mới được tách file. Không chạy migration/diff against DB trong audit này.

## 9. External integrations và isolation

| Provider | Failure handling source | Giới hạn/production caveat |
| --- | --- | --- |
| OpenRouter pricing | Timeout; missing key/non-2xx/invalid output => baseline | Model chỉ chọn reasonCodes đã approved, không điều khiển giá/stock/order |
| Market search OpenRouter hoặc HTTP JSON | Timeout, validation/matching, dedup, outlier filter, fallback | Cache PostgreSQL có TTL tốt/xấu/single; không có budget/global concurrency gate |
| Official retail verification | Chỉ một domain/product family allowlist, public IPv4 DNS pinned, no redirect, 2,5s/384KiB | Xác minh trực tiếp rất hẹp (Chilux cot), không xác minh mọi merchant |
| Cloudinary | MIME + magic bytes, timeout 15s, generic 503; rollback một ảnh nếu DB create fail | Nhiều ảnh có thể thành công một phần; chưa có lifecycle cleanup durable |
| SMTP | TLS/requireTLS, connection/socket timeout, generic errors | Register/verify bị phụ thuộc mail; order email sau commit không rollback order, chưa durable retry |
| Google | verify audience/verified email, sanitized auth failure | Live consent/origins chưa kiểm chứng |
| Provinces API | 5s, cache 24h, coalesce requests, stale fallback nếu đã có data | Cold start/provider outage chặn validation address/listing/profile structured |
| Photon | 5s, cache/selection 10 phút, map prune ≤500, coalesce | Manual address input fallback; không phải shipping verification |

AI giá được tính từ deterministic baseline/market statistics và original-price rule; AI chỉ sắp xếp lý do tiếng Việt đã được backend chọn. Provider response/cached evidence đều validate. Không đưa user/entity/image nguyên khối vào OpenRouter. User vẫn phải được nhắc rằng gợi ý không bảo đảm bán được; live accuracy chưa được kiểm chứng.

## 10. Legacy Chat ngoài release và mức hoàn thiện

ChatService/gateway/client/UI tồn tại nhưng chưa nối vào production entrypoints. Giữ trạng thái không active: không import ChatModule, mount ChatProvider/register ChatPage hoặc proxy Socket.IO. Không có công việc sửa handshake/auth/unread/N+1/scale-out Chat cho MVP. P1-001/002 không còn production blockers; các bảng/migrations/data legacy vẫn cần bảo toàn và access control trong full migration/backup.

Không có persisted Notification model/service/API. Email đơn hàng buyer/seller vẫn là tính năng release cần kiểm chứng delivery; toast là phản hồi UI. Không dùng Chat để thay email hoặc hoàn tất FREE_EXCHANGE. Request create/accept/reject/cancel/complete tiếp tục hoạt động qua REST.

Frontend còn nút “Nhắn người bán” ở Cart và copy giao nhận ngụ ý liên hệ ở ProductDetail/Checkout/Help; các legacy components khác đang ẩn/unmounted. P2-011 phân biệt từng vị trí và đề xuất gỡ CTA/thay copy. Help đã yêu cầu mô tả cách giao nhận trong listing; ExchangePage theo dõi trạng thái nhưng chưa có structured handover/contact channel sau accept. Cần chốt policy bàn giao/chi phí/khôi phục không Chat ở đợt 1/3 của fix plan, không tự công khai điện thoại/email hoặc thêm kênh chưa có trong code.

Core auth/catalog/moderation/cart/COD/exchange/profile/admin/pricing đã có source và frontend integration thực. Production readiness còn phụ thuộc sửa invariants, dọn CTA/copy không đúng scope, kiểm chứng DB/migrations/concurrency/restore và live providers. Build qua không chứng minh GO; scope Chat đã loại dứt khoát, kết luận còn lại ở audit.
