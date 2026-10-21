# Mamihub — Deployment runbook (đề xuất, chưa thực thi)

**Staging transport update 13/10/2026:** owner requested separate frontend/API domains. Compose now builds frontend with `VITE_API_URL=https://${API_DOMAIN}/api`, where `API_DOMAIN` defaults to `api.${APP_DOMAIN}`. Caddy serves the SPA on `APP_DOMAIN`, proxies Nest routes with the existing `/api` prefix on `API_DOMAIN`, and redirects `www.APP_DOMAIN` to the canonical frontend. The frontend-domain `/api` proxy remains compatible with existing clients. Backend CORS still permits only `FRONTEND_URL=https://APP_DOMAIN`; port3000 remains internal, docs/test routes stay blocked on the API host. This transport configuration does not activate Model B or close production/privacy/support gates. Public DNS and trusted certificates for each hostname must be verified before claiming HTTPS works.

**Privacy release gate12/10/2026:** đọc [review/inventory/access/retention/keys/restore](PRIVACY_01_REVIEW.md), [decision packet](PRIVACY_01_OWNER_DECISIONS.md) và [notice DRAFT](MAMIHUB_PRIVACY_NOTICE_DRAFT.md). Operator cần redacted evidence về region/provider contracts, TLS certificate verification, runtime DB role/grants/RLS, logs, encrypted backup/key custody và restore. `pg_dump --format=custom` không tự mã hóa.30d contact/14d backup là candidates cần owner/legal approval; không policy live hoặc cleanup command. Restore phải quarantine, áp lại contact expiry/cancellation/case grants/redaction/session revocation sau backup trước traffic; thiếu evidence thì contact/auth fail closed. D-PV04 cần rights/incident SOP và kênh privacy/support thật; statutory rights deadlines không thay bằng business support target. Không chạy deploy/backup/restore/purge trong review. Gate1B NOT COMPLETE; Production NO-GO.

**Email config update12/10/2026 — DR-A13:** existing dedicated Gmail SMTP + manual Gmail support approved for MVP; later config-only migration to authorized domain From/inbound support. MAIL_USER/PASSWORD are SMTP auth, MAIL_FROM_* sender identity, optional MAIL_REPLY_TO reply routing, optional SUPPORT_EMAIL operating inbox, VITE_SUPPORT_EMAIL public build-time CTA. No auto recipient reroute or mailbox/ticket/relay integration. True send/receive/public-live/operator/SOP/hours/capacity PENDING; mocks do not close SUPPORT-01. Full1B NOT COMPLETE/C2/3A BLOCKED/Production NO-GO unchanged; no domain/DNS/real env/SMTP send/deploy in task.

**SELF_ONLY release contract update11/10/2026 — DR-A12:** owner approve SELF recipient scope và3 exact copies/content version `mamihub-transaction-contact-v1`, NOT LIVE/NOT IMPLEMENTED. Historical pending copy/third-party statements dưới đây superseded bởi [registry2c](PRODUCT_DECISIONS.md)/[current split consent3](1B_OPEN_DECISIONS.md). No THIRD_PARTY/OTP/SMS/recipient accounts; declaration không identity/phone verification. Core PR-2C.1 COMPLETE/migration15/33 tests giữ, task này không migrate/generate/deploy. **Gate1B NOT COMPLETE, C2/3A BLOCKED, Production NO-GO.** Publication/verified actual privacy URL, lawful processing review, server capture/reconfirmation/private storage/access và actual support còn pending. No scoped gate mới hoặc purge90d.

**Scoped core update 11/10/2026 — DR-T06:** migration `202610110001_purchase_request_core` là expansion-only trong working tree/sandbox; không Supabase/VPS deployment. Current source có core schema, không Model B writers/contact/consent implementation. Những phát biểu “no schema/PR-2C.1 BLOCKED” trong review trước bên dưới là lịch sử; full1B NOT COMPLETE và PR-2C.2/3A activation BLOCKED vẫn giữ. Production NO-GO. Khi deployment được giao sau release gates: apply forward SQL, verify checksums/catalog/RLS; không backfill legacy Orders, sửa stock hoặc bỏ migration. Rollback trước new writes giữ additive schema và revert compatible image; sau new writes không dùng image assume Address nonnull. Null Address chỉ linked Order; legacy Address/snapshots giữ. [Baseline mới](BASELINE_TEST_REPORT.md) ghi sandbox tests, không hosted Supabase/load/restore evidence.

Ngày 09/10/2026. Tài liệu hướng dẫn triển khai **sau khi review và xử lý audit**. Đọc [audit findings](PRODUCTION_READINESS_AUDIT.md) và [fix plan](PRODUCTION_FIX_PLAN.md), hiện NO-GO với 5 P1 còn lại. MVP đã quyết định không Chat; P1-001/P1-002 cũ ngoài scope, không thực hiện. Không có migration/deployment/provider calls ở bước cập nhật docs. Commands dưới đây dành cho operator trên Linux staging/VPS đã xác nhận environment; không phải lịch sử lệnh đã chạy.

**Target release:** Model B per-product/TTL48h/negotiated shipping, lifecycle/replay/dedup/cancel-return/free recovery/COD business APPROVED theo registry10–11/10. Source vẫn legacy checkout-create/30k fee, chưa PurchaseRequest/schema/API/cutover; no seller-group/default30k target. Exact consent/privacy/retention/actual support và dependent technical execution còn blocker;1B NOT COMPLETE,2C/3A BLOCKED. Lượt hiện tại docs/static review only, không PR-1A hoặc deploy/DB operation.

**Historical supersession10/10/2026:** TTL48h/grouping/delivery/fee/visibility đã APPROVED lúc đó; lifecycle/collector/cancel-return còn proposal tại thời điểm đó. **Business status nay superseded bởi11 approved records ngày11**, không hỏi owner chọn lại. Source legacy chưa cutover, PR-1A không migration/deploy permission.

**Supersession11/10/2026:**11 records APPROVED amended theo [registry](PRODUCT_DECISIONS.md); [open execution blockers/consent/support review](1B_OPEN_DECISIONS.md). Business collector/cancel/return/free recovery/replay/oneOrder/item/PREPARING đã chốt; source chưa Model B.72h recommended/no hard cutoff,2-day target/no SLA promise; ordinary completed contact≤7d và necessary active case exception.90d/private retention/backup expiry/legacy rewrite chưa approved execution. Actual consent wording/version/recipient process, legal retention và support inbox/assigned operator/capacity chưa verified: **Gate APPROVED WITH OPEN BLOCKERS / NOT COMPLETE**, no migration/deploy permission. PR-2A/2B COMPLETE working tree không đổi; old audit counts/checks là lịch sử, không newly audited Production GO.

**PR-2C.1 preparation:** [PR_2C1_IMPLEMENTATION_SPEC.md](PR_2C1_IMPLEMENTATION_SPEC.md) proposed schema-only core, partial pending unique/key/nullableOrder link, CHECK/RLS/full SQL regression, conditional address/compatible readers/rollback. No new private purge fields/case module/writers; full1B still prerequisite, scoped split chỉ owner-review proposal.

**Historical pre-DR-A12 Contact Handover UX approved11/10:** spec11/Open decision packet thêm dedicated private GET/no-store/participant+consent+committed-order gate, TransactionContactCard tel/copy UI (chưa implement); no private listing CTA/Chat/phone query/email injection. Candidate consent policy mamihub-transaction-contact-v1 chưa LIVE/copy approval. Actual support public config check vẫn blank CONTACT_URL, no inbox/operator/capacity verified. Full1B/PR2C.1 blocked; metadata review không provider verification.

## 1. Kiến trúc đề xuất cho MVP nhỏ

**Activation checklist13/10/2026:** [closure packet§3–5](PRIVACY_01_OWNER_DECISIONS.md) yêu cầu actual operator/provider/mailbox/coverage/legal applicability và keys/TLS/grants/backup evidence; [contract§12](PR_2C1_IMPLEMENTATION_SPEC.md) tách private foundation, writers, contact/case runtime tests khỏi release approval. Candidate contact30d/backup14d không approved retention hoặc deletion job. Restore quarantine/replay restriction journal/redaction/revocation/expired grants/holds và auth recovery trước traffic; key escrow/rotation/recovery drill đã verified trước live. Notice bỏ placeholders + actual reviewed public URL, Gmail receiving/reply/public config/operator/SOP/deadline coverage proof. Không đặt sender address = support verified hoặc DB dump = encrypted backup. Scope implementation chỉ khi task riêng; no activation/full1B/scoped exception từ tài liệu này, Production NO-GO.

Scope mới theo DR-A10: không Coupon/Voucher trong MVP hoặc Model B. Giữ schema/migration/history và đọc discount snapshots; không dùng deploy để xóa/normalize legacy discount. BASE-001 discounted creation/CHECK vẫn tồn tại ngoài release; evidence no-coupon regression và historical compatibility tại [BASELINE_TEST_REPORT.md](BASELINE_TEST_REPORT.md), mục 10. Đây không phải approval chạy deploy/migration production.

- [ ] POST/orders và quote reject couponCode body/query kể cả null/rỗng; new discountAmount=0, total=subtotal+shipping do backend tính; không coupon/redemption creation.
- [ ] Không coupon Admin API/UI/marketing; archived tests ghi SKIP ngoài release, không PASS giả. Giữ historical receipts, audit và snapshots.
- [ ] PurchaseRequest/confirm/accept tương lai áp dụng cùng no-coupon guard/DTO policy. Không quota/redemption trong accept transaction.
- [ ] Review actual legacy discount rows/CHECK/grants trước cutover trong bước được phép; không sửa lịch sử hoặc nới constraint để tạo coupon mới.

```mermaid
flowchart TD
    B[Browser domain được sở hữu] -->|HTTPS 443| C[Caddy static SPA và reverse proxy]
    C -->|/api REST + NDJSON| N[Một NestJS container non-root]
    N -->|TLS và bounded pg pool| D[(Supabase PostgreSQL)]
    N --> CL[Cloudinary]
    N --> M[SMTP]
    N --> G[Google verification]
    N --> O[OpenRouter optional budget cap]
    N --> L[Location providers]
    MIG[Migrate one-shot container] -->|DIRECT_URL hoặc session connection đã xác minh| D
    D --> BK[Encrypted offsite backup + restore drill]
    N --> OBS[Private logs và alerts]
```

Reuse `compose.production.yml`, backend/frontend Dockerfiles và frontend Caddyfile. Caddy hiện publish80/tcp,443/tcp,443/udp và tự cấp HTTPS, backend chỉ expose3000 nội bộ; database/provider ngoài VPS. Không chạy Vite dev/preview hay Nest watch trên production. Không cần PostgreSQL/Redis trên VPS cho scope hiện tại.

Đề xuất ban đầu VPS2vCPU/2GiB RAM nếu build ngoài VPS; đây là sizing khởi điểm chưa benchmark, không capacity guarantee. Với1GiB cần build CI/máy riêng và đo RSS/headroom rất kỹ. Upload buffers và TS/Vite clean build có peaks; ưu tiên prebuilt versioned images. Compose chưa memory/CPU cap; đặt caps sau load test, theo dõi RSS/disk/swap/pool. Một process phù hợp MVP nhỏ; không có workstream shared Chat adapter/Redis/WebSocket. Scale-out core REST sau này cần đánh giá rate-limit storage và DB pool budget riêng.

## 2. Điều kiện bắt buộc trước deploy

- [ ] Full1B capture/privacy-publication/basis/support/dependent contract verified; SELF_ONLY/3 copies/content version already OWNER APPROVED nhưng not live. Actual policy URL/content/active version, authenticated server evidence và support URL/operator/hours/capacity có evidence. Không hỏi lại THIRD_PARTY approval để release SELF_ONLY; no fake support inbox/SLA.
- [ ] Direct meeting dùng reviewed SELLER_DELIVERY/addressRequired=false, no third method/fake home Address; Order nullable address + new origin-aware readers trước B writes. New Order và item explicit PREPARING, global legacy defaults/history không đổi.
- [ ] Normal contact completed≤7d; canceled active return/support necessary actor/case access vẫn authorized/audited, không global contact reopen. Retention/legal/case/backup/restore execution riêng approved, no90d purge/backup expiration/legacy rewrite mặc định.
- [ ] Review P1-004/005 listing/order/exchange invariants và regression tests.
- [ ] Model B invariant: per-product requests stock1 nhiều buyers không allocation/Order; same buyer nhiều Listing cùng seller được phép, buyer+Listing dedup; chỉ own seller final accept atomic. TTL48h đã APPROVED; exact lifecycle/quotes/privacy/support policy và full1B phải hoàn tất trước enablement.
- [ ] Upload quota/concurrency/resource policy đã đo trên môi trường riêng.
- [ ] Không Chat: CTA/copy live đã dọn; không import ChatModule/mount ChatProvider/register ChatPage, không chat REST/unread polling/socket từ frontend, không thêm socket proxy.
- [ ] Quy trình bàn giao/chi phí/recovery 0đ không Chat đã chốt và thử; không công khai contact PII hoặc hứa kênh chưa có.
- [ ] Release tag chứa **tất cả** working changes/migrations/deploy/lockfiles; không clone chỉ base HEAD audit. Ghi image digest/tag, build logs, migration list.
- [ ] Clean Linux build/runtime/native dependency verification; audit exact pruned runtime + base OS/Node/Caddy image scan.
- [ ] Full 14 migrations lịch sử + forward Model B migrations đã review trên DB riêng; schema/SQL constraints/RLS/diff/repeat deploy tested. Không rewrite migration history hoặc convert legacy Orders thành pending requests.
- [ ] DB hiện hữu migration history/drift/RLS/grants và role backend được kiểm tra read-only trước chuyển traffic.
- [ ] Backup + restore vào DB riêng hoàn tất, RPO/RTO được chủ dự án chấp nhận; rollback compatibility reviewed.
- [ ] Domain/DNS/ACME/VPS firewall, SMTP/Google/Cloudinary/live DB TLS/network verified.
- [ ] Monitoring DB/5xx/mail/upload/RSS/disk và operational owner/seller support có người phụ trách.
- [ ] Production smoke/security ownership/concurrency checklist phía dưới qua với accounts test được quản lý.

Không tự cài dependency/baseline migrations/reset database chỉ để vượt gate. Những việc trên là công việc tiếp theo cần scope triển khai được quyết định, chưa được thực hiện ở audit.

## 3. Environment checklist — chỉ tên biến

Giá trị phải do operator điền từ provider/config được phê duyệt. Không dùng template placeholder làm credentials/domain thật; không đưa secret vào VITE variables, logs, chat, screenshot, `docker compose config` full output. `.env.production` ở root, ngoài Git, chmod600; dùng secret manager nếu có. Container environment có thể được operator Docker đọc nên giới hạn quyền VPS/Docker.

| Nhóm | Tên biến | Ghi chú |
| --- | --- | --- |
| Ingress/runtime | APP_DOMAIN, NODE_ENV, PORT, FRONTEND_URL, TRUST_PROXY_HOPS | APP_DOMAIN hostname thực, FRONTEND_URL HTTPS origin, Compose override node env/port/frontend/proxy hops |
| Database | DATABASE_URL, DIRECT_URL | Runtime và migration connection riêng; TLS và reachability thực, không in connection strings |
| JWT | JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, JWT_ACCESS_EXPIRES_IN, JWT_REFRESH_EXPIRES_IN | Secrets khác nhau, random đủ mạnh, ≥32 characters; rotation có logout impact |
| Google | GOOGLE_CLIENT_ID | Bắt buộc startup; cùng ID với frontend build public |
| SMTP | MAIL_HOST, MAIL_PORT, MAIL_SECURE, MAIL_USER, MAIL_PASSWORD, MAIL_FROM_NAME, MAIL_FROM_EMAIL | Bắt buộc startup, secure/STARTTLS đúng provider |
| Reply/support | MAIL_REPLY_TO, SUPPORT_EMAIL | Optional single valid mailbox; blank replyTo omitted so replies may go to From. SUPPORT_EMAIL không destination mặc định của notification, không inbound connection |
| Verification/reset | EMAIL_VERIFICATION_EXPIRES_IN, EMAIL_VERIFICATION_RESEND_COOLDOWN, PASSWORD_RESET_EXPIRES_IN | Validator có defaults; chốt vận hành |
| Images | CLOUDINARY_URL | Bắt buộc startup; server-only secret URL |
| Locations | PROVINCES_API_BASE_URL, PHOTON_API_BASE_URL | HTTPS provider endpoints, defaults; cold-cache dependency cần smoke |
| Optional AI pricing | AI_PRICING_ENABLED, AI_PRICING_PROVIDER, AI_PRICING_TIMEOUT_MS, OPENROUTER_API_KEY, OPENROUTER_BASE_URL, OPENROUTER_MODEL, OPENROUTER_RESPONSE_FORMAT, OPENROUTER_REASONING_ENABLED | Baseline vẫn chạy khi thiếu key/provider lỗi; không assume model availability/free pricing |
| External market | EXTERNAL_MARKET_ENABLED, EXTERNAL_MARKET_PROVIDER, EXTERNAL_MARKET_BASE_URL, EXTERNAL_MARKET_API_KEY, EXTERNAL_MARKET_TIMEOUT_MS, MARKET_SEARCH_TIMEOUT_MS, MARKET_SEARCH_ENGINE, OPENROUTER_SEARCH_MODEL, EXTERNAL_MARKET_MAX_RESULTS | http_json cần base URL; web search max results≤8 validator; default off |
| Market cache/debug | EXTERNAL_MARKET_CACHE_TTL_MINUTES, EXTERNAL_MARKET_SINGLE_CACHE_TTL_MINUTES, EXTERNAL_MARKET_NEGATIVE_CACHE_TTL_MINUTES, AI_PRICING_MIN_INTERNAL_COMPARABLES, MARKET_SEARCH_DEBUG, MARKET_SOURCE_VERIFICATION_ENABLED | Compose force debug false; TTL dùng DB, không cleanup job hiện tại |
| Frontend build | VITE_API_URL, VITE_GOOGLE_CLIENT_ID | Docker VITE_API_URL=/api; Google arg lấy GOOGLE_CLIENT_ID; Vite variables public/build-time |
| Public footer | VITE_FACEBOOK_URL, VITE_INSTAGRAM_URL, VITE_TIKTOK_URL, VITE_TERMS_URL, VITE_PRIVACY_URL, VITE_CONTACT_URL | Optional public URLs; rebuild FE khi đổi |
| Public support | VITE_SUPPORT_EMAIL | Optional valid public mailbox; Help/Footer separate mailto CTA, no login needed. Keep manually aligned with operating SUPPORT_EMAIL; rebuild FE after change |

`BACKEND_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` có trong BE template nhưng không thấy production app consumers cần chúng. Không cấp service-role key không cần thiết. `SEED_DEMO_DATA`, `SEED_DEMO_PASSWORD`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` dành development seed; không bật/chạy seed trên production. `ORDER_TEST_DATABASE_URL`, `PRICING_TEST_DATABASE_URL` chỉ test isolated, không đưa vào env production.

Startup validator có kiểm protocols/secrets/HTTPS và required SMTP/Google/Cloudinary; validator không xác minh credential hoạt động/SMTP deliverability/DB TLS actual/provider budget. Base URLs config tin cậy không do client input; bảo vệ quyền sửa env.

### 3a. Gmail hiện tại → custom domain sau này — config-only checklist, NOT EXECUTED

Architecture source sau task: SMTP auth dùng MAIL_HOST/PORT/SECURE/USER/PASSWORD; sender From dùng MAIL_FROM_NAME/EMAIL; reply routing optional MAIL_REPLY_TO; operating support inbox optional SUPPORT_EMAIL; public frontend CTA VITE_SUPPORT_EMAIL. OTP/reset/order vẫn dùng cùng MailService/templates và recipient services hiện có, không cần sửa template hoặc auth/order nghiệp vụ khi đổi provider/identity. MAIL_REPLY_TO unset/blank không tạo header, không auto use SUPPORT_EMAIL/MAIL_USER làm recipient/fallback. Optional new variables không breaking production validation.

MVP giữ existing Gmail riêng theo DR-A13; owner cấu hình thực qua secret env, không copy password vào frontend/build args/docs. Gmail STARTTLS preset smtp.gmail.com/587/MAIL_SECURE=false giữ requireTLS;465/secure=true dùng implicit TLS nếu provider hướng dẫn. Account App Password phải đáp ứng availability/2-Step Verification của Google; không thay password/auth flow hoặc tích hợp Gmail API task này. [Google App Password guidance](https://support.google.com/accounts/answer/185833?hl=en), [Google SMTP settings](https://support.google.com/mail/answer/7104828?hl=en).

Custom domain examples `noreply@<verified-domain>` và `support@<verified-domain>` **chỉ là target identity placeholders**, không config thật/sender đã được phép. Đổi MAIL_FROM_EMAIL không chứng minh Gmail SMTP cho phép gửi domain đó; provider/sender authorization hoặc verified send-as capability và domain authentication cần có bằng chứng. [Google send-as verification](https://support.google.com/mail/answer/22370?hl=en), [sender authentication guidelines](https://support.google.com/mail/answer/81126?hl=en). Không publish DNS mẫu áp dụng cho mọi provider.

Checklist khi chủ dự án giao chuyển đổi riêng:
1. Xác minh quyền sở hữu actual domain, assigned operator và approval sử dụng sender/support identities; không đăng ký domain/service trong task hiện tại.
2. Chọn SMTP provider cho phép sender domain và xác minh sender/account authorization/limits/TLS configuration theo provider; không assume Gmail consumer auth có domain permission.
3. Thiết lập SPF/DKIM/DMARC/alignment đúng provider; verify bằng records/received headers, không nhiều SPF records hoặc fake pass từ chỉ có DNS text. Đây là future ops step, không thay DNS ở task này.
4. Cấu hình inbound mailbox/forwarding có kiểm soát cho support@domain, chứng minh receipt/manual reply và admin access; From domain outbound không tự tạo inbox. Không tự thêm Gmail IMAP/webhook/inbound reader/ticket platform/buyer-seller forwarding.
5. Cập nhật MAIL_HOST/PORT/SECURE/USER/PASSWORD trong protected runtime env, restart/recreate backend theo separately authorized release; provider username không bắt buộc bằng visible From.
6. Cập nhật MAIL_FROM_NAME/MAIL_FROM_EMAIL và MAIL_REPLY_TO đúng sender/reply inbox được phép. Không đổi OTP/token expiry, recipients, subjects hoặc templates; no per-email caller overrides.
7. Cập nhật SUPPORT_EMAIL và public VITE_SUPPORT_EMAIL đồng bộ **thủ công** theo operating inbox; VITE_CONTACT_URL tiếp tục chỉ HTTP(S)/same-origin, không bỏ mailto vào đó. Values optional nhưng verified support channel là release requirement SUPPORT-01, không coi blank validation PASS là readiness.
8. Rebuild/frontend image khi VITE_SUPPORT_EMAIL thay đổi (Docker ARG + Compose build arg đã wired); runtime-only env không sửa compiled Vite bundle. Confirm Help/Footer show actual valid public mailbox/standard mailto on desktop/mobile/keyboard và khi logged out/suspended-user external support; invalid/missing value không fake email/CTA.
9. Khi được phép riêng, gửi/nhận controlled real OTP/reset/buyer/seller notifications và replies: verify correct From/Reply-To/To, auth SPF/DKIM/DMARC, spam/inbox arrival/expiry links và sender/recipient scope. Mock transporter PASS không delivery/inbox proof. Assign operator/hours/SOP/capacity trước công bố acknowledgement target; no unconditional2-day/7-day promise.
10. Chuẩn bị rollback về approved prior SMTP/sender/reply/support settings và prior frontend build/image nếu cutover lỗi; bảo toàn secrets an toàn, không print passwords/reset tokens/OTP/raw message/header bodies. No DB migration/backfill hoặc stock/user changes; normal mail outage/error behavior giữ như source.

**State:** checklist NOT EXECUTED; no actual Gmail address/credential read/copied/published by tools, no SMTP send/receive/inbox/domain/DNS/provider signup or VPS deploy. SUPPORT-01 approach APPROVED/verification PENDING; all Model B/privacy/consent/activation gates giữ. Basic email failures vẫn sanitized; committed Order remains committed khi notification fails, reset catches delivery failure/generic logs và verification may return503 as existing behavior. Không tạo queue/retry/accounting/ticket scope mới.


## 4. Build và verification trước release

Hai app build riêng, không root npm workspace. Các commands dưới đây **chưa chạy nguyên script trong audit**; audit đã chạy TypeScript/Vite emit vào temp và safe tests, xem bảng verification audit.

```sh
# Trên build runner sạch, đúng release revision; npm ci cài dependency ở bước release.
cd mamihub_back-end
npm ci
npm run prisma:generate
npm run prisma:validate
npm run lint
npm run build
# Chỉ safe suites khi chưa có DB riêng:
node node_modules/vitest/vitest.mjs run --exclude '**/*postgres.integration.spec.ts' --exclude 'test/**'

cd ../mamihub_front-end
npm ci
npm run lint
npm run build
```

Build Prisma generate cần config URL hợp lệ nhưng không nên dùng production credential cho build; dùng build-only config/environment và không copy env vào layers. Dockerfile backend đã generate với build-only dummy URL và ignore `.env`; không ghi connection string vào report. FE build chỉ public variables; mọi đổi domain/API/Google/footer vars phải rebuild, runtime env không rewrite bundled JavaScript.

Tests DB/E2E chỉ chạy với dedicated DB/container và provider mocks, cleanup scoped; `npm run test:e2e` backend/FE harness có ghi/xóa fixtures, không chỉ read-only. Chạy concurrency/order/history/cache specs, auth/ownership/admin/suspension/exchange và browser→API→DB, rồi mock-provider release suite. Kiểm production entrypoint không khởi tạo Chat hoặc gọi chat endpoints. Legacy chat-only cases không là release gate; chọn/tách test scope có review, không xóa tests/source/migrations Chat ở bước này.

`npm audit --omit=dev` không đủ đại diện backend Docker runtime vì optional Prisma CLI; scan exact image sau `npm prune --omit=dev --omit=optional`. Không audit fix force hay downgrade stack để chỉ đạt số0.

## 5. Database migration strategy

### Model B expand/cutover checklist — chưa thực hiện

- [ ] 0A/0B sandbox fail-closed, explicit all DB-test URLs, providers mocked, fresh current+legacy baseline; model-from-schema fixtures không thay full-migration RLS/CHECK/partial-unique proof.
- [ ] 1B COMPLETE trước2C/3A: per-product/TTL48h/method/negotiated fee đã APPROVED; còn lifecycle/active dedup/revision/schema/consent-retention/cancel-return-support/cash collector review. Không tự bật writers vì core decisions đã chốt.
- [ ] Additive per-product PurchaseRequest/status: direct listingId/quantity, server48h, buyer-scoped key/revision/consent; reviewed buyer+Listing active unique (không buyer+seller), FKs/CHECK/indexes/RLS; nullable unique Order.purchaseRequestId. Không RequestItem/parent group table nếu chưa có lý do approved. Exact DDL còn PROPOSED, chưa migration files.
- [ ] Legacy Order/OrderItem states/snapshots/address/coupon/allocated quantities giữ, null new link recognized; không data backfill release kho/convert PROCESSING thành unallocated PENDING.
- [ ] New request create/seller propose quote/buyer confirm vẫn PENDING, không stock/Order/coupon usage; method/fee phải được chọn rõ, không default30k hoặc null=free. Latest quote consent và atomic accept tạo one Order/one item/unique link + ACCEPTED cùng commit; contact/mail chỉ sau commit. New PREPARING proposal khác legacy ACCEPT, no second allocation.
- [ ] Requote/confirm revision và same-key create/accepted replay/lost-response/concurrent last-unit/partial failure tests trên migrated DB, independent sellers và current term changes verified.
- [ ] Expiry job chỉ PurchaseRequest PENDING, server approved expiry, bounded CAS/restart catch-up; không legacy/free/accepted Order timeout48h theo ngầm định, no pending stock release/purge.
- [ ] Coordinated FE/BE cutover đóng new POST/orders Model A creation phía backend; retained legacy order read/fulfillment. Old cached SPA explicit upgrade/domain error, không silent Order→PurchaseRequest response shape; drain in-flight old checkout boundary reviewed, no dual writes.
- [ ] Rehearse rollout/readers/schema compatibility trên cloned/anonymized isolated DB, enum additions committed riêng nếu cần trước data usage; never alter applied migration chỉ để vượt lỗi.
- [ ] Restore/rollback tiếp tục đọc request Order links và old multi-seller states; previous image không re-enable new Model A checkout. Maintenance/rollback write freeze/compatible image plan có owner, không reset/down-migrate/drop accepted records.

Những bước sau là migration strategy chung giữ nguyên; source history và protected legacy tables vẫn apply đầy đủ.

1. Xác nhận target/database role/TLS/network không in connection strings. Kiểm tra current `_prisma_migrations`, applied/failed/pending/checksums và schema thực bằng read-only tools trong operator-controlled session.
2. Có backup nhất quán và đã restore test; staging cùng PostgreSQL major/extensions/permissions càng gần production càng tốt.
3. Với DB mới: apply whole committed migration history. Với DB có tables và thiếu history: review baseline/drift thực tế, không đánh dấu tất cả applied mù. Không dùng `db push` thay migration vì RLS/partial unique/CHECK nằm SQL-only.
4. Rehearse migrations trên clone/anonymized snapshot hoặc DB test. Lifecycle migration có data backfill OrderItem.status/inspection và Listing RESERVED; check stock âm trước adding CHECK. Không tự sửa dữ liệu production trong audit.
5. Enum additions ở migration riêng trước data usage; không gộp enum+backfill tự tiện. Đánh giá lock duration/table size, dành maintenance window nếu cần. Schema-only validation không chứng minh sequence SQL apply.
6. `prisma.config.ts` ưu tiên DIRECT_URL, fallback DATABASE_URL. Migration/pg_dump cần direct hoặc session-mode connection phù hợp IPv4/IPv6; không dùng transaction pooler cho session-dependent tooling. Xem [Supabase Prisma guide](https://supabase.com/docs/guides/database/prisma).
7. Chạy migrate một operator/job duy nhất, exit0 rồi mới chuyển code; kiểm tra post-migration diff/no pending/checks và RLS cả22 bảng. Runtime không tự chạy migrate.
8. Kiểm tra backend DB role có đúng quyền bypass RLS/app grants theo design; Data API anon/authenticated không access protected tables. Không tắt RLS toàn bộ để làm backend chạy.

Không `migrate reset`, `db push --force-reset`, development seed/catalog refresh trên production. Không down-migrate enum/backfill bằng xóa schema. Cấp admin qua procedure có kiểm soát cho account đã verified, actor/record count reviewed; không dùng demo admin/password.

## 6. Docker/Compose release strategy

Operator chạy từ root với env thực đã phê duyệt. Checklist P1 phải hoàn tất trước commands deployment:

```sh
docker compose --env-file .env.production -f compose.production.yml config --quiet
docker compose --env-file .env.production -f compose.production.yml build --pull backend frontend migrate
# Sau backup, target và migration rehearsal được xác nhận:
docker compose --env-file .env.production -f compose.production.yml run --rm migrate
# Chỉ tiếp tục nếu migration exit 0:
docker compose --env-file .env.production -f compose.production.yml up -d --wait backend frontend
docker compose --env-file .env.production -f compose.production.yml ps
```

Không publish backend3000/database ports. Compose migrate profile `tools`, restart no; backend init/restart unless-stopped/grace30s/no-new-privileges; runtime USER node. Frontend Caddy health/dependency waits backend startup; không bảo đảm ongoing DB health hoặc zero downtime. Retain Caddy data/config volumes cho certificate state; không `down -v` khi nâng cấp.

Khuyến nghị build/scan ở CI hoặc runner rồi push immutable backend/frontend/migrate images với release tag/digest. Compose hiện dùng build contexts, chưa có image-tag release pipeline; versioned images/override là thay đổi follow-up, không được tự áp dụng lúc audit. Tránh build heavy trên VPS production đang phục vụ người dùng. Pin/patch base-image digests theo policy, không mặc định tag version được check-in mãi an toàn.

## 7. Ingress, Nginx và HTTPS

**Hiện repository dùng Caddy; không có Nginx config đang hoạt động.** Với VPS mới, dùng một ingress Caddy đã có. DNS domain được sở hữu trỏ A đúng IPv4; AAAA chỉ khi IPv6 hoạt động. Firewall mở HTTP/HTTPS cần cho ACME, SSH theo policy; nếu đã có ingress80/443, lập kế hoạch tích hợp trước, không tùy tiện stop service cũ.

Caddy hiện giữ prefix `/api`, body max45MB, flush_interval -1 cho pricing NDJSON, static immutable hashed assets và SPA deep-link fallback. Chặn `/api/docs`, docs-json/yaml, `/__test__`. Check backend network không cho public bypass này. Thêm SPA CSP phù hợp Google/images/font assets, review HSTS/security headers trên **HTML origin**; Helmet API alone không đủ.

Nếu operator bắt buộc reuse Nginx có sẵn: cần config review riêng, không copy giả domain/certs vào cấu hình thật. Phải có server_name domain thực, valid certificate/renewal, `/api` upstream giữ path, streaming proxy_buffering off, bounded upload body/timeouts, static SPA fallback và block docs/test, forwarded headers/trust chain phù hợp. Không dùng `proxy_pass` trailing-slash vô tình bỏ `/api`. Không thêm Chat route/upgrade/heartbeat; NDJSON pricing vẫn cần HTTP streaming không buffer. Chỉ đặt Nginx trước Caddy khi có lý do và audit lại trust-proxy hops; tránh hai ingress giành ports.

## 8. Domain, CORS, auth và nguyên tắc không Chat

- Production same-origin frontend → `/api`; FRONTEND_URL chính xác HTTPS origin, không path/query/credentials. CORS hiện exact origin + credentials, không wildcard.
- OAuth Google Authorized JavaScript Origins đúng domain frontend; FE/BE cùng client ID. Consent/publishing/test-user settings cần live verification; app không custom OAuth callback route.
- Backend hiện Bearer JWT/sessionStorage, không set cookies. Không checklist HttpOnly cookie như đã implemented; nếu đổi auth contract phải bổ sung Secure/SameSite/CSRF/CORS tests.
- `TRUST_PROXY_HOPS=1` chỉ khi request chain một ingress và backend không externally accessible. CDN phía trước hoặc ingress khác phải revalidate spoofed X-Forwarded-For tests.
- Không import ChatModule, mount ChatProvider/register ChatPage hoặc thêm `/socket.io/` proxy. Không yêu cầu websocket101/read/typing/reconnect tests hoặc Redis/shared adapter cho Chat.
- Giữ AppRoutes không có `/messages`/`/messages/:id`; unknown deep links recovery404. Không public CTA hứa nhắn seller; browser network core screens không có `/api/chat/*`, unread polling hoặc socket.io handshake.
- Giữ Prisma Chat tables/relations/RLS/migrations cũ trong full history và backup; không drop, truncate hoặc sửa applied migration. Orders, order email và ExchangeRequest REST vẫn thuộc release.
- Mô tả cách giao nhận 0đ trong listing và dùng request states hiện hữu; policy bàn giao/chi phí/khôi phục accepted cần rõ trước public. Không tự thay bằng contact public hay kênh chưa implemented.

## 9. Health, shutdown, resources và observability

Hiện `/api` là liveness string, DB connect+SELECT1 chỉ startup; Caddy admin config health không chứng minh business readiness. Thêm readiness DB query timeout bounded và giám sát ongoing DB; không phụ thuộc Google/AI/SMTP ở liveness. Theo [Compose health startup behavior](https://docs.docker.com/compose/how-tos/startup-order/), startup ordering không thay ongoing recovery plan.

Nest shutdown hooks và Prisma disconnect đã có; Compose init/grace30s. Chạy staging SIGTERM trong upload/checkout/NDJSON; kiểm tra transaction rollback/commit rõ, process dừng đúng thời gian, không retry order mù. Fire-and-forget order email có thể mất khi stop; monitoring/outbox policy cần chấp nhận.

Đo baseline RSS/CPU, frontend payload, Node event-loop latency, DB pool wait/active connections, upload concurrency peaks, rate-limit429 và error5xx. Với Prisma7 adapter-pg, pool settings thuộc pg driver, không áp dụng connection_limit kiểu cũ mà không kiểm docs; [Prisma v7 connection pool](https://docs.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool). Set bounded pool/timeouts phù hợp DB plan, kiểm IPv4/session pool connectivity và provider TLS certs. Không disable certificate verification để vượt lỗi.

Docker JSON logs3×10MB/service đã có. Thiết lập private structured logs/request IDs, alerts uptime/API readiness/DB/mail/storage/disk/RSS/5xx, redaction; không log tokens/password/body/connection strings. Monitor SMTP failures và order-confirmation backlog nếu outbox được bổ sung. Error tracking chỉ allowlisted context, không thu toàn address snapshot/sessionStorage.

## 10. Backup và restore

Chốt RPO/RTO với chủ dự án; đề xuất MVP bắt đầu daily encrypted offsite logical backup và pre-migration snapshot, retention có owner quản lý. Đây là đề xuất, không xác minh subscription/provider backup đang có; dữ liệu orders active có thể cần RPO ngắn hơn daily. Theo dõi backup job successful + restore drill, không chỉ file tồn tại.

Backup gồm schema/data/migration history/RLS/indexes/constraints và các roles/grants cần tái tạo; lưu Cloudinary image references + kế hoạch recover assets riêng, vì DB dump không chứa binaries Cloudinary. Retain env secrets qua secret store riêng, Caddy volume/cert renewal state và release image metadata; mã hóa và giới hạn access/retention PII.

Ví dụ command template không đưa credentials vào args; operator cấu hình `PGSERVICE` và `.pgpass` permission600 trong session phù hợp:

```sh
# PGSERVICE trỏ service đã xác nhận đúng DB nguồn; backup path do operator đặt.
pg_dump --format=custom --no-owner --file "$BACKUP_FILE"
pg_restore --list "$BACKUP_FILE"
# Chỉ khi PGSERVICE được đổi sang DB restore RIÊNG đã xác nhận, không app DB:
pg_restore --no-owner --exit-on-error --dbname "$RESTORE_DATABASE_NAME" "$BACKUP_FILE"
```

Các biến shell trong mẫu không phải env app và chưa có giá trị. Tooling backup connection cần session/direct, không transaction pooler. Restore drill phải kiểm counts/checksum nghiệp vụ, users/auth hashes an toàn, order snapshots/lifecycle/reserved stock, FKs/RLS/partial unique/check, và smoke core flows. Không public data restored/anonymization thiếu. Đo thời gian và ghi evidence; restore database production là thao tác riêng được quyết định, không tự chạy.

## 11. Rollback

**Model B caveat:** Sau khi có new requests/accepted linked Orders, không rollback về image chỉ biết Model A rồi mở new POST/orders; có thể tạo sai commitments và bỏ qua requests. Giữ writes đóng, dùng compatible previous release hoặc forward fix theo rehearsal. Schema additive không làm older business code tự đúng. Không restore stock/convert legacy pending Orders để “làm sạch” cutover.

Trước deploy ghi current image digests/release tag, migration state và backup timestamp. Giữ previous images sẵn; một release change code+schema phải có compatibility matrix.

1. Lỗi app nhưng schema backwards-compatible: chuyển previous image tags/digests bằng release config đã chuẩn bị, `up --wait`, smoke; không cần restore DB.
2. Migration failed: giữ app cũ/chặn writes theo plan, inspect failed migration và fix forward có review; không rerun reset hoặc mark resolved mù.
3. Schema/data không backward-compatible: không rollback image rồi hy vọng DB tự đổi; prefer forward corrective migration. Restore chỉ với accepted data-loss window và write freeze/reconciliation plan.
4. Restore mất những orders/exchange requests sau backup; phải có support/audit reconciliation trước đưa traffic lại. Vẫn bảo toàn dữ liệu legacy trong backup/restore. Không xóa mới data để làm tests pass.
5. JWT secret rotate/cert/domain rollback có tác động sessions/URLs; có thông báo relogin/rollback config phù hợp.

Compose current rebuild/up có downtime, không zero-downtime guarantee. Không `down -v`, không xóa Caddy certificate volumes, không seed lại database. Rollback drill trên staging phải là acceptance evidence.

## 12. Production smoke checklist

Dùng accounts/listings test được quản lý, không gửi email/provider calls tới người không liên quan; cleanup/moderation reversibly theo plan.

- [ ] Publish exact owner-approved3 copies/v1 chỉ sau notice/privacy URL/content/legal basis and active policy/configuration verified; server actor/time/request/quote/own selection/version/digest + affirmative events captured. No fake live/publication claim, no unknown/stale/false/forged consent. THIRD_PARTY deferred/out of MVP, rejected backend với unsupported fields/no coercion; no third-party form/OTP/SMS/recipient accounts. SELF declaration/owned Address/name match không identity/phone verified.
- [ ] Buyer create unchecked SELF affirmation; seller own handover consent trước final accept; latest confirmed quote gồm own data/version + backend price/quantity/method/fee/collector/total. Changed contact/terms invalidates old binding; unchanged no extra confirmation. Seller withdrawal blocks old consent; afteraccepted changes/support no destructive Order/snapshot/stock rewrite. Private events/snapshots bind commit, no PII audit/hash/log/email/generic serializer. Legacy reads/history retained; new legacy transaction routes cannot bypass SELF contract at cutover.
- [ ] PRIVACY-01 reviewed SELF rights/purpose/basis/contact retention/legacy snapshots/key recovery/active cases/backups/restore/redaction;90d proposal not purge permission. SUPPORT-01 actual inbox/operator/hours/suspended access/case auth/audit/capacity verified;72h recommendation/no cutoff,2day acknowledgement target only capacity proven. No fake legal/support closure from approved copy.
- [ ] Private contact appears only after final ACCEPTED+actual Order commit/latest terms, never in pending/list/public snapshots/email. Owned buyer/seller projections/no User/Address dump; foreignbuyer/seller404, ADMIN without legitimate participant/case denied. Case read reason/assignment/audit, no arbitrary role bypass/impersonation.
- [ ] Buyer detail/selected seller detail tel/copy real success and error; mobile/keyboard/loading/unauthorized/expired/unavailable/revoked states. No contact bulk preload/MarketplaceProvider/persistent storage/query/analytics/traces; no-store headers even errors. Copy toast after Clipboard resolve, no fake fallback integration.
- [ ] Authoritative completedAt +7d expiry, cancellation ordinary revoke, active return/support narrowly authorized exception; no case-exists participant-global reopen, no reset from item.updatedAt. FREE selected accepted/completed provenance/window separate, no SALE Order/TTL. Missing legacy capture/time handled reviewed migration/privacy path, no synthetic dates/consent/current Address fallback.
- [ ] Actual public support URL/inbox/assigned operator/coverage verified; suspended-user SOP available outside login;72h recommendation/late case handling,2-businessday target published only capacity proven, no unconditional SLA/7-day resolution promise. Storage/encryption/key/backup restore/privacy sign-off + legacy fulfillment access preserved before public B activation.

- [ ] HTTPS valid, ACME renew/network, SPA deep links, static missing asset404; API source URL same-origin không localhost.
- [ ] `/api` liveness, readiness DB thực, alerts5xx/DB outage, docs/test ingress404, backend3000 không public.
- [ ] Register → email OTP đúng sender/domain → verify → password login; wrong/expired/over-attempt OTP/resend cooldown; generic forgot-password; reset single-use → sessions revoked; Google verified-account sign-in.
- [ ] USER không truy cập admin APIs (403); no JWT401; suspended session denied. Foreign cart/address/order/listing/upload requests404/403 và không leak dữ liệu.
- [ ] Owned images MIME/size/count/quota enforced; avatar/listing attached image không delete được; provider outage trả sanitized error và existing browse vẫn chạy.
- [ ] SALE create PENDING không public → ADMIN approve ACTIVE; reject reason; edit cần review lại; hidden category/suspended seller không public; delete giữ history.
- [ ] Search/filter/sort/page đúng; loading/error/empty/retry; favorites không duplicate, cart không own/FREE_EXCHANGE.
- [ ] Model B quote/request/accept authoritative totals/no coupon/no30k default; approved seller/real-supported carrier collector + confirmed fee/collection terms immutable. Declarations/evidence no fake paid/remitted, DELIVERED≠PAID; no extra post-Order charges.
- [ ] Model B: N buyers same stock1 tạo PENDING không stock/Order; ACCEPT 2 concurrently chỉ một allocation/Order, loser không partial mutation. Stock2 capacity đúng; seller A accept không chờB. Mỗi request chỉ một Listing: failure rollback stock/request/Order của transaction đó, không rollback request độc lập đã commit; không có coupon allocation. Kiểm thử rollback multi-item legacy riêng, không chuyển invariant đó sang Model B.
- [ ] Create same-key/lost response/reload trả cùng per-product request; cart reconcile riêng từng request/key, không giả atomic batch hoặc parent group. ACCEPT replay unique Order link/no second stock/email, owned reconciliation và cross-user authorization verified.
- [ ] Changed price/quantity/address/method/ship/material terms → latest buyer revision reconfirm trước final accept; unchanged confirmed quote không extra confirm. Seller propose/confirm không ACCEPTED; quantity shortage không partial/reduced allocation; A/B Listing độc lập dù cùng seller/cart. Coupon rejected, không coupon requote branch.
- [ ] Legacy allocated PROCESSING/multi-seller/snapshots/cancel/returns giữ; new approved Order/item both PREPARING/no second ACCEPT. Origin-aware named cancel/return/resellable proof/audit, no legacy action bypass new policy.
- [ ] Seller chỉ thấy own fulfillment items/total và allowed shipping fields; accept/reject/ship valid states, buyer không complete trước ship; return received mới release, partial order payable consistent.
- [ ] PENDING expiry 48h server APPROVED: persisted EXPIRED + bounded restart catch-up, no retry/refresh/requote/confirm extension, no stock release hoặc legacy/accepted/free timeout. Time recheck sau accept locks; expired dedup slot/same-key replay đúng. Unavailable terminal reason/state theo policy đã chốt; không auto resurrection/oversell.
- [ ] FREE_EXCHANGE0đ request no cart; no self request, no duplicates theo rule mới; accept một người, reject others, complete SOLD; edit-type/request reapproval regression fixed.
- [ ] Không Chat: không CTA/menu messages, không chat REST/unread/socket từ core screens; deep links Chat recovery404; legacy tables/migrations/data giữ nguyên.
- [ ] Quy trình 0đ không Chat thử đủ request→accept→bàn giao→complete; không hứa đối thoại chưa có, không lộ contact PII.
- [ ] Notification center/voucher/carrier/payment chưa implemented không bị copy/buttons quảng bá là thật; order emails buyer/seller gửi đúng nhóm không leak other seller.
- [ ] AI thiếu key/provider outage/invalid response fallback, listing save vẫn thành công; evidence/currency/matching phù hợp; real-provider usage budget cap và alerts trước paid enablement.
- [ ] Cold-cache province provider unavailable behavior được chấp nhận/handled; Photon lỗi vẫn cho nhập manual address.
- [ ] Container restart/SIGTERM, DB outage after boot, restore drill, rollback previous image/schema compatibility, logs không chứa sensitive values.

## 13. Rủi ro còn lại và tiêu chí chuyển GO

Sau sửa P1 và hoàn tất gates, chỉ xét CONDITIONAL GO cho MVP với small controlled traffic, bounded providers/uploads, monitoring và rollback/restore có evidence. Chat bị loại khỏi MVP, không có workstream tích hợp. Notification center/review/carrier/payment không được assumed available; order emails vẫn thuộc core release. Baseline AI có thể release khi paid provider disabled; SMTP/Cloudinary/structured addresses vẫn cần live smoke.

Chưa có load/soak benchmarks, penetration test, real DB migration/RLS grant verification, external deliverability/provider accuracy hay production VPS/domain deployment của lần audit. Healthcheck/build/test-unit passes là necessary checks, không đủ GO. Người quyết định release cần ký nhận remaining P2, capacity thresholds và support/recovery ownership.
