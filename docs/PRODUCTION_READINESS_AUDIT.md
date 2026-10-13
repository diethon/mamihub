# Mamihub — Production readiness audit

Ngày 09/10/2026. Working tree ở base commit `e0212e9ea147d201e357caa5d6455452db91d209`, nhiều thay đổi modified/untracked có sẵn. Cập nhật scope theo quyết định: Production MVP không Chat; xem [fix plan](PRODUCTION_FIX_PLAN.md). Chỉ cập nhật bốn reports trong `docs/`, không sửa source, dependency, database hoặc deploy. Đường dẫn bằng chứng tương đối root repository; line numbers là trạng thái lúc đọc source, có thể đổi khi sửa sau này.

## 1. Executive summary

**Kết luận: NO-GO cho public Production ở trạng thái hiện tại.** Phần lớn core marketplace có API thật, backend authority và tests. Chat đã loại khỏi release, không tích hợp backend/frontend/ingress; CTA/copy còn sót là cleanup UI, không phải yêu cầu bật Chat. Reservation không expiry; thiếu invariant giữa listing edits và đơn/request chưa kết thúc. Deployment thực, migration history của DB hiện hữu, RLS/grants và backup restore chưa kiểm chứng.

Không phát hiện P0 đã đủ bằng chứng trong lượt audit này; điều này không chứng nhận không có P0 trên môi trường chưa truy cập. Counts của **findings độc lập**, không phải số npm advisories:

| P0 | P1 | P2 | P3 | Tổng |
| --- | --- | --- | --- | --- |
| 0 | 5 | 11 | 2 | 18 |

P1-007 là acceptance gate vận hành **chưa kiểm chứng**, không phải khẳng định production đã mất dữ liệu. P1-003–006 xác minh điều kiện code/config; tái hiện end-to-end với PostgreSQL/VPS chưa chạy. **P1-001/P1-002 đóng ngoài scope, không thực hiện, không tính blockers.** Giữ ID cũ để trace. P3-003 chuyển thành P2-011 vì nút Chat còn hiển thị trong Cart cần sửa trước public; counts chỉ gồm 18 findings trong release, không gồm hai ghi chú lịch sử Chat. Không chạy lại build/tests ở lần cập nhật tài liệu; kết quả mục 8 là của lần audit trước.

### Quy ước độ chắc chắn

- **Đã xác minh**: source/config/command output trực tiếp cho thấy điều kiện; không mặc nhiên nghĩa đã exploit trên production.
- **Suy luận có căn cứ**: kết quả từ đường đi code, cần test riêng hoặc đo tải để chứng minh mức tác động.
- **Chưa kiểm chứng**: database/provider/VPS/live traffic không được truy cập. Không trình bày như lỗi đã xảy ra.

Review bao phủ inventory hai apps, entrypoints/controllers/DTO/services, guards/serializers, schema/migrations, API consumers/state/UI routes, providers/tests/scripts/deploy/env/dependency manifests. Quét toàn cây source và đọc trọng tâm nghiệp vụ/rủi ro; không tuyên bố review thủ công từng dòng assets, generated code hoặc lịch sử Git. Không có penetration test/network scan vào dịch vụ thực.

## 2. Điểm mạnh đã xác minh

1. Global JWT/session/role guards theo default deny; role và suspension lấy từ DB, không tin JWT role/DTO userId. `src/common/auth.ts:24–57`, `src/app.module.ts:36–39` (backend).
2. ValidationPipe whitelist/transform/forbidNonWhitelisted, Helmet, exact-origin CORS và trust-proxy setting tập trung (`src/configure-app.ts:12–27`). Startup validate secrets không in values; production FRONTEND_URL bắt buộc HTTPS.
3. Argon2 password; refresh hash + rotation CAS + reuse revocation; OTP HMAC/cooldown/attempt cap; high-entropy reset token/single-use/session revocation. `modules/auth/auth.service.ts:28–159`.
4. Checkout server tính giá/phí/coupon, own address/cart, SALE/COD/stock validation; Serializable retry, conditional decrement và CHECK stock ≥0. Snapshot và seller groups giúp giảm cross-seller data exposure. `orders.service.ts:18–47`; migration `202610080004_order_item_lifecycle/migration.sql:14`.
5. Moderation bắt buộc PENDING→ACTIVE qua ADMIN; normal DTO không có ACTIVE input; publicListingWhere loại hidden/deleted/suspended. Soft delete và admin audit giảm phá hủy lịch sử.
6. Favorite/cart compound keys; upload owned + FK Restrict, byte sniffing và per-file size limit.
7. AI deterministic prices; model chỉ chọn mã lý do allowlisted; market evidence parsing/cache/matching tests rộng; provider failure không chặn đăng tin vì baseline/INSUFFICIENT_DATA.
8. Docker runtime non-root, backend port không publish, migrate là bước riêng, logs có rotation, shutdown hooks/disconnect, Caddy blocks docs/test, frontend assets hash caching. Đây là xác minh cấu hình, không phải Docker image execution mới trong audit.

## 3. Feature audit matrix

`BE` = mamihub_back-end, `FE` = mamihub_front-end. Tests có trong repository không đồng nghĩa tests DB/browser đã chạy lần này. 480 tests đã chạy là unit/pure logic và HTTP tests với mock services, không DB integration.

| Tính năng | Implementation và integration | Validation/authorization; edge/risk | Automated tests tìm thấy | Production assessment |
| --- | --- | --- | --- | --- |
| Register/login/OTP/reset/change | FE auth API/forms → BE AuthController/Service thật | Verified/suspended checks; password lengths; OTP attempts; refresh CAS; mail failure/refresh retry caveats | auth.service.spec, env/configure-app; DB app.e2e; FE auth-admin/API | Có nền tảng; live SMTP/Google chưa verified; P2-003/004 |
| Google | FE react-oauth/google credential → verifyIdToken audience; không tự link account email trùng | Không có OAuth callback giả; required verified email | Auth tests và FE mocked auth; live token exchange chưa chạy | Cần origins/consent check thật |
| User vừa mua vừa bán | USER role dùng cart/orders và owned listings/seller/orders | Identity authenticated; không BUYER/SELLER enums | Order HTTP/unit, DB E2E | Đã integrated |
| Listing create/edit/delete | FE CreateListingPage/profile → products API; review lại PENDING | Category/images owned/price/type/metadata; soft delete; edit commitments thiếu invariant | listing metadata/service; FE pricing/API/admin | P1-004/005 cần sửa |
| Admin moderation | Admin UI → roles-protected products/users/reports/categories/coupons | Reject reason, eligible approve, audited action, user suspend revokes sessions | admin service/http + FE admin suites | Core có; DB/live authorization chưa retest |
| Search/filter/pagination | Query params → Prisma public list, page/limit bounded | Keyword/category/type/condition/min/max/location/seller/sort; ILIKE contains và offset | listing tests, app E2E/API; browser mocked | MVP hợp lý, P2-001/009 |
| Cart/favorites | APIs thật; private context queries | Unique pairs, no own/free item purchase; qty≤99; checkout revalidates | cart.service.spec, app E2E/API | Integrated; sold cart items bị filter khỏi GET cần UX theo dõi |
| COD/multi-seller | FE quote/create/seller actions/inspection → BE transaction và OrderItem states | Authoritative total/address snapshot; shipping 30k/seller; cancelled groups excluded payable | orders-http, serializers, order-mail; orders-postgres integration, FE orders | P1-003/004; concurrency DB chưa chạy |
| Người bán lựa chọn đơn | ACCEPT/REJECT cho seller group đang có | Stock1 chỉ một checkout thắng; chưa queue competing intents cho cùng đơn vị | DB tests explicitly first-reservation-wins | Cần quyết định business contract trước public |
| Limited inventory | Conditional decrement + SERIALIZABLE/retry; RESERVED khi stock0 | Không oversell theo thiết kế; release một lần theo order row lock; edit type/stock caveat | orders-postgres integration có competing buyers/cancel race | Chưa runtime DB verification lượt này |
| FREE_EXCHANGE | FE ExchangeAction/ExchangePage → Exchanges API thật | Own/type/active check lúc create, owner transitions; complete SOLD | exchange.service.spec (transition helper), app.e2e/API | P1-005; P2-002; accepted stuck nếu participant unavailable |
| Chat — ngoài scope | Giữ source/schema cũ, không tích hợp runtime | Không yêu cầu handshake/messages/unread acceptance cho release | Legacy chat tests không là release gate; giữ source lịch sử | P1-001/002 đóng ngoài scope; cleanup UI P2-011 |
| Email/thông báo | Order email implemented; toast; không triển khai chat unread | Không persisted notification center trong release | order-mail/mail tests giữ làm release regression | Giữ email buyer/seller; P2-004 delivery reliability |
| AI pricing | FE NDJSON → pricing API + internal SQL/cache/OpenRouter | Rate10/IP/min; reason whitelist; matching/outlier/currency/cache validation | Nhiều pricing unit/regression/http, 2 DB pricing/cache specs, FE pricing | Optional release baseline; P2-005/006; paid live chưa tested |
| Profile/address/avatar | FE profile/address components APIs thật | Owned records; structured location server validate; avatar owned; partial default unique migration | locations/uploads/serializers; app E2E/API | Provinces cold-start outage có thể chặn writes |
| Reports/categories/accounts | FE ReportButton/admin → real APIs | Exactly one report target; ADMIN writes categories/users; duplicate reports chưa dedup | admin/http + DB E2E; category logic ít unit riêng | Core có; abuse ops cần smoke |
| Coupon | Admin UI/BE coupon service/create/quote support có | Atomic usedCount/limits/redemption; buyer FE không gửi couponCode, voucher() báo unsupported | coupon unit/http + isolated DB integration | Không quảng bá buyer voucher là available |
| Carrier/payment/review | Không tìm thấy real integrations/models cho payment escrow, shipment carrier, review | shipmentIds rỗng; inspection là buyer confirmation/return state | Không tuyên bố tests cho nonexistent providers | Ngoài MVP; dọn nội dung placeholder theo P2-011 (P3-003 cũ) |

## 4. Ghi chú ngoài scope và findings P1 còn lại

### Ngoài scope — P1-001 cũ: Chat chưa nối vào ứng dụng

**Đóng ngoài release; không thực hiện; không tính P1/blocker.** BE AppModule không import ChatModule; FE App không mount ChatProvider, AppRoutes không register ChatPage/`/messages`. Đây là trạng thái phù hợp quyết định MVP không Chat. Không nối các thành phần này; giữ modules/pages/dependencies/schema/migrations cũ để bảo toàn lịch sử. Acceptance chỉ kiểm không có public CTA, chat REST/unread polling hay socket Chat được khởi tạo từ UI release (P2-011).

### Ngoài scope — P1-002 cũ: Ingress không proxy Socket.IO

**Đóng ngoài release; không thực hiện; không tính P1/blocker.** `FE/Caddyfile:15–35` chỉ proxy `/api`; legacy client/gateway dùng transport `/socket.io/`, namespace `/chat`. Không thêm custom path, upgrade proxy, heartbeat/reconnect tests, shared adapter hoặc Redis cho Chat. Không có proxy Chat không còn là deployment defect của MVP. Giữ REST và NDJSON pricing streaming; NDJSON là HTTP response streaming, không phải WebSocket Chat.

### P1 còn lại — xử lý trước public

### P1-003 — Giữ hàng vô thời hạn; business seller selection chưa thống nhất

- **Trạng thái:** Đã xác minh reservation ở checkout và không có expiry field/job trong source; thời gian/tần suất abuse chưa kiểm chứng.
- **Bằng chứng:** `BE/src/modules/orders/orders.service.ts:31–33` decrement/RESERVED trước seller accept; `:103–127` release chỉ theo seller reject hoặc buyer cancel, `:130–137` returns. `prisma/schema.prisma` Order không reservation expiry; AppModule không scheduler/worker. `orders-postgres.integration.spec.ts:46` test mong một buyer thắng đơn vị cuối.
- **Tái hiện đề xuất:** Stock1, buyer A checkout rồi không thao tác, seller không phản hồi; buyer B không mua được vô thời hạn. Seller reject A rồi B mới có thể tạo order; seller không chọn giữa A và B đang pending cho cùng unit.
- **Tác động:** Tài khoản verified có thể giữ hàng mà không trả tiền COD; hàng bị khóa nếu seller bỏ quên. Không đáp ứng mô hình chọn nhiều ý định mua nếu đó là yêu cầu business thực.
- **Đề xuất:** Chốt first-reservation-wins hay multiple purchase intents. Với MVP giữ thiết kế hiện tại, thêm expiry cho PROCESSING và release idempotent transaction; định nghĩa xử lý PREPARING/SHIPPING/returns lâu ngày. Nếu chọn competing intents, reservation phải chuyển sang accept bằng conditional stock update, không cho tất cả intents thành committed orders.
- **Phạm vi:** BE/DB/FE messaging/seller UI. Không diễn giải cạnh tranh checkout là oversell đã xảy ra.

### P1-004 — Listing edit không bảo vệ mọi đơn chưa kết thúc

- **Trạng thái:** Đã xác minh điều kiện code; chuỗi kết quả dữ liệu là suy luận có căn cứ, chưa chạy DB.
- **Bằng chứng:** `BE/src/modules/listings/listings.service.ts:54–58` chặn edit chỉ SOLD/RESERVED và accepted exchange, không kiểm tra active OrderItems; `:69–79` cho update DTO stock/listingType. `:90–97` HIDDEN/delete mềm cũng không chặn active OrderItems. `orders.service.ts:83–87` release luôn increment stock của current listing.
- **Tái hiện đề xuất:** Listing SALE stock2 → checkout1 (listing vẫn ACTIVE stock1) → owner PATCH type FREE_EXCHANGE/price0 → admin approve → buyer cancel order cũ → release cộng stock vào listing FREE_EXCHANGE. Hoặc stock1 RESERVED → owner HIDDEN → edit listing qua điều kiện status hiện tại. Snapshot giữ được giá đơn cũ nhưng không giữ invariant listing/inventory.
- **Tác động:** Một hàng có commitments mua bán có thể đổi sang trao tặng; available stock không còn rõ nghĩa khi edit và release đơn cũ. Không khẳng định một stock increase hợp lệ của seller là oversell; vấn đề là không có rule đồng bộ commitments/type.
- **Đề xuất:** Chặn đổi listingType/stock semantics khi có PROCESSING/PREPARING/SHIPPING/RETURN_REQUESTED items, bất kể listing status; hoặc stock adjustment ledger tối giản với available/reserved policy rõ ràng. Định nghĩa hide/delete có giữ fulfillments hay cancel. Thêm regression test stock>1 và RESERVED→HIDDEN→edit.
- **Phạm vi:** BE listings/orders, DB constraints nếu cần, FE edit controls. Không chỉ disable nút frontend.

### P1-005 — Request trao tặng cũ có thể được accept sau khi tin đổi thành SALE

- **Trạng thái:** Đã xác minh thiếu revalidation loại tin; kết quả end-to-end chưa chạy DB.
- **Bằng chứng:** `BE/src/modules/exchange/exchange.service.ts:19` kiểm FREE_EXCHANGE lúc create; `:35–39` transition chỉ status/deleted/category/seller/requester, không listingType. `listings.service.ts:58` chỉ chặn edit khi request ACCEPTED, pending không cản đổi type. `exchange.service.ts:44` COMPLETED set SOLD/stock0.
- **Tái hiện đề xuất:** Free listing ACTIVE → request PENDING → owner edit thành SALE và admin approve ACTIVE → accept request cũ → complete. Điều kiện transition hiện tại cho phép cùng listing trở thành SOLD qua exchange dù loại hiện tại SALE.
- **Tác động:** Trộn sale/exchange flow, bỏ qua checkout authoritative; pending request không còn phù hợp hợp đồng người xin đã thấy.
- **Đề xuất:** Transition ACCEPTED/COMPLETED revalidate FREE_EXCHANGE; khi đổi type/các điều kiện quan trọng invalidate pending requests hoặc chặn đổi cho tới khi xử lý. Complete accepted giữ snapshot/commitment rõ ràng. Regression test với reapproval.
- **Phạm vi:** BE/DB lifecycle, FE request/edit states.

### P1-006 — Upload memory và chi phí chưa có quota/concurrency phù hợp VPS nhỏ

- **Trạng thái:** Đã xác minh per-request limits; mức OOM/DoS cụ thể là suy luận cần load test.
- **Bằng chứng:** `BE/src/modules/uploads/uploads.controller.ts:13` FilesInterceptor 8×5MiB không disk storage (buffer trong memory); `uploads.service.ts:19–43` nhận buffers và upload tuần tự; `app.module.ts:30` global throttle120/IP/phút, upload không throttle riêng/quota user. `FE/Caddyfile:17–19` 45MB body; Compose không memory/CPU limits.
- **Tái hiện đề xuất:** Staging isolated, nhiều authenticated uploads đồng thời tổng40MiB/request, provider chậm; đo RSS/latency/queue, dừng theo threshold. Không load test VPS/provider thật ở audit này.
- **Tác động:** Nhiều buffers + thời gian giữ request có thể làm VPS hết RAM; upload thành công không attach làm tăng storage bill. Per-file magic bytes không thay thế quota/pixel/resource controls.
- **Đề xuất:** Giới hạn upload/IP và user/concurrency thấp hơn, quota retained uploads và cleanup lifecycle, ingress connection/body timeout; cân nhắc streaming hoặc signed direct uploads nếu cần. Đo trước khi đặt container limits; kiểm tra image decoded dimensions/provider transformations.
- **Phạm vi:** BE upload/throttle, DB upload cleanup metadata nếu cần, deployment; FE batch/retry UX.

### P1-007 — Chưa có bằng chứng acceptance của release/DB recovery thực

- **Trạng thái:** **Chưa kiểm chứng**; là release gate, không phải khẳng định backup ngoài repository không tồn tại.
- **Bằng chứng:** `git status` cho thấy migration/deploy source untracked/modified; `deploy/README.md` mô tả manual backup/migrate/rollback nhưng không artifact restore drill trong audit. `deploy/RELEASE_CHECK.md` có kết quả lịch sử temporary PostgreSQL/Docker; không xác minh VPS/DB hiện tại. Lượt audit không nhận cấu hình VPS/DB history/backup evidence.
- **Cách xác minh:** Tạo immutable release chứa đủ working changes; CI/isolated DB apply toàn migration và compare schema; restore backup vào DB riêng; chạy concurrency/RLS/auth/SMTP/domain smoke. Kiểm tra rollback compatibility trước migration.
- **Tác động:** Clone base commit có thể thiếu chức năng/migration; chưa thể đảm bảo recover data hoặc DB đang đủ constraints. Không dùng build để suy ra schema deploy đúng.
- **Đề xuất:** Checklist có người chịu trách nhiệm, release tag/image digest, backup RPO/RTO, encrypted offsite backup và restore drill, migration rehearsal/approval; hoàn tất runbook trước public.
- **Phạm vi:** DevOps/DB/QA; FE/BE release artifacts. Audit không thực hiện deployment hoặc ghi database.

## 5. Findings P2 — cần kế hoạch và điều kiện vận hành

### P2-001 — Client eager-load private datasets và favorite list không bounded

- **Trạng thái:** Đã xác minh code; degradation scale chưa đo.
- **Bằng chứng:** `FE/src/api/marketplace.api.ts:12–19,51,55` allPages tải toàn own listings/orders; `FE/src/context/MarketplaceProvider.tsx:54–58` queries enabled toàn authenticated non-admin area; `BE/src/modules/favorites/favorites.service.ts:9` không take/page/quota.
- **Xác minh:** Seed nhiều orders/listings/favorites trong DB test; login vào home, đo request count/payload/memory. API list vẫn bounded từng request nhưng FE loop không bounded tổng history.
- **Tác động:** Nạp địa chỉ/history không cần thiết, chậm mobile, tăng load database, mở rộng dữ liệu giữ trong client memory.
- **Đề xuất:** Route-scoped/lazy queries và pagination thực trong UI; favorite pagination/quota. Không giữ toàn history trong DemoState chỉ để reuse layout.
- **Phạm vi:** FE/BE API contract.

### P2-002 — Duplicate ExchangeRequests và lifecycle ACCEPTED bị kẹt

- **Trạng thái:** Đã xác minh source/schema; không live reproduction.
- **Bằng chứng:** `BE/src/modules/exchange/exchange.service.ts:17–24` tạo request mới mà không check requester/product PENDING; schema ExchangeRequest chỉ indexes. `assertExchangeTransition:10` ACCEPTED chỉ COMPLETED; `transition:36` suspended participant/hidden category/listing không active chặn completion.
- **Xác minh:** Cùng requester POST2 lần → hai pending IDs theo thiết kế hiện tại. Accepted rồi category hidden/requester suspended → completion409, không có owner/requester cancel accepted route; admin hide listing có thể reject requests.
- **Tác động:** Spam/retry tạo nhiều requests; reservation exchange kéo dài cần moderator xử lý.
- **Đề xuất:** Idempotency hoặc unique active request pair với retry semantics rõ; cho cancel/recovery accepted có authorization, expiry/reopen policy, admin workflow. Giữ rejected/cancelled history.
- **Phạm vi:** BE/DB/FE exchange.

### P2-003 — Tokens trong sessionStorage; cần CSP và refresh lifetime policy

- **Trạng thái:** Đã xác minh storage/sliding refresh; XSS exploit **chưa tìm thấy/chưa chứng minh**.
- **Bằng chứng:** `FE/src/api/client.ts:9–23` lưu access+refresh; `BE/auth.service.ts:43–49,79–80` refresh kéo dài expiresAt theo thời điểm mới, không absolute lifetime; `FE/Caddyfile:3–8` chưa có CSP cho SPA. Helmet bảo vệ responses API, không tự bảo vệ HTML được Caddy phục vụ.
- **Xác minh:** Inspect sessionStorage không sao chép token; review CSP on HTML. Trên test, refresh gần expiry và xác nhận sliding lifetime; thử browser reload/reuse network retry.
- **Tác động:** Nếu XSS xảy ra tokens có thể bị đọc; session bị đánh cắp/refresh liên tục có lifetime dài. Single-flight client giảm concurrency cùng tab; transport retry refresh đã committed có thể trigger reuse revoke (safe nhưng logout UX).
- **Đề xuất:** CSP phù hợp Google/fonts/images, tuyệt đối không HTML render untrusted; absolute session age/recent-auth cho sensitive actions. Có thể chuyển refresh sang HttpOnly Secure SameSite cookie với CSRF design nếu product cần; không coi cookie conversion là bắt buộc để MVP an toàn.
- **Phạm vi:** FE/BE/ingress auth contract.

### P2-004 — Mail commit/delivery tách rời nhưng không durable retry

- **Trạng thái:** Đã xác minh; thất thoát mail thực tế chưa đo.
- **Bằng chứng:** `BE/auth.service.ts:30–34,92–106` user/OTP persist trước await SMTP; `forgotPassword:121–131` token tạo trước send failure bị catch; `orders.service.ts:46–47` void mail sau commit; `mail.service.ts:13–17` timeouts, không outbox.
- **Xác minh:** Mock SMTP reject/terminate process ngay sau checkout commit. Register503 nhưng email đã tồn tại; resend phục hồi sau cooldown. Order vẫn tồn tại nhưng notification có thể không đến.
- **Tác động:** Người mua/seller không nhận email; đăng ký retry thấy conflict; password reset generic success không chứng minh delivery. Không làm toàn backend down, nhưng auth onboarding phụ thuộc SMTP.
- **Đề xuất:** Outbox tối giản trong transaction + worker/retry bounded khi bắt buộc delivery; tạm thời monitor delivery failures và resend UX rõ, không tạo tài khoản lại. Kiểm tra SPF/DKIM/DMARC/bounce/SMTP TLS với domain thực.
- **Phạm vi:** BE/DB/mail/FE auth messaging, ops.

### P2-005 — AI cache stampede, chi phí và response-size chưa bounded toàn hệ thống

- **Trạng thái:** Đã xác minh không có coalescing/budget trong pricing service; chi phí/DoS là suy luận.
- **Bằng chứng:** `BE/src/modules/pricing/market-reference.service.ts:55–82` cache miss gọi provider độc lập; `pricing.controller.ts:15` limit10/IP/phút (không quota user/budget). `external-market-cache.service.ts` expiry check không cleanup job; `http-external-market.provider.ts:24` response.json trước slice. Pricing OpenRouter cũng đọc JSON toàn response. Official retail verifier riêng có byte limit.
- **Xác minh:** Mock provider counter, parallel same cacheKey cache-miss → nhiều calls; many distinct keys và provider outage → không negative-cache lỗi. Đo actual usage trên sandbox key có budget cap nếu được phép sau audit.
- **Tác động:** IP phân tán/multiple accounts có thể tăng bill; concurrent requests cùng key không được gộp. Expired entries khác key tích lũy, upstream response lớn giữ memory.
- **Đề xuất:** Coalesce theo key, concurrency semaphore, per-user quota/day và provider budget cap/alerts, response byte limit, cleanup expired cache scheduled, cancellation khi client disconnect nếu có ích. Không retry provider vô hạn.
- **Phạm vi:** BE/DB/ops provider account; FE cancellation/retry.

### P2-006 — Dependency advisories ở tooling; không đồng nghĩa runtime exploit

- **Trạng thái:** Đã xác minh npm audit registry output 09/10/2026; pruned Docker runtime **chưa audit lại lần này**.
- **Bằng chứng:** BE package/lock: full audit9 packages (6 high,1 moderate,2 low); omit-dev vẫn4 high do Prisma optional CLI/config/mysql2 chain. FE full7 (5 high,2 moderate), omit-dev0; Tailwind3 reference dev alias kéo braces/postcss chain. `BE/Dockerfile:16–17` prune omit-dev **và omit-optional**; do đó omit-dev audit không đại diện exact runtime.
- **Xác minh:** Audit exact Docker runtime image dependency tree sau clean build; phân biệt Node built-in fetch bundled undici với npm undici trong Nest deploy tooling. Advisory names là package counts, không deduplicate CVE counts.
- **Tác động:** Build/deploy/migration tooling có exposure riêng; không tìm thấy đường application nhận untrusted recursive config/MySQL connections để exploit những advisory đã nêu. [DeepmergeTS advisory](https://github.com/advisories/GHSA-ggr8-5vv4-36mx) là stack exhaustion, không đủ để gọi PostgreSQL API RCE.
- **Đề xuất:** Track patched compatible versions/overrides có test; bỏ unused deploy tooling/reference nếu scope cho phép sau audit; không chạy `npm audit fix --force` downgrade Prisma hoặc đổi stack mù. Scan base OS/Node/Caddy images trước release.
- **Phạm vi:** FE/BE tooling, Docker supply chain. Chưa có dependency thay đổi ở audit.

### P2-007 — Observability thiếu correlation và actionable error metadata

- **Trạng thái:** Đã xác minh source/config; không khẳng định monitoring ngoài repo không tồn tại.
- **Bằng chứng:** `BE/src/common/exception.filter.ts:36–38` chỉ log Unhandled API error; `src/main.ts` default Nest logger; không request ID/error tracking metrics module. Compose rotate logs nhưng không collector/alerts config.
- **Xác minh:** Gây lỗi mock DB; log không có safe route template/error type/request ID liên kết response; kiểm tra dashboard/alerts thực ngoài repository.
- **Tác động:** Khó debug outage checkout/SMTP, khó biết rate-limit abuse; logging thêm raw exception có thể làm leak secrets nên không phải cách sửa phù hợp.
- **Đề xuất:** Structured safe errorCode/type + requestId + route template/status/latency, redaction allowlist; alerts 5xx/DB/mail/upload/RSS/disk; log retention/private access. Pricing query/cacheKey có dữ liệu product text đã sanitize một phần, vẫn cần policy privacy.
- **Phạm vi:** BE/ops.

### P2-008 — Healthcheck chỉ liveness, không kiểm tra database sau startup

- **Trạng thái:** Đã xác minh endpoint; behavior outage là suy luận.
- **Bằng chứng:** `BE/src/app.controller.ts:10–14`, `app.service.ts:5–6` trả constant; `PrismaService:14–16` SELECT1 chỉ init; `compose.production.yml:37–43` GET/api. FE healthcheck `:70–74` chỉ Caddy admin config, không static/API health.
- **Xác minh:** Trên staging ngắt DB sau startup, liveness vẫn có thể200 dù các business routes fail. Docker unhealthy status tự nó không bảo đảm restart/traffic draining; [Compose startup documentation](https://docs.docker.com/compose/how-tos/startup-order/) chỉ điều phối startup dependency.
- **Tác động:** Dashboard containers healthy có thể gây hiểu nhầm; chưa có ongoing readiness và alert DB outage.
- **Đề xuất:** Liveness nhẹ và readiness DB query timeout bounded, no external AI/SMTP in liveness; external monitoring chính. Định nghĩa khi unhealthy thì alert/recover, tránh restart storm do provider outage.
- **Phạm vi:** BE/Compose/ops.

### P2-009 — Query/pool/index strategy chưa có bằng chứng tải

- **Trạng thái:** Đã xác minh query shapes/index thiếu cho một số lookup; performance impact chưa đo.
- **Bằng chứng:** Listing search `BE/listings.service.ts:21–38` contains/ILIKE và offset; `pricing/similar-listing.service.ts:25–54` normalized CTE rank; `admin.service.ts:112` groupBy exact timestamp rồi aggregate in JS. Schema OrderItem có sellerId/orderId index nhưng không riêng productId; FK referencing columns không tự đủ index cho listing orderItems checks. `database/prisma.service.ts:10–12` PrismaPg chỉ connectionString, không explicit pool/statement timeout.
- **Xác minh:** PostgreSQL isolated EXPLAIN ANALYZE với volumes đại diện, query count, pg pool waits và connection usage. Không chạy EXPLAIN ANALYZE trên production audit này.
- **Tác động:** Search/count và active order checks có thể chậm khi lớn; default pg pool settings không tự tối ưu VPS/Supabase limits.
- **Đề xuất:** Đặt pool limits/timeouts theo driver-adapter và DB plan; measure rồi thêm productId/order FK indexes nếu justified, SQL daily dashboard aggregation, cursor khi history lớn. PostgreSQL trigram/full-text nếu ILIKE đã bottleneck; không cần Elasticsearch MVP. [Prisma v7 pool documentation](https://docs.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool) dùng driver defaults.
- **Phạm vi:** BE/DB/ops. Bỏ unread/N+1 Chat khỏi kế hoạch release.

### P2-010 — Seller nhận toàn bộ address snapshot và chưa có PII retention policy

- **Trạng thái:** Đã xác minh serialization; privacy requirements cụ thể chưa có quyết định product/legal.
- **Bằng chứng:** `BE/src/modules/orders/orders.service.ts:65–68` trả addressSnapshot cho seller group; `BE/src/common/serializers.ts:33–35` addressView giữ fields ngoài quietStart/quietEnd/deletedAt, gồm userId, placeId, coordinates/instructions khi có. Public user/listing views đã bỏ email/detailed address; đây không phải IDOR đã chứng minh.
- **Xác minh:** Order fixture có coordinates/quietHours/instructions, seller GET orders trước accept; xem chỉ những trường thực sự cần giao hàng và thời điểm cần lộ.
- **Tác động:** Seller nhận nhiều thông tin cá nhân trước accept/reject hơn cần thiết; backups/orders giữ PII lâu nếu không policy purge/anonymize. Dữ liệu Chat cũ nếu tồn tại vẫn được bảo toàn và giới hạn truy cập, không mở tính năng Chat.
- **Đề xuất:** Shipping serializer allowlist cho seller, reveal cần thiết theo fulfillment state; định nghĩa retention/security access/backups và xử lý account data requests. Không bỏ địa chỉ giao hàng cần cho COD.
- **Phạm vi:** BE serializers/API, FE seller display, DB/ops retention.

## 6. Findings P3 — improvements

### P3-001 — Layer coupling và API types duplicated

- **Trạng thái:** Đã xác minh.
- **Bằng chứng:** `orders.service.ts:11` import serializable từ coupons.service; coupons.service import adminDateRange từ admin.service; `common/serializers.ts:2` import fulfillment logic orders. FE DemoContext/DemoState adapter giữ legacy model; FE/BE types/status strings được khai báo riêng.
- **Xác minh:** Dependency graph/import scan, review enum changes và consumers; hiện build qua, không khẳng định circular runtime crash.
- **Tác động:** Thay coupon/admin/order dễ ảnh hưởng modules khác; facade names làm reviewer hiểu nhầm demo integration.
- **Đề xuất:** Khi cần sửa domain, chuyển transaction/date helpers nhỏ sang common, tách display snapshot types hoặc generate contract có version; không deep generic repository/refactor toàn repo cho MVP.
- **Phạm vi:** FE/BE maintainability.

### P3-002 — Warning lint và bundle lớn

- **Trạng thái:** Đã xác minh commands.
- **Bằng chứng:** Backend lint8 warnings (unused index, startsWith regex, DTO class spread, test unsafe optional chaining/sort); frontend main chunk603,85kB minified/186,44kB gzip, build warning500kB.
- **Xác minh:** Chạy commands mục8; warning không phải compile error. Một warning optional chaining nằm test source chứ chưa chứng minh bug user flow.
- **Tác động:** Review noise/mobile load; chưa có Web Vitals/tải mạng chậm measurement.
- **Đề xuất:** Dọn warnings theo scope; lazy imports/chunking khi đo thấy cần, tránh mirror implementation tests.
- **Phạm vi:** FE/BE tests/tooling.

## 6a. P2-011 — CTA/copy không phù hợp scope MVP không Chat

- **Trace:** Thay thế P3-003 cũ, chuyển P2 vì Cart còn CTA nhắn tin hiển thị trong flow release. Không bổ sung blocker tích hợp Chat.
- **Trạng thái:** Đã xác minh source/import/route/conditional rendering lần cập nhật scope; chưa chạy browser để kiểm visual DOM.
- **Tác động:** Nút Cart gọi unsupported; copy “trao đổi với người bán” có thể khiến user tìm kênh không có. Data/type hoặc component chưa mount không đồng nghĩa CTA live.
- **Đề xuất:** Gỡ CTA live, thay copy bằng hướng dẫn order/request hiện hữu. Giữ Đơn mua/Đơn bán/Yêu cầu nhận đồ, email, ReportButton và liên hệ hỗ trợ hợp lệ. Không thay bằng email/điện thoại/Zalo seller khi chưa có product/privacy authorization.
- **Phạm vi:** FE UI/copy và docs, thực hiện ở đợt sau; không xóa source nghiệp vụ/DB/migrations theo keyword “chat/message/trao đổi”.

### Inventory frontend cần loại bỏ hoặc thay thế

Paths dưới `mamihub_front-end/src/`; line numbers theo working tree đọc lần cập nhật scope. “Live” dưới đây là kết luận từ source wiring, chưa browser verification.

| Vị trí | Trạng thái xác minh | Việc cần làm ở đợt sửa sau |
| --- | --- | --- |
| `pages/Cart/sections/CartLeftColumn.tsx:110–116`, mounted ở `pages/Cart/CartPage.tsx:112` | Nút “Nhắn người bán” gọi openConversation, không guard API mode; MarketplaceProvider gán unsupported | **Gỡ CTA live**, giữ seller và cart/order actions; không nối Chat để sửa nút |
| `pages/ProductDetail/sections/ProductDetailRightColumn.tsx:30` | Copy “hãy trao đổi với người bán về việc giao nhận”, màn hình routed; không có nút Chat thật ở right column | Thay bằng đọc mô tả cách giao nhận và theo dõi request `/exchanges`; không hứa kênh đối thoại |
| `pages/Checkout/CheckoutPage.tsx:64` | Copy trao đổi vệ sinh/đóng gói với seller, có ghi chú địa chỉ | Hướng dẫn đọc mô tả và dùng ghi chú nhận hàng hiện hữu |
| `pages/CreateListing/sections/ListingPreview.tsx:21` | Copy “trước khi liên hệ” | Thay “trước khi quyết định mua hoặc gửi yêu cầu nhận đồ” |
| `pages/Help/HelpPage.tsx:8,13–14`, `pages/About/AboutPage.tsx:16` | Không quảng bá Chat trực tiếp; yêu cầu thống nhất/thỏa thuận giao nhận chưa có kênh rõ | Đối chiếu policy không Chat; giữ cảnh báo chi phí/an toàn và flow 0đ |
| `pages/Checkout/sections/CheckoutBPackagesByMotherSplit.tsx:44–51` | Nút nhắn seller **hidden ở mode API**, component mounted | Không coi là nút live; gỡ markup legacy khi sửa section, giữ grouping/ship fees |
| `pages/ProductDetail/ProductDetailPage.tsx:53`, `data/mock/productDetailViews.ts:32` | sellerChatLabel được tạo nhưng right column hiện không render | Retire field/copy khi touched, không refactor rộng types; không bật nút |
| `components/chat/ChatLink.tsx:8–10` | `/messages` + unread polling; không thấy import/mount ở Header/Navbar/App | Giữ dormant, không mount; kiểm browser không có unread REST calls |
| `pages/Profile/sections/ProfileCommunity.tsx:15,50,57,93,138` | Tin nhắn người mua/chat actions; ProfilePage không import/render | Legacy, không menu live; giữ không mounted, không xóa profile/order/request tabs |
| `pages/GuestExplore/sections/GuestExploreExplanatorySection.tsx:48` | “Chat cùng Ban Cố Vấn”; GuestExplorePage không register AppRoutes | Giữ ngoài routed release; không quảng bá kênh hỗ trợ chưa có |
| `pages/Chat/ChatPage.tsx:59–92`, `pages/Messages/MessagesPage.tsx:11,95`, `pages/Messages/sections/*` | Legacy UI/links `/messages`, không register AppRoutes | Giữ source, không register/mount; deep links Chat recovery404 |
| `context/ChatProvider.tsx`, `ChatContext.ts`, `services/chatSocket.ts:4`, `api/chat.api.ts:8–15`, `context/DemoProvider.tsx:385` | Legacy client/socket/demo navigation; App chỉ MarketplaceProvider | Không kích hoạt, không thêm websocket/unread/send/read work |
| `data/mock/cartViews.ts:29,45`, `data/mock/orderTrackingViews.ts:92`, `types/screens.ts:29,45,198,300` | Legacy labels/types; không thấy current tracking render các chat-label fields | Review khi touched; không coi fields là CTA live, không xóa module order hàng loạt |
| `components/common/Header.tsx`, `Navbar.tsx`, `components/profile/ProfileShell.tsx`, `routes/AppRoutes.tsx`, `routes/screens.ts` | Scan/import graph không thấy menu/route Chat hiện tại | Giữ không Chat; kiểm responsive menu trong browser regression |
| `components/common/Footer.tsx:48,93`, `pages/Profile/sections/ProfileListings.tsx:116` | Liên hệ hỗ trợ/admin, không DM seller | Giữ nếu destination hợp lệ, không blanket xóa từ “liên hệ” |

`ExchangeAction.tsx:11` hiện gửi request không nhập message; `ExchangePage.tsx:16` hiển thị request message/state nhưng không có kênh bàn giao riêng. Giữ ExchangeRequest.message: đây là trường nghiệp vụ, không phải ChatMessage. Chốt policy bàn giao/chi phí/recovery khả thi và riêng tư ở đợt 1/3 của [fix plan](PRODUCTION_FIX_PLAN.md), không giả định có provider/kênh liên hệ chưa được code hỗ trợ.

Các placeholders notification/invoice/voucher/carrier/payment ở InteractionSurface/MarketplaceProvider/order serializer vẫn cần copy trung thực khi touched; không triển khai optional features để đóng finding này.

## 7. Security và database deep review

### JWT/reset/guards

Không tìm thấy API cho USER tự đặt role/sellerId/ownerId để elevate trong protected writes. SessionVerifier chỉ chấp nhận HS256 issuer/audience/type/session hiện hữu/user hiện tại. Controller ADMIN class guards áp dụng cả list/detail/mutation, categories và coupons cũng protected. Ownership query của orders/buyer addresses/listings/uploads/favorites/cart rõ. Tests HTTP admin/orders dùng mock guard/service, nên cần DB integration smoke để xác nhận full graph.

Refresh rotation dùng CAS chống cùng token thành công hai lần; failure reuse revokes session. Không absolute max age và cookie auth, xem P2-003. Reset/change password invalidate sessions và pending reset tokens; random reset token có high entropy. OTP attempts increment là transaction trả false rồi throw ngoài transaction, nên failed attempt không bị rollback mất. Serializable conflicts auth/exchange/listing trả409 qua filter, không silent success; Orders helper retry3.

Không thấy unsafe raw SQL injection helper trong app; raw queries dùng Prisma tagged interpolation, static field names, schema identifier từ config được quote escaped. XSS: không thấy dangerouslySetInnerHTML/eval của app; React text escaping là positive control, không bảo đảm mọi URL/provider/third-party script an toàn. Upload không nhận SVG, kiểm tra magic bytes; không đảm bảo decoded-image size và resource quota. Browser auth Bearer manual giảm cookie CSRF surface; CORS không phải authorization và origin không ngăn non-browser attacker. Chat/WebSocket legacy ngoài release, không lập handshake/per-socket abuse workstream cho MVP.

Global throttle120/min; auth6/min/handler, pricing10/min; upload không stricter override. Không mount Chat handlers. Throttler storage mặc định in-memory, restart reset counter và không shared giữa replicas; deployment hiện một backend phù hợp hơn scale-out. `TRUST_PROXY_HOPS=1` giả định chỉ một ingress và backend không externally exposed. Thêm CDN/proxy phải kiểm chứng forwarded-chain/spoofing, không chỉ tăng hops.

### Secrets và dữ liệu nhạy cảm

Không đọc/in giá trị file `.env` thật. `git ls-files '*env*'` chỉ env templates + validation source/spec; real env files tồn tại local và được ignore. Quét pattern trên tracked text files cho provider key/private key/credential URL tìm một URL test trong env.validation.spec, không evidence real secret. Đây **không phải full history/entropy secret scan**, không chứng minh secrets chưa từng commit. Env template chưa in values vào reports. Build static chứa public VITE vars; tuyệt đối không đưa SMTP/Cloudinary/OpenRouter/service-role keys vào VITE variables. Supabase SDK keys có ở example nhưng không required/consumed app nghiệp vụ.

Exception filter tránh raw DB errors/log messages; mail/provider errors được sanitize. Không chạy external debug/smoke scripts vì có thể đọc DB/gọi provider thật. Order address snapshots có PII; public listing addressLine chỉ owned route. Cloudinary listing/avatar images dùng public secure URL, không phải private ACL; không khuyến khích upload giấy tờ/địa chỉ dạng ảnh. Dữ liệu Chat cũ nếu tồn tại vẫn phải bảo toàn/access control trong backup/RLS, không mở ảnh-chat trong release.

### Transactions, concurrency và duplicate orders

Checkout trong SERIALIZABLE/retry3: own address → selected cart full matching → public/cod/type/stock → coupon limit/CAS → sorted product stock decrement → order snapshot/create items → redemption → clear selected cart → commit. Mail sau commit. Multiple-item thất bại rollback cả stock/coupon/order/cart. Stock>=quantity và DB CHECK chống negative. Khóa order bằng no-op update trong Serializable mutation; retry đọc state mới, release theo action valid state, giảm double increment khi cancel/reject race.

Không có Idempotency-Key cho POST/orders. Hai simultaneous requests cùng cart đã chọn thường bị transaction/cart consumption ngăn hai orders; không gọi đây là confirmed duplicate order bug. Khi response mất sau commit, retry sẽ báo selected cart unavailable, UX không reconcile order vừa tạo. Cần reconciliation/idempotency nếu mạng thực cho thấy nhiều ambiguous checkouts. Exchanges chưa có request dedup tương đương, P2-002; không lấy legacy Chat implementation làm lý do bật Chat.

Stock=1: first committed reservation thắng, người thua cart còn nhưng GET cart lọc public ACTIVE sẽ ẩn listing RESERVED; có thể cần clear unavailable-item UX. Stock>1: đủ stock nhiều buyer đều có thể đặt và seller chọn reject/accept trong capacity. `REJECT` cho PROCESSING/PREPARING release; buyer cancel chỉ PROCESSING; buyer inspect chỉ SHIPPING và một lần; reject inspection RETURN_REQUESTED, seller RECEIVE_RETURN mới trả stock. Multi-seller aggregate PARTIALLY_COMPLETED/RETURN_REQUESTED tồn tại; total snapshot khác payableTotal là chủ ý serializer, FE phải dùng đúng. Không có tiền online thật để refund, không nên report refund API thiếu như lỗi MVP.

Free exchanges Serializable predicates chống hai accepted trong design; không DB partial unique accepted/listing và không retry3. DB concurrency test hiện chỉ transition helper cho exchange trong unit; actual accept race chưa audit runtime. Completed listing SOLD ngừng create; pending/request type edit caveats P1-005. `FREE_EXCHANGE.stock` có thể>1 trong DTO nhưng flow hoàn tất một request set0: hiện exchange semantics một listing cho một người nhận, cần UI/documentation rõ nếu tặng nhiều units.

RLS enabled tất cả22 models qua SQL; grants/policies/backend DB role chưa query. FK Restrict ảnh attached, soft deletes preserve order references. Migration-only partial unique/check cần rehearsal toàn14 migrations; Prisma validate chỉ validates datamodel, không chứng minh DB constraints tồn tại. `DIRECT_URL || DATABASE_URL` fallback migration cần operator xác nhận không dùng transaction pooler. N+1/query/pool/retention xem P2-009; backup/restore xem P1-007.

### External outage isolation

OpenRouter thiếu key/error/timeout/invalid model/credit/rate-limit → baseline hoặc INSUFFICIENT_DATA; listing save là endpoint riêng nên AI outage không chặn core. AI được phép xếp reason codes nhưng không giá. Market citations được kiểm tra currency/price/model/variants/source URL/trust/matching; timestamp và cached data normalized. Không đánh giá search citations là live merchant verification tất cả nguồn; official direct fetch chỉ một manufacturer family. Prompt injection từ product/search có bounded output/filter và không tool database/payment authority; market poisoning vẫn cần ground-truth sampling.

Cloudinary outage chặn upload/avatar/new listing cần ảnh, nhưng existing browse/orders không phải synchronous call Cloudinary API. Partial multi-image success có thể để lại orphaned owned uploads; remove DB-before-provider với recreate on failure chỉ best-effort, process crash có thể leak image. SMTP failure không rollback committed order, nhưng onboarding verification có thể bị trì hoãn. Google outage chỉ Google login, password login không gọi Google. Provinces API cold cache outage chặn structured-address validation; Photon autocomplete có manual fallback. Cần monitor provider riêng, không thêm chúng vào global readiness để tránh làm toàn marketplace offline.

## 8. Verification thực tế lượt audit

Không `npm ci`, `npm install`, audit fix, prisma generate (ghi generated source), seed, migrate, db push/reset hay deploy. Frontend/backend build artifacts đặt trong OS temp ngoài repository để không sửa source/build output của working tree. Tests có thể tạo ignored tool cache; không intentional source edits ngoài docs.

| Command thực thi (cwd tương ứng) | Kết quả/giới hạn |
| --- | --- |
| `node --version`; `npm --version` | Node v22.22.3, npm10.9.8 |
| BE `npm run lint` | Exit0, 8 warnings; không errors |
| BE `node node_modules/typescript/bin/tsc -p tsconfig.build.json --noEmit --incremental false` | Qua, không TS errors |
| BE `node node_modules/typescript/bin/tsc -p tsconfig.build.json --incremental false --outDir "$env:TEMP/mamihub-audit-backend-20261009"` | Exit0, production config emit thành công; không chạy exact Nest CLI build/start |
| BE `node node_modules/vitest/vitest.mjs run --exclude '**/*postgres.integration.spec.ts' --exclude 'test/**'` | 30 files, **480 passed**, exit0; DB integration và DB E2E excluded |
| BE cùng Vitest command thêm `--silent`, stdout tail | Lặp để lấy summary không bị provider mock logs che; 480 passed,17,75s |
| BE `node node_modules/prisma/build/index.js validate` | Exit0, schema valid; không kết nối DB để migrate |
| FE `npm run lint` | Exit0, không warning/error được in |
| FE `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false` và `... -p tsconfig.node.json --noEmit --incremental false` | Qua, không TS errors |
| FE `node node_modules/vite/bin/vite.js build --outDir "$env:TEMP/mamihub-audit-frontend-20261009"` | Exit0,2342 modules,2,44s, warning main chunk>500kB; local env public values không được ghi report |
| BE `npm audit --json` | Exit1;9 packages advisories: high6/moderate1/low2 |
| BE `npm audit --omit=dev --json` | Exit1;4 high packages (optional Prisma CLI chain còn trong tree) |
| FE `npm audit --json` | Exit1;7 packages: high5/moderate2 |
| FE `npm audit --omit=dev --json` | Exit0,0 advisories |
| `docker --version`; `docker compose version` | Docker29.7.2, Compose5.5.1 installed; không build/start containers |
| Git status/HEAD/tracked-env + source/config scans | Base snapshot xác định; existing changes bảo toàn; real env không tracked theo current index |

Các lệnh phân tích inventory/line references và npm audit JSON summarizer chỉ đọc manifests/source. Một lệnh inventory ban đầu lỗi PowerShell quoting, đã chạy lại thành công bằng here-string; không coi lần lỗi là verification thành công. `rg` với Windows wildcard path và một folder Notifications không tồn tại trả lỗi ở lượt tìm ban đầu; inventory/source scan rộng sau đó dùng làm cơ sở absence findings.

### Không chạy và lý do

- `npm run test:e2e` backend, `test/app.e2e-spec.ts`: bootstrap thật kết nối DATABASE_URL, tạo/xóa DB fixtures. FE `scripts/test-api.mjs`/browser-server cũng ghi DB/cleanup. Không xác nhận DB URL isolated nên không chạy.
- 4 PostgreSQL integration specs (orders/coupons/pricing/cache) excluded dù chúng dùng temp schema/tables: vẫn tác động DB; chưa tạo environment riêng trong audit-only.
- Playwright release/mock suites và browser UI không chạy trong lượt này. Không lấy build hoặc có tests source làm browser pass.
- Docker clean image build/prune audit, Compose validation/start, Linux native Argon2/runtime smoke không chạy mới. Installed Docker CLI không chứng minh image compatible.
- Migration deploy/history/drift/RLS grants, live Google/SMTP/Cloudinary/OpenRouter/locations, VPS DNS/ACME/network/firewall, load/soak/security exploit và restore drill chưa kiểm chứng.

`deploy/RELEASE_CHECK.md` ghi lịch sử499 unit+DB tests,15 DB E2E,62 mocked Playwright,10 browser→DB, Docker/migrations/HTTPS temp và runtime audit0. Những con số đó là **tài liệu có sẵn, chưa độc lập tái xác minh**; không cộng vào480 actual passes. Full npm audit hiện có findings không tự mâu thuẫn pruned runtime audit lịch sử vì dependency sets khác nhau.

## 9. Production decision và thứ tự xử lý

1. Đợt 1: dọn CTA/copy live P2-011; chốt reservation/seller semantics và bàn giao 0đ không Chat. Không public contact PII hoặc tự thêm kênh mới.
2. Đợt 2: sửa P1-004/005 listing/open-order và exchange-type invariants; test stock>1, hide/edit, pending request đổi type/reapproval.
3. Đợt 3: P1-003 reservation expiry/recovery và P2-002 request dedup/accepted recovery; release stock idempotent, không trả stock hàng shipped/return chưa nhận.
4. Đợt 4: P1-006 upload quota/concurrency, P2-010 seller PII allowlist, tối thiểu CSP/readiness/logging P2-003/007/008.
5. Đợt 5: route-scoped queries/pool/index P2-001/009, email reliability P2-004, dependency/runtime scan P2-006; AI quota/budget/cache P2-005 bắt buộc trước khi bật paid provider.
6. Đợt 6: immutable Linux release, isolated migration/RLS/concurrency/E2E, backup restore/rollback và real-domain/provider smoke P1-007. Chỉ xét CONDITIONAL GO sau evidence, không thực hiện ở bước cập nhật docs.

P3-001/002 defer theo measurement/touched files. Không workstream Chat auth/socket/N+1/unread/scale-out; full migration/RLS/backups vẫn giữ legacy tables. Chi tiết tiêu chí hoàn thành, test và defer trong [PRODUCTION_FIX_PLAN.md](PRODUCTION_FIX_PLAN.md).

Không cấp GO chỉ vì480 tests/build qua. Hiện **NO-GO** do 5 P1 còn lại và acceptance chưa hoàn tất; scope không Chat không tự cấp GO. Xét CONDITIONAL GO khi P1-003–007 được xử lý, release-minimum P2 đã kiểm chứng và residual P2/P3 được chấp nhận có owner.
