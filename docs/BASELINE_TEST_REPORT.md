# Mamihub — Baseline Đợt 0A và 0B

Ngày kiểm tra: **09/10/2026**, Windows/PowerShell tại repository hiện có. Nguồn quyết định: [PRODUCT_DECISIONS.md](PRODUCT_DECISIONS.md); phạm vi: [PRODUCTION_FIX_PLAN.md](PRODUCTION_FIX_PLAN.md).

**Lịch sử baseline:** Mục 1–9 là kết quả 0A/0B trước quyết định loại coupon, giữ nguyên pass/fail cũ. Mục 10 là baseline sau DR-A10; mục 11 ghi PR-1A và failure auth tại thời điểm chưa biết nguyên nhân. **Mục 12 là triage auth mới nhất**, giữ evidence cũ và phân loại root cause riêng. Không dùng việc thay đổi scope để sửa kết quả failures trước đây thành PASS.

## 1. Kết luận và phạm vi

**0A đã thiết lập và kiểm chứng sandbox PostgreSQL riêng. 0B đã lấy baseline thực tế, nhưng chưa có baseline xanh hoàn toàn:** PostgreSQL integration có lỗi coupon trên schema chạy đầy đủ migration history. Không sửa nghiệp vụ hoặc constraint để làm tests pass. Kết quả dưới đây là source hiện tại/legacy checkout, **không chứng minh Model B đã triển khai**. Gate 1B trước 2C/3A vẫn giữ nguyên; không tự phê duyệt các chính sách còn PENDING/PROPOSED.

Chỉ thay đổi test infrastructure, guard/fixtures/config kiểm thử, seed isolation và tài liệu. Không sửa controller/service/DTO nghiệp vụ, frontend UI, Prisma schema, SQL migrations, dependency/lockfile, Compose production, Caddy hoặc cấu hình VPS. Không truy cập Supabase, chạy migration/seed/cleanup production, gửi email thật hoặc gọi AI/search trả phí.

Đã đọc AGENTS gốc/backend/frontend và rà soát package scripts, TypeScript/Vite/Vitest/Playwright, Prisma, Dockerfiles/Compose/Caddy, test setup/browser harness và các scripts migration/seed/maintenance liên quan. Inventory 59 file cấu hình/scripts được lưu tại `.tmp/baseline/config-review-inventory.json`. Các scripts live pricing smoke/cache debug/catalog maintenance không thuộc baseline an toàn và **không chạy**.

## 2. Môi trường đã kiểm chứng

| Thành phần | Thực tế |
| --- | --- |
| Host | Windows, PowerShell; Node **22.22.3** |
| Docker | Docker Desktop **4.90.0**, Engine **29.7.2**, context `desktop-linux`; local daemon |
| PostgreSQL | Image `postgres:17.6-alpine`; server xác minh **17.6**, Linux container |
| Sandbox | Compose project `mamihub-test`, một service PostgreSQL; port chỉ publish **127.0.0.1:55432** |
| Database | `mamihub_test`, database comment marker riêng; không dùng Supabase URL |
| Storage/network | `tmpfs` cho PGDATA, network bridge riêng; không mount data/volume production |
| Giới hạn PostgreSQL | Memory limit 512 MB, 1 CPU; healthcheck `pg_isready` |
| Backend packages đã cài | NestJS core 12.1.2; Prisma/client 7.10.0; pg 8.23.1; Vitest 4.1.11; TypeScript 6.0.3 |
| Frontend packages đã cài | React 19.3.0; Vite 8.3.2; TypeScript 6.0.3; Playwright 1.63.0; ESLint 10.11.0 |

Phiên bản là package thực sự trong `node_modules`, có thể khác minimum/range trong package.json. Không chạy npm install/ci hoặc thay lockfile. PostgreSQL 17.6 là môi trường local test; chưa xác minh version, extension, grants hoặc role thực tế trên Supabase.

Compose dùng bridge riêng vì Docker Desktop trong lần thử này không publish host port cho network `internal: true`; guard từ chối connection trước mutation. Đã đổi **chỉ Compose test** sang bridge và xác minh publish loopback. Không tuyên bố network bridge này là một cơ chế chặn toàn bộ egress.

## 3. Fail-closed và provider isolation

- `test/test-safety.mjs` yêu cầu explicit sandbox intent và cả bốn biến `DATABASE_URL`, `DIRECT_URL`, `ORDER_TEST_DATABASE_URL`, `PRICING_TEST_DATABASE_URL`. URL phải cùng identity/credentials, đúng loopback IP, port/database/user test; cấm query schema tùy ý, hostname từ xa, localhost thay thế, thiếu biến hoặc mixed targets. Diagnostics không in credentials/URL được cung cấp.
- Trước migration, seed, fixture và cleanup: kết nối chỉ đến URL đã allowlist, kiểm tra `current_database`, `current_user` và database comment marker. Một database local có tên giống nhưng thiếu marker cũng bị từ chối.
- Runner từ chối database variables được kế thừa không hợp lệ **trước khi** dựng môi trường test. Không âm thầm ghi đè Supabase URL bằng URL local để che lỗi cấu hình.
- Password test được sinh vào `.env.test.local` ở gốc, đã ignore; không đưa vào report/source. Runner không kế thừa app/provider credentials; dùng non-secret example defaults và test overrides để không nạp giá trị thật từ `.env` vào Nest/Vite.
- `prisma.test.config.ts` có guard riêng, không fallback sang `prisma.config.ts` production. Schema/migrations production được đọc nguyên trạng. Seed hiện có giữ development-only và bổ sung URL/marker guard trước kết nối ghi dữ liệu; runner seed tắt demo data.
- Backend unit setup, E2E setup và browser server dùng guard/network isolation. Browser startup và fixture cleanup kiểm lại marker. Integration SQL chỉ tạo/drop schema có tên fixture được kiểm tra, trên sandbox đã xác minh.
- `network-isolation.mjs` chặn unmocked external fetch và TCP socket đến host ngoài loopback; fetch loopback không được redirect ra ngoài. Unit tests vẫn được phép dùng fetch/provider mocks theo test contract; không ép flags AI-disabled làm thay đổi giả định của unit tests.
- E2E/browser dùng MailService mock; browser dùng upload/location mocks. AI/search runtime test tắt, keys bị loại bỏ. Không kiểm tra SMTP deliverability, Google OAuth hoặc Cloudinary thật trong lượt này.

**Giới hạn:** Guard bảo vệ những entrypoint kiểm thử/seed đã tích hợp và runner migration test. Không phải sandbox hệ điều hành hoặc firewall; không thể ngăn người có quyền tự chạy SQL/raw client tùy ý. `prisma.config.ts`/`prisma:migrate` production giữ nguyên để không phá deployment; **không sử dụng chúng cho tests**. Một marker cố tình giả mạo không phải ranh giới bảo mật trước người đã có quyền quản trị DB.

## 4. Commands và kết quả cuối cùng

Tất cả action dưới đây dùng prefix tại gốc repository:

```powershell
node mamihub_back-end/test/sandbox.mjs <action>
```

Runner gọi binaries/scripts thực tế đã cài; action, args, exit code, thời gian và log nằm trong `.tmp/baseline/results.json`. Logs từng attempt và alias log mới nhất trong cùng thư mục; không commit runtime artifacts. Exit code trong bảng là **lần cuối cùng** của action, không che những lần thử lỗi ở mục 7.

| Action | Command thực tế chính | Kết quả |
| --- | --- | --- |
| `init`, `up` | Sinh settings ignored; Compose test `up -d --wait` | PASS; database healthy, loopback publish xác minh |
| `migrate` | Prisma `migrate deploy --config prisma.test.config.ts` | PASS; đủ 14 migrations; chạy lại báo no pending migrations |
| `verify` | `node test/verify-migrations.mjs` | PASS; catalog, negative constraints, RLS và rollback fixture |
| `seed` | Prisma `db seed --config prisma.test.config.ts` → seed hiện có, demo=false | PASS; chỉ sandbox, không demo/admin account hoặc external calls |
| `safety` | Node test runner trên URL/marker/network/entrypoint tests | PASS **7/7**, không skip |
| `lint-backend` | `oxlint --type-aware src/ test/` | PASS exit 0, **8 warnings có sẵn**, 0 errors |
| `lint-frontend` | `eslint .` | PASS exit 0 |
| `type-backend` | `tsc --noEmit --incremental false` | PASS exit 0 |
| `type-frontend` | `tsc -b` | PASS exit 0 |
| `build-backend` | `nest build` | PASS exit 0; browser runner cũng build backend thành công |
| `build-frontend` | `vite build`, sau frontend typecheck | PASS exit 0; warning bundle lớn |
| `validate` | Prisma `validate --config prisma.test.config.ts` | PASS |
| `drift` | Prisma diff config datasource → schema, `--exit-code` | PASS exit 0, no difference detected |
| `unit` | `vitest run`, DB integration opt-in tắt | **480 pass / 0 fail / 21 skip**, 30 files pass, 4 integration files skip |
| `integration` | Bốn PostgreSQL integration files, sandbox variables bật | **16 pass / 5 fail / 0 skip**, 2 files pass, 2 files fail |
| `e2e` | Vitest config E2E, actual Nest HTTP + migrated database | **15 pass / 0 fail / 0 skip** |
| `browser` | Existing frontend `scripts/test-api.mjs`; actual loopback Nest/API/DB + Chromium | **10 pass / 0 fail**, khoảng 1,4 phút |
| `release` | Playwright release config, UI với REST/provider mocks | **68 pass / 0 fail / 0 skip**, khoảng 3,3 phút |

21 integration tests skip trong `unit` được chạy riêng ở action `integration`, không phải bỏ qua hoàn toàn. Frontend package không có Vitest/unit script/dependency riêng; không bịa hoặc thêm framework chỉ để có thêm test count. Backend 480 gồm unit/service/config/serializer và HTTP tests dùng dependency mocks, không phải tất cả là end-to-end.

Frontend build dùng Vite production mode với **test configuration**; bundle generated gọi loopback API và không phải artifact để deploy production. Browser release tests cũng xác nhận no-Chat UI/background requests bằng mocks; không thêm Chat vào application.

## 5. Migration/constraints/indexes/RLS

Đã áp dụng **toàn bộ 14 migration files** qua Prisma deploy vào public schema của sandbox; lần deploy tiếp theo không apply lại. Không migrate reset/db push/seed production hoặc sửa lịch sử. Checksum các SQL hiện có lưu tại `.tmp/baseline/migration-checksums.json`.

Verifier đối chiếu migration names với `_prisma_migrations`, mọi named CREATE INDEX/CONSTRAINT/ENABLE RLS trong lịch sử với catalog: **38 named indexes, 65 constraints, 22 RLS tables**, không public policies. Đây là tổng theo tên khai báo migration, không phải tuyên bố chỉ có 38 catalog indexes (PK cũng có indexes).

Behavior verification dùng fixtures trong transaction rồi rollback:

- Listing stock/SALE price/age; cart quantity; OrderItem quantity/price; Order totals; Report target XOR; address hours; verification attempts.
- Partial unique một live default address, một accepted FREE_EXCHANGE/request per listing, một open request per requester; favorites uniqueness; FK reject target không tồn tại.
- Upload attached FKs đúng ON DELETE RESTRICT trong catalog; partial predicates kiểm tra tồn tại.
- Giả lập roles `anon` và `authenticated` NOLOGIN. GRANT chỉ trong transaction rollback để kiểm tra RLS thực sự, không chỉ permission denied vì thiếu grants. SELECT không đọc được dữ liệu trên cả 22 bảng; INSERT User bị RLS từ chối cho cả hai roles.

Prisma schema diff báo no difference **không chứng minh SQL-only CHECK/RLS/partial indexes đúng**; verifier riêng là evidence cho phần này. Các integration order/coupon trước đây tạo schema từ Prisma datamodel nên thiếu SQL-only invariants; đã chuyển fixture sang replay historical SQL trong schema test riêng. Đây là chỉnh test fidelity, không migration/business change.

## 6. Lỗi có sẵn và việc cần sửa

### BASE-001 — P1: discounted checkout xung đột Order_totals_check

**Đã xác minh. Phạm vi backend/database; tồn tại trước lượt này.**

- `mamihub_back-end/prisma/migrations/202610030001_initial/migration.sql:375`: total phải bằng subtotal + shipping.
- `mamihub_back-end/src/modules/orders/orders.service.ts:35–42`: Order có coupon lưu total = subtotal + shipping − discountAmount, kèm redemption.
- `mamihub_back-end/prisma/migrations/202610080002_admin_completion/migration.sql` thêm coupon/discount nhưng không thay constraint totals cũ.
- `orders-postgres.integration.spec.ts` test full cancellation/coupon ghi nhận PostgreSQL **23514**, `Order_totals_check`, tại Order create. Test coupon không tạo được Order, nên các kiểm tra snapshot/quota tiếp theo không pass; riêng snapshot test phụ thuộc Order đã tạo nên có lỗi dây chuyền missing record.

**Tái hiện:** `sandbox.mjs integration` trên đầy đủ migration history. Tổng kết thực tế 5 fail: 4 coupon suite, 1 order suite. Nguyên nhân CHECK xác minh trực tiếp ở order coupon test; việc mọi concurrent coupon failure cùng nguyên nhân là suy luận phù hợp source và kết quả zero successful orders, không phải bằng chứng rằng coupon concurrency đã được kiểm chứng thành công.

**Tác động:** Checkout dùng discount dương thất bại trên database cài đầy đủ history; tests dựa schema-generated trước đây không phát hiện được. Không tự nới constraint/disable coupon trong 0A/0B.

**Đề xuất PR riêng:** Forward migration điều chỉnh totals invariant theo authoritative discount snapshot đã review; kiểm discount bounds/nonnegative total, giữ dữ liệu legacy. Rà soát trạng thái schema thực tế khi bước deploy được phép; không rewrite initial migration. Nếu chọn tắt coupon tạm thời, phải quyết định rõ và enforce backend, không chỉ ẩn frontend.

**Acceptance:** Đủ 21 PostgreSQL integration tests chạy, không skip; coupon discounted checkout thành công và snapshots chính xác; negative/malformed totals vẫn bị từ chối; global/per-user/new-user competing coupon tests thực sự có winner và rollback loser; legacy không coupon/cancel/return vẫn đúng; migration fresh và existing legacy fixture đều pass. Đây là prerequisite cho luồng coupon của Model B, không tự chọn funding/grouping policy còn PENDING.

### BASE-002 — P2: PostgreSQL fidelity của test fixtures trước đây chưa đủ

**Đã xác minh; test infrastructure đã được sửa trong lượt này.** Order/coupon integration fixtures từng gọi Prisma diff từ datamodel, bỏ qua CHECK/RLS/partial indexes của SQL history. Có thể tạo cảm giác baseline xanh với schema khác deploy thực tế. Evidence là setup cũ trong hai integration files và BASE-001 sau replay full migrations. Không còn dùng datamodel diff cho hai full marketplace fixtures; pricing temporary tables/cache-only schema vẫn là tests chuyên biệt, không được xem là migration acceptance.

Acceptance infrastructure: full migration verifier PASS; schema fixtures có đầy đủ historical SQL; BASE-001 vẫn để fail. Không close vấn đề nghiệp vụ vì fixtures đã sửa.

### BASE-003 — P2/P3: warnings và giới hạn kiểm chứng

**Đã xác minh:** Backend lint 8 warnings, 0 errors, cùng các vị trí nghiệp vụ/test đã có (unused variable trong coupon test, optional chaining/sort trong E2E, DTO spreads, OpenAPI regex). Không sửa ngoài scope. Vite main chunk khoảng **829 KB minified / 245 KB gzip**; build không fail, cần đo UX/load trước quyết định optimization. Có `pg` query-concurrency deprecation và Vite tsconfig paths plugin notice; không tự nâng dependency/refactor.

**Chưa kiểm chứng:** RAM/RSS, connection pool và load toàn stack trên VPS 2GB; production native image boot/shutdown/Caddy HTTPS; provider thật; backup/restore/rollback; Model B. Không coi build/test pass là production GO.

## 7. Lỗi môi trường và regression trong quá trình dựng harness

| Nhóm | Quan sát thực tế | Xử lý trong phạm vi 0A/0B |
| --- | --- | --- |
| Môi trường Docker | `internal` network không publish port trên Docker Desktop; identity check fail với ECONNREFUSED | Fail-closed hoạt động, không migration; đổi bridge test, up lại và verify marker trước ghi dữ liệu |
| Regression test config | Lần unit đầu force flags/blank defaults khiến 10 mocked-pricing tests fail (470 pass) | Tách unit environment khỏi runtime overrides; rerun **480 pass**; không sửa pricing code/assertions |
| Regression test config | Hai E2E startup attempts fail validation vì blank durations, trong đó sanitization regex làm trống PASSWORD_RESET_EXPIRES_IN; mỗi lần 15 tests chưa chạy | Dùng example non-secret defaults; chỉ scrub credential keys có suffix; final **15 pass** |
| Regression test config | Browser attempt đầu fail startup cùng duration issue | Final browser **10 pass**, actual DB/API |
| Môi trường PATH | Seed CLI không tìm thấy local tsx khi chạy Node trực tiếp | Thêm backend node_modules/.bin vào child PATH; final guarded seed PASS |
| Regression infrastructure | Lint initial harness có floating Node test promises và unused import; sau đó một network wrapper warning | Sửa chỉ harness, final lint **8 existing warnings / 0 errors** |
| Có sẵn, không sửa | 5 full-schema integration failures thuộc coupon/Order CHECK | Ghi BASE-001; không xếp thành regression của nghiệp vụ do 0A/0B |

Không xóa/đổi assertions nhằm đạt pass. Các lỗi harness đã sửa không được gán thành lỗi production của Mamihub. Skip do setup thất bại trong attempts cũ không phải final E2E coverage.

## 8. Reproduce và vận hành sandbox

Chạy tại gốc repository; dependencies và browser binary hiện có phải sẵn. Mỗi command phải được kiểm exit code trước bước phụ thuộc tiếp theo; không chạy production Compose/config hoặc trỏ URL thủ công.

```powershell
node mamihub_back-end/test/sandbox.mjs init
node mamihub_back-end/test/sandbox.mjs up
node mamihub_back-end/test/sandbox.mjs migrate
node mamihub_back-end/test/sandbox.mjs verify
node mamihub_back-end/test/sandbox.mjs safety
node mamihub_back-end/test/sandbox.mjs unit
node mamihub_back-end/test/sandbox.mjs integration
node mamihub_back-end/test/sandbox.mjs e2e
node mamihub_back-end/test/sandbox.mjs browser
node mamihub_back-end/test/sandbox.mjs release
```

Lint/type/build/validate/drift dùng action ở bảng 4. Seed là optional command `sandbox.mjs seed`, development-only, demo=false; tests tạo fixture riêng, không cần demo seed để pass. Có thể gọi backend `npm run test:sandbox -- <action>` hoặc `npm run test:integration`; scripts mới không thêm dependencies.

Không chạy safety suite song song với DB suites: marker negative test tạm đổi comment rồi restore trong finally. Không chạy browser và release song song: browser script rebuilds frontend dist. Unit/lint/type có thể chạy độc lập; từng DB fixture vẫn có ownership/unique schema.

Cleanup bằng `sandbox.mjs down` chỉ quản lý project/file Compose test cố định, không `--volumes` hoặc production service. PGDATA tmpfs là disposable: khi container bị stop/remove, dữ liệu test mất; up lại phải migrate lại trước tests. `.env.test.local` giữ password riêng để tái tạo sandbox; không chép vào VPS. Nếu marker/URL guard fail, dừng mutation; kiểm đúng Compose test thay vì bypass guard.

Sau baseline đã chạy `sandbox.mjs down` thành công: container/network test được gỡ để giải phóng tài nguyên, không còn service chạy trong project `mamihub-test`. Test data disposable đã mất; logs/report và cấu hình tái tạo vẫn giữ. Không tác động các Docker projects khác.

## 9. Preservation, artifacts và phần chưa chạy

Trước sửa đã snapshot SHA-256 **682 repository files** (tracked + untracked không ignore). So sánh sau sửa xác nhận chỉ các existing files thuộc test infrastructure/seed/package scripts thay đổi; business source, schema, lịch sử migration, dependencies/lockfiles và production configs giữ nguyên. Các thay đổi người dùng có sẵn không bị reset/stash/revert. Các generated dist/cache/test artifacts có thể được build runner cập nhật, không phải application source.

Artifacts local: `results.json`, logs từng attempt, config inventory, migration checksums, original hashes và changed-file inventory tại `.tmp/baseline/`; Playwright artifacts ở frontend `test-results/`. Logs/tests chỉ có synthetic fixtures; không dùng PII hoặc credentials thật trong báo cáo. Không commit `.env.test.local`, logs hoặc traces.

Không chạy: live pricing smoke/replay có dependency provider thật, real SMTP/OAuth/upload, catalog enrichment/refresh, production seed/migration, deployment/backup/restore, lịch sử Stitch/demo specs ngoài active Playwright configs, frontend unit suite không tồn tại, load/VPS2GB acceptance, Model B tests/schema/API. REST-mocked release tests không thay thế actual HTTP/database tests.

**Next:** xử lý BASE-001 bằng PR nhỏ riêng khi được giao; hoàn tất 1B decisions; sau đó mới 2C/3A. Baseline được thu thập, nhưng 5 integration failures vẫn mở và không có kết luận Production GO.

## 10. Baseline mới — Production MVP không Coupon/Voucher

Quyết định chủ dự án hiện tại (DR-A10): không coupon/voucher trong mọi giao dịch mới, kể cả Model B. BASE-001 không được sửa bằng migration/CHECK trong lượt này; discounted creation bị loại khỏi runtime, không còn blocker cho luồng mới không coupon khi regression pass. Lỗi cũ vẫn tồn tại ngoài release scope. Next ở mục 9 là đề xuất lịch sử trước DR-A10, không còn yêu cầu triển khai coupon hoặc sửa CHECK cho feature đã loại.

### 10.1 Source/API/UI inventory và thay đổi nhỏ

| Vị trí | Trước → sau |
| --- | --- |
| `src/modules/cart/cart.dto.ts`, `cart.controller.ts`, `cart.service.ts` (backend) | Coupon field/quote eligibility → DTO không field, body bị strict ValidationPipe reject, query/service guard, zero-discount quote |
| `src/modules/orders/orders.controller.ts`, `orders.service.ts` | Eligible/CAS/redemption trong checkout → reject couponCode trước mutation, không redeem; new couponId/code null, discountAmount=0, total=subtotal+shipping |
| `src/common/transaction-policy.ts` | Policy helper cho creator hiện tại/future PurchaseRequest; không tạo endpoint/schema Model B |
| `src/modules/coupons/coupons.module.ts` | Không đăng ký controller coupon trong MVP; giữ module/service/controller source. API admin coupons GET/POST/PATCH trả 404, Swagger không có mounted routes |
| `src/modules/admin/admin.service.ts` | Dashboard không query/promote coupon activities/dead edit links; historical audit/order read không đổi |
| Frontend AdminPage/AdminLayout/admin.utils | Gỡ coupon import/routes/menu/marketing navigation; giữ source AdminCoupons/admin client/type để tránh xóa diện rộng |
| CheckoutPage/types/screens/mock checkoutViews | Gỡ voucher label không dùng; actual checkout đã không có input áp mã và không gửi coupon; thêm regression để khóa contract |
| GuestExplorePage | Gỡ voucher 50k/bonus promotion; copy trung tính về marketplace |
| AdminOperations/OrderTotalsSummary/orderFulfillments | Không coupon CTA; zero discount không hiện row; nonzero **historical** receipt/code/total vẫn đọc, không áp zero-discount rule lên đơn cũ |
| Prisma/SQL/serializers/lifecycle/mail | Schema, migrations, RLS/FKs, coupon/redemption data model, historical discounts, quota release khi cancel, group totals và email historical snapshots giữ nguyên |

Source quét còn coupon references có chủ đích: legacy CouponsController/Service/DTO/OpenAPI schemas, unmounted AdminCoupons và adminApi methods, DemoProvider/mock data/unmounted OrderSummary/Chat demo, audit action labels/filters để đọc history và Order read fields. Chúng không là API/UI tạo coupon của MVP. Không xóa Chat/Coupon tables, migrations, data hoặc whole module.

**Contract mới:** Body/query couponCode, kể cả null/rỗng, bị 400; không ignore rồi âm thầm tạo Order. Quote/create services cũng reject direct coupon calls. Global DTO whitelist bảo vệ FREE_EXCHANGE endpoints; backend E2E có negative case couponCode trên `/api/exchanges`. Client totals/discount/seller/price không authoritative. Subtotal mới = Σ(unitPrice×quantity), discountAmount=0, total=subtotal+shipping. Shipping 30k/seller là source legacy được giữ, **không phê duyệt policy Model B shipping**.

PurchaseRequest/confirm/accept **chưa có**. Model B plan phải reuse policy/strict DTO, không coupon intent/quota/redemption/funding hoặc discount allocation. Không tuyên bố đã kiểm thử API chưa tồn tại.

### 10.2 Phân loại tests: scope thay đổi, không sửa BASE-001

| Nhóm | Trạng thái / cách xử lý |
| --- | --- |
| 4 coupon PostgreSQL creation/quota/snapshot tests cũ | Giữ bodies trong `coupons-postgres.integration.spec.ts`, suite `[LEGACY-OUT-OF-SCOPE]`, explicit skip mặc định. Chỉ opt-in bằng MAMIHUB_RUN_LEGACY_COUPON_TESTS với guard test DB. Không chạy/tuyên bố PASS ở baseline mới |
| 1 order test cũ apply coupon → cancel → redeem lần nữa | Giữ body, explicit `[LEGACY-OUT-OF-SCOPE]` skip: tạo/redeem coupon mới trái DR-A10. Không xóa assertion hoặc nới CHECK |
| 5 Admin UI tests cũ cho list/create/edit/disable/loading coupon | Giữ bodies, explicit `[LEGACY-OUT-OF-SCOPE]` Playwright skip; routes không mounted, không gọi chúng là UI passing |
| Legacy coupon service/controller mock HTTP unit tests | Vẫn chạy để bảo toàn source hiện có. Chỉ là standalone module contracts, **không chứng minh controller được đăng ký trong application**; actual runtime 404 có E2E riêng |
| Historical Order compatibility | Bắt buộc: typed read-only gross-subtotal discounted serializer fixture; DB CHECK-valid nonzero-discount fixture qua buyer/list/seller/admin, authorization, cancel/restock/quota once, preserve redemption/code/total; browser admin receipt lịch sử |
| MVP transactions | Bắt buộc: reject coupon body/query/direct service trước mutations; zero-discount totals; forged-total rejection; stock1/stock2 competition; multi-item rollback; cùng buyer double-click/retry cùng cart không tạo thêm Order |
| FREE_EXCHANGE/auth/privacy/no-Chat/migrations | Giữ mandatory tests, không bỏ theo coupon scope |

SQL history không cho phép insert fresh gross-subtotal discount với net total (BASE-001). Historical DB fixture mới dùng **stored net subtotal phù hợp CHECK đang giữ nguyên**; không chứng minh fresh coupon checkout hoạt động. Read-only typed fixture và mocked browser receipt kiểm snapshot gross-subtotal/net-total khác nhau, không INSERT bằng cách bỏ CHECK. Production legacy row formats/constraint installation chưa kiểm chứng và không truy cập Supabase; phải inventory trong bước được phép trước cutover.

Regression duplicate test chỉ kiểm double-click/retry **cùng cart đã consume, không re-add item**. Backend trả lỗi cho retry, không tạo thêm Order; chưa có durable idempotency key/reconciliation trả lại Order cũ. Model B idempotency vẫn còn trong roadmap, không bị close.

### 10.3 Commands và kết quả baseline mới

Dùng cùng guarded `sandbox.mjs` của mục 4/8; PostgreSQL 17.6 test được up lại, replay đủ 14 migrations, kiểm catalog 38 named indexes/65 constraints/22 RLS tables và unchanged CHECK. Không seed demo, gọi provider thật, sửa dependencies, production DB hoặc deploy. Logs cũ được copy riêng sang `.tmp/coupon-removal/baseline-before/` trước sửa; command attempts mới vẫn ghi trong `.tmp/baseline/results.json` và từng log.

| Kiểm tra | Kết quả thực tế |
| --- | --- |
| Migrate, verify, drift | PASS; đủ history, no schema diff, CHECK/RLS vẫn enforce |
| Backend/frontend lint/typecheck/build | PASS exit 0; backend lint **8 warnings có sẵn**, 0 errors; Vite bundle warning còn giữ |
| Unit/mock HTTP | Lần đầu 503 pass/1 fail/24 skip (configure-app test timeout 5s khi chạy đồng thời build/integration); rerun riêng **504 pass/0 fail/24 skip**, không đổi assertions/timeout |
| PostgreSQL integration | **19 pass/0 fail/5 skip**; skip là 5 legacy coupon tests nói trên, không “24 tests pass” |
| Backend E2E | **16 pass/0 fail/0 skip**, đã rerun sau FREE_EXCHANGE negative; actual transaction/coupon admin API negatives |
| Browser actual API/database | **10 pass/0 fail/0 skip**; checkout UI không coupon, POST payload không couponCode, snapshot authoritative zero discount |
| Browser release với REST mocks | **64 pass/0 fail/5 skip** (69 cases); legacy coupon UI skip, no-coupon admin navigation/requests và historical receipt pass |

24 skips trong unit runner là toàn bộ DB opt-in cases khi không bật DB variables; các active DB regressions được chạy ở integration action. Không cộng chúng lần nữa vào 5 legacy skips như các test độc lập. Warnings/flaky timeout được ghi nhận, không biến thành green lần thử trước.

Lần unit cuối sau thêm invariant multi-seller historical discount cũng **504 pass/24 skip**. Không đổi timeout/configure-app test để đạt pass. Lint từng có warnings do typed legacy payload adapter trong PR; đã sửa adapter để không spread class/useless object, final còn đúng 8 warnings có sẵn. Safety suite của 0A không rerun trong PR này; không dùng 7 passes lịch sử như kết quả mới. PostgreSQL integration/helper/API guards thực sự chạy bằng sandbox hiện có.

### 10.4 Readiness và ranh giới PR

Đây là implementation loại coupon, không Model B, không migration/data cleanup/dependency/VPS PR. Snapshot hashes trước lượt này được lưu riêng ở `.tmp/coupon-removal/original-hashes.json`; kiểm preservation schema/migrations/lockfiles/production configs và unrelated user changes trước kết thúc.

Không còn yêu cầu coupon funding/quota/multi-seller discount ở 1B/2C/3A. **1B vẫn bắt buộc trước 2C/3A** vì các chính sách khác PENDING. BASE-001 là defect retained/out-of-release, không tuyên bố fixed. Historical compatibility trên sandbox/fixtures không thay inventory actual Supabase schema/data; production overall chưa GO. Release chỉ được đánh giá theo active scope **và skip registry rõ ràng**, không dựa build hoặc số PASS riêng.

Final preservation: **695 original repository files** được đối chiếu hash; 28 existing files sửa đúng scope và 3 file mới (policy helper, policy unit test, HTTP regression test). Schema, toàn bộ migrations, lockfiles/dependencies, deployment/Caddy và sandbox infrastructure không thay đổi; unrelated user changes giữ nguyên. Source được xác minh lint/typecheck/build và tests như bảng 10.3. Scoped CRLF-aware `git diff --check` pass; lần check với `core.autocrlf=false` gây CRLF false positives trên working tree cũ, không sửa newline/source ngoài scope để che kết quả. Container/network test đã được `sandbox.mjs down` gỡ, không còn test service chạy. Kết quả commands mới lưu riêng tại `.tmp/coupon-removal/results.json`; không commit logs/credentials hoặc test data.

## 11. Finalize 1B và PR-1A — 10/10/2026

Scope mới: registry/target architecture per-product request, TTL 48h, buyer-confirmed shipping; **chưa triển khai Model B**. PR-1A chỉ bỏ Chat CTA/callback/hidden DOM và copy còn active, giữ source Chat cũ/schema/history. `/explore` redirect `/products`; GuestExplore advisor Chat không mounted, patch thử trên dormant component đã hoàn nguyên đúng hash đầu lượt. Tests bổ sung no-Chat trên populated Cart/Checkout và guest catalog qua legacy alias. Các kết quả mục 1–10 là lịch sử, không thay kết quả chạy mới dưới đây.

Commands từ repository root: `node mamihub_back-end/test/sandbox.mjs <action>`. Vẫn dùng guarded disposable PostgreSQL localhost, marker verification, minimal isolated environment, mocked email/uploads và paid AI disabled; không Supabase/deploy/new migrations. Logs per-attempt nằm ở `.tmp/baseline/`, không chứa credentials trong báo cáo.

| Action thực chạy | Kết quả lượt này | Evidence |
| --- | --- | --- |
| lint-frontend | PASS, exit 0 | lint-frontend-attempt3.log |
| type-frontend | PASS, exit 0 | type-frontend-attempt3.log |
| build-frontend | PASS, exit 0; warning chunk >500kB còn | build-frontend-attempt3.log |
| up / migrate | PASS; đủ 14 migrations lịch sử trên test DB mới | up-attempt4.log / migrate-attempt4.log |
| verify | PASS: 38 named indexes, 65 constraints, 22 RLS tables; negative/unique/FK checks và anon/authenticated deny | verify-attempt5.log; local role emulation, không chứng minh hosted Supabase |
| browser (actual API/PostgreSQL), lần đầu | **FAIL: 9 pass, 1 fail, 0 skip** | browser-attempt4.log; cart/checkout no-Chat và FREE_EXCHANGE pass |
| release (REST mocks), lần đầu | **FAIL: 63 pass, 1 fail, 5 skip** | release-attempt3.log; test mới tìm advisor link trên route redirect |
| release lần hai, clean guest context | **FAIL: 63 pass, 1 fail, 5 skip** | release-attempt4.log; sai expected `/explore`, received `/products` |
| release sau sửa assertion theo route thật | **PASS: 64 pass, 0 fail, 5 skip**, exit0 | release-attempt5.log; không sửa business source/timeouts để làm pass |
| down | PASS, exit0; container/network test đã gỡ | down-attempt4.log |
| BE lint/type/unit/integration/backend E2E/drift/safety | **NOT RUN lại** | Kết quả cũ ở mục 10 không được tính là rerun; browser command có Nest build thành công trước khi chạy tests |

**Phân loại lỗi:**

- Hai lần release thất bại là lỗi test PR-1A: giả định `/explore` mount GuestExplore là sai. AppRoutes luôn redirect `/products`; test cuối kiểm đúng destination/no-Chat cho cả guest và authenticated, không mount thêm page hoặc sửa redirect/timeouts. Giữ cả failed attempts trong evidence, không xóa hoặc skip test. Nhận định guest-only trước đó được sửa theo source thật.
- Browser actual API thất bại ở `tests/api-integration.spec.ts:127`: sau register/verify/login vẫn ở `/login?returnTo=%2Flistings%2Fnew`, expected `/listings/new`, timeout15s. Auth source và test body đăng ký không sửa ở lượt này. **Nguyên nhân/chứng minh regression chưa kiểm chứng**; không khẳng định môi trường hay flaky chỉ vì baseline trước pass. Không sửa/bypass authentication/rate limit trong PR-1A.
- `pg client.query` deprecation warning và Vite chunk warning được giữ; không là test PASS hoặc nguyên nhân đã chứng minh của lỗi login.
- 5 coupon Admin UI tests SKIP có chủ đích từ scope cũ, vẫn archived; không tính PASS. BASE-001 và historical discount compatibility không được đánh dấu fixed/rerun bởi PR-1A.

Gate: **1B PARTIALLY RESOLVED / NOT COMPLETE**. PR-2C/3A chưa mở khóa; contact/retention, COD operations, cancel/return/support và exact lifecycle/invariant proposals cần review. Production overall chưa GO. PR-2A/2B có thể triển khai riêng existing invariants sau khi giao scope; test login thất bại cần được triage trước release acceptance. Không deploy VPS.

Final preservation: đối chiếu **698 original files**, chỉ **14 file thay đổi**: 5 tài liệu, 7 frontend source, 2 browser tests; không file bị xóa. Backend/business, Prisma schema/toàn bộ migrations, dependencies/lockfiles, Compose/Caddy/VPS configs và test infrastructure giữ nguyên; user changes ngoài scope được bảo toàn. Dormant GuestExplore restored đúng hash gốc. Evidence mới lưu `.tmp/finalize-1b/results.json` và per-attempt logs; failed attempts vẫn retained. Scoped CRLF-aware `git diff --check` exit0. Bộ actual-API có failure chưa giải thích, nên không coi latest baseline overall PASS; không dùng 504 unit/19 integration/16 backend E2E cũ làm kết quả chạy mới.

## 12. Browser login triage — 10/10/2026

### 12.1 Root cause — ĐÃ XÁC MINH: test transition race

Phân loại: **bug trong test/harness do locator không phân biệt hai form khi SPA lazy transition**, có tính timing-dependent; không có bằng chứng lỗi backend login, JWT hoặc `returnTo`. Không gọi đây là lỗi môi trường thuần túy hoặc production auth bug.

Tái hiện: giữ nguyên auth source, chạy riêng test cũ bằng `sandbox.mjs browser --grep 'registration verifies'` → 1 PASS; chạy full browser với diagnostic không thay business/auth/timeout → **9 PASS, 1 FAIL** cùng điểm login. Standalone PASS không đủ loại trừ race.

Evidence thực:

- `browser-attempt6.log`: full suite tái hiện failure; register **POST201**, verify-email **POST200**. Trace **không có POST /api/auth/login**, không `/api/auth/refresh` hay `/api/users/me` trong auth journey failed. Console/page-error events của trace: **0**.
- Trace action `call@333`: `getByLabel('Email', { exact: true }).fill(...)`; locator log **resolved to input id verify-email**, action snapshot còn OTP, chưa `#login-email`. After snapshot của chính call này mới xuất hiện `#login-email`. Locator đã fill form cũ trong khoảng URL đổi trước khi destination component commit.
- Error-context cuối: Login textbox Email **trống**, password đã được fill, click Đăng nhập không tạo network request; native required-email validation chặn submit. Route vẫn `/login?returnTo=%2Flistings%2Fnew` vì chưa login, không phải redirect đã mất `returnTo`.
- Raw trace chỉ lưu local ignored `.tmp/auth-triage/before-fix-trace.zip` để không bị suite sau ghi đè. Không đưa token/password/request bodies vào báo cáo hoặc sanitized diagnostics.

Đối chiếu source: `src/pages/OtpVerification/sections/OtpVerificationSection.tsx:38,48` navigate login sau verify, OTP dùng `#verify-email` với label Email. `src/pages/Login/sections/LoginSection.tsx:33–37` dùng `#login-email` và cùng label; `src/routes/AppRoutes.tsx:64–76,106` lazy Login/Suspense, nên URL alone không chứng minh form mới sẵn sàng. Các path này thuộc mamihub_front-end. `src/context/MarketplaceProvider.tsx:96–114` chỉ setSession/query cache/navigate khi login thành công; `src/api/client.ts` giữ sessionStorage/refresh; `src/lib/authRedirect.ts` bảo toàn local returnTo. Backend AuthController/AuthService register/verify không tạo session, login mới createSession; SessionVerifier vẫn kiểm JWT và DB session. Failed journey chưa đến các bước đó; không bypass chúng.

### 12.2 Fix và phạm vi

- `mamihub_front-end/tests/api-integration.spec.ts:145`: thay generic Email locator tại OTP→Login bằng **`#login-email`**, assert đúng value rồi fill password. Playwright chờ destination input thật, không sleep/tăng timeout/disable validation.
- Cùng test: assert HTTP201 register/HTTP200 verify/login; private listing form phải hiện; reload phải gọi **GET /api/users/me200** và vẫn giữ `/listings/new`/private form. Kiểm chứng real JWT/session recovery và route guard, không inject session/token hoặc mock login API.
- Diagnostic attachment chỉ method/path/status/bearer-present, navigation pathname, console-error counts, session-present boolean; session presence không đồng nghĩa validity. `/users/me200` sau reload mới là bằng chứng backend session hợp lệ. Password-reset single-use assertion giữ nguyên.
- `mamihub_back-end/test/sandbox.mjs:16–18,105`: forwarding **chỉ** `browser --grep <pattern>`, reject mọi extra flags khác; downstream script đã hỗ trợ args. Giữ URL/env/marker/local-Docker/network/provider guards và fixed Playwright config, không cho `--config` override.
- Không sửa frontend production auth, backend auth, OrdersService, Prisma/schema/migrations, dependencies hoặc production configuration. No-Chat/Coupon decisions giữ nguyên. Không PR-2A/Model B/deploy.

### 12.3 Commands và kết quả mới

Tất cả từ repository root, prefix `node mamihub_back-end/test/sandbox.mjs`; dùng disposable PostgreSQL localhost cùng marker fail-closed, mock MailService/location/upload và paid AI disabled. Không hosted Supabase/email thật. Per-attempt logs/results cũ vẫn retained.

| Action | PASS / FAIL / SKIP | Evidence |
| --- | --- | --- |
| up / migrate | PASS; 14 migrations hiện có trên sandbox mới | up-attempt5.log / migrate-attempt5.log |
| browser --grep 'registration verifies', trước fix | 1 PASS, 0 FAIL; 9 tests filtered, không tính PASS | browser-attempt5.log |
| browser trước fix với diagnostic | **9 PASS, 1 FAIL, 0 SKIP** | browser-attempt6.log + retained trace |
| browser --grep 'registration verifies', sau fix | **1 PASS, 0 FAIL**, 9 filtered | browser-attempt7.log; login200, reload users/me200 và private form |
| browser full, sau fix | **10 PASS, 0 FAIL, 0 SKIP** | browser-attempt8.log; auth+cart/COD/free/admin/ownership flows |
| release | **64 PASS, 0 FAIL, 5 archived coupon SKIP**, exit0 | release-attempt6.log; 69 cases, skips không tính PASS |
| lint-frontend / type-frontend | **PASS**, exit0 cả hai | lint-frontend-attempt4.log / type-frontend-attempt4.log |
| build-frontend | **PASS**, exit0; Vite chunk warning còn | build-frontend-attempt4.log, standalone command thực chạy |
| safety | **7 PASS, 0 FAIL, 0 SKIP** | safety-attempt5.log; URL/network isolation |
| backend auth unit/E2E | NOT RUN / NOT REQUIRED | Backend auth không thay đổi; không claim pass mới |
| down | **PASS**, exit0; disposable container/network đã gỡ | down-attempt5.log |

Một check riêng qua Node `spawnSync` đã gọi runner với `browser --config unapproved-config.ts`: **PASS refusal**, nonzero child exit và đúng lỗi whitelist trước mọi database operation. Không thử connection thật để kiểm guard, không cho alternate config vượt fixed sandbox server.

### 12.4 Rủi ro còn lại

Các kiểm thử bắt buộc của task này sau fix đều PASS; 5 coupon UI archived SKIP không tính PASS, chưa có failure chưa xử lý trong các runs sau fix này. Giữ các failed attempts làm lịch sử; test pass không chứng minh toàn bộ authentication/security production đã được audit đầy đủ. Những generic Email locators ở journey khác cần chờ form đích nếu chuyển giữa các màn hình có label giống nhau; không refactor rộng khi chưa tái hiện lỗi. Vite chunk warning/pg query deprecation và BASE-001/historical discount checks không được coi fixed bởi task này. 1B và production gates vẫn giữ; task dừng, không triển khai PR-2A/Model B hoặc deploy.

Preservation: snapshot/hash **698 original files**; đúng **3 files** thay đổi (test, runner, report), không file bị xóa. Production FE/BE auth, OrdersService, Prisma schema/toàn bộ migrations, dependencies, deployment configs và decision registry giữ nguyên. Các file ignored `.tmp/auth-triage` chứa local evidence/helpers, không source artifact hoặc credentials trong báo cáo. Scoped CRLF-aware `git diff --check` pass sau sửa whitespace thuần định dạng trong try block mới; không sửa newline ngoài block test này. PostgreSQL disposable container/network đã down. Final command slice lưu `.tmp/auth-triage/results.json`; không dùng old result counts như new executions.

## 13. PR-2A Listing & legacy Order inventory — 11/10/2026

### 13.1 Source findings và invariant

**Đã xác minh từ source trước patch:** ListingsService.save chỉ chặn SOLD/RESERVED/accepted free, thiếu OrderItem guard khi SALE stock vẫn >0; absolute stock PATCH không có expected baseline và unconditional id-only UPDATE. Concurrent checkout/return/edit có thể làm dữ liệu thay đổi từ lúc form đọc; một SERIALIZABLE transaction riêng không phát hiện form cũ được submit sau transaction khác đã commit. Không claim đã chạy pre-patch business reproduction: guard regressions và race tests bên dưới chạy trên patch.

**Stock semantics giữ nguyên:** Listing.stock là available units. OrdersService.create decrement số lượng trong transaction; Cart không allocate; PROCESSING/PREPARING/SHIPPING/RETURN_REQUESTED giữ allocated quantity trong OrderItem; DELIVERED không restock; successful CANCEL/REJECT/RECEIVE_RETURN release đúng quantity. Không có stored initial physical total hoặc cumulative-sold counter mới. Seller điều chỉnh lượng **còn bán được**, không sửa allocated units hoặc tổng ban đầu. Hệ thống không chứng minh physical stock do seller khai báo.

Patch tại `mamihub_back-end/src/modules/listings/listings.service.ts:53–108`:

- Owner/deleted guards giữ; SALE↔FREE không đổi khi có item chưa DELIVERED/CANCELLED. SOLD action dùng cùng predicate. Aggregate-only PARTIALLY_COMPLETED trên item được guard fail closed; source flow bình thường chỉ dùng trạng thái này ở Order aggregate, migration backfill sao chép old Order.status. **Không kiểm chứng production có item mơ hồ**, không auto recover/release.
- Type changes cũng chặn PENDING/ACCEPTED ExchangeRequest; không sửa ExchangeService.accept/type/recovery, không làm PR-2B. Accepted free edit restriction cũ giữ.
- PATCH stock require `expectedStock` (DTO optional field vì metadata-only PATCH không cần); request integer/bounds như nguồn cũ1–999, expected available≥0. Missing/stale baseline409; conditional UPDATE có id/owner/deleted/status/stock và relation guards; transaction SERIALIZABLE, count≠1 rollback.
- P2034/P2025 được đổi thành sanitized409/reload, không retry absolute inventory edit tự động; expectedStock không ghi vào Prisma data. DTO/HTTP invalid quantity400; foreign owner404; no JWT401. Existing global exception filter vẫn sanitise DB errors.
- Price/name/metadata/available quantity hợp lệ vẫn sửa và PENDING/DRAFT moderation như cũ; Order price/quantity/seller/image/shipping/discount/address snapshots không bị update. No reserved-unit redistribution.
- Hide/soft-delete SALE vẫn cho phép; không tự hủy hoặc restock. OrdersService unchanged tiếp tục fulfillment/cancel/receive-return từ OrderItems/snapshots. Category hide/suspension không tự thay order/stock; suspended actor vẫn bị JWT guard deny, **service-level compatibility test không phải bypass HTTP**. Operating support policy cho locked participants còn PENDING.

### 13.2 Files và API compatibility

Changed code/tests: ListingsService, listings.dto.ts, listings.service.spec.ts; new `src/modules/listings/listings-inventory-postgres.integration.spec.ts`; runner integration collection; `test/app.e2e-spec.ts`; FE marketplace.api.ts/ListingEditor/pricing.spec.ts. Report và fix plan cập nhật evidence. OrdersService/order-lifecycle/serializers/schema/migrations/dependencies/deploy configs không sửa.

FE giữ `[expectedStock]` bằng useState lúc form mở, không lấy live-refetched existing.stock tại submit; PATCH gửi snapshot cùng stock. Example available2→request stock4/expectedStock2: backend chấp nhận nếu current2; checkout/return đã đổi current thì409/reload. No endpoint/response changes. New POST payload không expectedStock. Metadata-only PATCH cũ vẫn được; cached old stock writers thiếu baseline bị409, cần FE/BE coordinated rollout/refresh; không tắt guard để giữ stale clients.

### 13.3 Tests thực chạy trên PostgreSQL

New suite dùng **migrateFixtureSchema đọc và replay đủ14 SQL migrations** vào owned `order_test_<uuid>` schema, không datamodel diff. Before/after verify database marker, cleanup chỉ schema đã tạo; public sandbox chạy migration deploy + verifier riêng. Không Supabase/seed/user-data reset/paid AI/email thật.

**20 tests PR-2A đã execute (không SKIP trong integration)**:

- Stock>0 + từng status PROCESSING/PREPARING/SHIPPING/RETURN_REQUESTED chặn SALE→FREE; ambiguous item guard; valid quantity/down/up, invalid/missing/stale baseline; correct owner/SOLD denial.
- FREE→SALE chặn PENDING/ACCEPTED request; completed SALE allocations cho phép conversion, history giữ.
- Seven overlap scenarios dùng separate PG transaction SELECT FOR UPDATE + pg_stat_activity chứng minh **≥2 lock waiters** của pool application_name riêng trước release: checkout/stock edit; checkout/type edit; edit/edit; cancel/edit; receive-return/edit; hide/cancel; delete/cancel. Assertions check winner/count/cart/quantity và không release lần2.
- Hide/delete với SHIP chạy Promise.allSettled và sau đó buyer DELIVERED; đây là concurrent scheduling test **không claim lock-wait proof** như seven scenarios trên. Sequential hidden/deleted fulfillment, category hide/seller suspension no automatic stock changes; immutable discounted snapshots qua edit/fulfillment.
- Existing integration suite vẫn chạy last-unit/2 buyers, stock2/multiple orders, multi-item rollback, multi-seller fulfillment, historical discounted data, cancel/reject race/return-once. Archived coupon tests giữ nguyên.

### 13.4 Commands và kết quả

Prefix tại root: `node mamihub_back-end/test/sandbox.mjs`. Guarded localhost PostgreSQL17.6, tmpfs test database; service mocks/network isolation như 0A. Per-attempt logs `.tmp/baseline`, cuối task copy command slice `.tmp/pr2a/results.json`.

| Action | Kết quả thực | Evidence |
| --- | --- | --- |
| up / migrate / verify | PASS;14 migrations,38 indexes,65 constraints,22 RLS tables + behavior/anon/authenticated deny | up/migrate/verify-attempt6.log; local emulation, không hosted Supabase verification |
| integration final | **39 PASS,0 FAIL,5 legacy coupon SKIP** | integration-attempt7.log;20 PR-2A cases actually collected, real race loser errors409/sanitised; prior final guard run attempt5 và strengthened first attempt6 cùng39/5 |
| unit final | **509 PASS,0 FAIL,44 DB opt-in SKIP** | unit-attempt8.log; DB cases executed separately in integration, không cộng duplicate PASS |
| unit first | **503 PASS,1 FAIL,40 SKIP** | unit-attempt6.log; configure-app.spec.ts:26 timeout5000; source test không đổi, initial16 DB additions; không che failure hoặc tăng timeout |
| e2e final | **17 PASS,0 FAIL,0 SKIP** | e2e-attempt8.log; real JWT/DB HTTP new inventory contract |
| BE type / lint / build | **PASS**, exit0;8 lint warnings có sẵn | type-backend-attempt10.log / lint-backend-attempt11.log / build-backend-attempt5.log |
| FE lint / type | PASS | lint/type-frontend-attempt5.log |
| browser first | **Harness FAIL,0 tests executed** | browser-attempt9.log: webServer startup60000ms timeout; root cause chưa xác minh; không tăng timeout, rerun riêng |
| browser second | **9 PASS,1 FAIL,0 SKIP** | browser-attempt10.log; GET /__test__/token/buyer read ECONNRESET trước checkout; không sửa auth để pass |
| browser final | **10 PASS,0 FAIL,0 SKIP** | browser-attempt11.log; actual API/DB, seller edit includes expectedStock, gallery preserved |
| FE build | **PASS**, exit0; chunk warning còn | build-frontend-attempt5.log |
| release | **64 PASS,0 FAIL,5 archived coupon UI SKIP**, exit0 | release-attempt7.log; includes expectedStock2 on owner stock5 submission, no new skips |
| down | **PASS**, container/network removed | down-attempt8.log; earlier down6/7 also PASS |

Initial integration35/5 và intermediate38/5 là runs trên patch trước hoàn thiện suites; final39/5 ở trên. Unit timeout là runtime failure ở existing test; đã rerun pass, liên hệ load/environment là **suy luận chưa chứng minh**, không gọi regression business hoặc source fixed. Browser startup timeout rồi transport ECONNRESET là runtime/harness failures ghi nhận; nguyên nhân sâu chưa xác minh, **không** khẳng định do PR-2A/keep-alive/CPU. Không thêm retry, tăng timeout hoặc sửa auth source/test. Final browser pass khi rerun riêng; retained transport trace `.tmp/pr2a/browser-transport-trace.zip` chỉ local ignored. Failures/logs giữ nguyên; toàn bộ required final runs đã PASS, archived/DB-opt-in skips không tính PASS và không xóa historical failures. Integration last replay up/migrate-attempt8 cũng đủ14 migrations, chỉ test-owned database.

### 13.5 Migration / policy / readiness

**Không cần migration:** expectedStock là request precondition trên existing Int stock; guards dùng existing OrderItem/ExchangeRequest/status/FK và SQL SERIALIZABLE. Không thay meanings/history/enum, không relax CHECK; mọi SQL migrations/schema giữ byte-identical. OrderItem.productId/status index chưa riêng: có thể đo và đề xuất forward index ở performance PR nếu cần, không tạo migration thiếu evidence ở đây.

PENDING vẫn gồm locked-participant support, accepted-free recovery/no-show, rare ambiguous legacy item review nếu có, Model B privacy/cancel/return/support decisions. Không autoadmin arbitrary PATCH status/restock, không generic migration conversion. Không inventory/load benchmark hoặc actual Supabase data review trong task; no guarantee về physical counts do seller nhập hoặc external handover.

**PR-2A COMPLETE theo scope hiện tại (working tree)**: code + regression coverage + required final checks có evidence; không chỉ mô tả trong docs. Không GitHub PR/merge/deploy/Production GO, không PR-2B/Model B. Preserved **698 original files**;10 existing files sửa đúng scope +1 new PostgreSQL suite, không file xóa. OrdersService, exchange service, Prisma schema/toàn bộ historical migrations, dependencies/lockfiles, production configs/Caddy và product decision registry giữ nguyên hash; không mở quota/Chat/coupon. Scoped CRLF-aware diff check PASS. Docker test container/network đã down. Final command slice và scope audit lưu `.tmp/pr2a/results.json` / changed-files.json; traces/logs local ignored, không credentials trong báo cáo.

## 14. PR-2B — FREE_EXCHANGE type & consistency safety (11/10/2026)

**Scope:** riêng PR-2B, code-only patch trên sandbox. Không Model B/PR-2C/3A/PR-3B recovery, không deploy, Supabase production, paid AI hoặc email thật. Đọc AGENTS root/backend/frontend, decisions/roadmap/baseline13, Prisma schema và đủ14 migrations, exchange/listing/order/serializer/admin moderation và consumers/tests thực tế. Quyết định no Chat/no Coupon giữ nguyên.

### 14.1 Root causes và bằng chứng

| ID / severity | Phân loại, bằng chứng | Sửa / giới hạn |
| --- | --- | --- |
| PR2B-001 / P1 | **Đã xác minh source:** accept/complete trước patch kiểm ACTIVE/deleted/category/suspension nhưng thiếu listingType; COMPLETE cập nhật Listing chỉ bằng ID. Guard PR-2A ngăn authorized type edits khi open request, nhưng không chứng minh dữ liệu legacy luôn nhất quán. Controlled PostgreSQL fixture có request trên SALE dùng để xác minh fail-closed; **chưa kiểm chứng có dữ liệu production như vậy**. | ExchangeService:45–67 revalidates FREE_EXCHANGE và actor/self/eligibility trong transaction. COMPLETE dùng conditional Listing update, không thể đưa SALE về SOLD/stock0. SERIALIZABLE đã tồn tại trước patch; không claim stale stock overwrite đã tái hiện trong code cũ. |
| PR2B-002 / P1 | **Đã xác minh runtime:** HTTP E2E attempt9, test/app.e2e-spec.ts:225, sau admin HIDDEN request ACCEPTED thực tế thành REJECTED,17 PASS/1 FAIL. Source AdminService.moderate cũ có updateMany PENDING/ACCEPTED→REJECTED. Trái chỉ dẫn PR-2B không tự reject vì hide. | Bỏ riêng side effect; admin visibility change + audit vẫn giữ. Regression unit/PG/HTTP kiểm pending/accepted không đổi, stock không đổi. Recovery policy vẫn PENDING, không tạo lifecycle mới. |
| PR2B-003 / P2 hardening | **Đã xác minh source:** direct ExchangeService có thể propagate Prisma unique/serialization errors; global ApiExceptionFilter đã sanitise HTTP trước PR này. **Không có evidence API từng leak raw error/PII.** | mutate() :18–24 chuyển P2002/P2034/P2025 thành safe409, không tự retry transaction. Admin moderation maps P2034/P2025 safe409. Unit/error/race/HTTP assertions, không suppress unexpected errors hoặc đổi validation. |

Không thêm những IDs này vào counts audit lịch sử. Ownership/authorization và RLS giữ nguyên; backend USER có thể vừa requester vừa owner ở các giao dịch khác nhau.

### 14.2 Files sửa và invariants

- BE src/modules/exchange/exchange.service.ts: private Serializable mutation/error mapper; creation kiểm requester không suspended; conditional no-op ACTIVE update khóa Listing cùng edits/moderation. Pending/accept **không trừ stock**. Accept/complete kiểm type/free/self/ACTIVE/deleted/category/participants trong transaction, Listing CAS theo stock hiện đọc và request CAS theo status.
- BE src/modules/admin/admin.service.ts: hide không tự đóng ExchangeRequest; moderate conflict sanitised. Audit không bỏ.
- BE src/modules/exchange/exchange.service.spec.ts và admin/admin.service.spec.ts: 7 ExchangeService unit regressions thêm, giữ2 transition tests; thay assertion admin auto-close bằng assertion **không mutate request** theo chỉ dẫn user, không bỏ/skip test.
- New BE src/modules/exchange/exchange-postgres.integration.spec.ts: **31 tests**, registered trong BE test/sandbox.mjs integration file list.
- BE test/app.e2e-spec.ts: thêm HTTP auth/type/privacy/retry/admin-hide test dùng JWT và DB thực.
- docs/BASELINE_TEST_REPORT.md, docs/PRODUCTION_FIX_PLAN.md: evidence/status/gates. Không sửa frontend, ListingsService/expectedStock, OrdersService/order lifecycle, DTO/response shape, Prisma/schema/14 SQL migrations hoặc dependencies/production configs.

Create dùng backend identity, public ACTIVE FREE eligibility; self request/suspended requester bị từ chối; không stock allocation/SALE records. Existing partial unique một open request/requester+product và một ACCEPTED/product vẫn được enforce.

PENDING→ACCEPTED/REJECTED bởi owner; PENDING→CANCELLED bởi requester; ACCEPTED→COMPLETED chỉ owner; terminal changes và accepted cancellation vẫn409. Accept giữ Listing ACTIVE, không RESERVED; các pending khác REJECTED theo **existing seller-selection flow**, không vì moderation. COMPLETE atomic request + FREE Listing SOLD/stock0 theo existing semantics (free không có quantity allocation như SALE). Không thêm partial free quantity feature.

No-op listing lock updates updatedAt như Prisma @updatedAt; không sửa available stock tại create/accept. Serialisation loser rollback mọi writes; không tự replay trên stale state. Duplicate POST/repeated ACCEPT/COMPLETE trả409; participant GET /api/exchanges cho phép đọc trạng thái đã commit sau response bị mất. Tests mô phỏng retry bằng gọi lại mutation sau commit, **không fault-inject mất packet thực**, không claim HTTP200 idempotent replay hay tự frontend reconcile đã implement.

Existing list allowlist chỉ requester.id/name và product.name/sellerId; unauthorized user không thấy request, action403, JWT missing401. Không contact/address/email/hash/session trong returned list; không Exchange→Order/Cart/PurchaseRequest.

### 14.3 PostgreSQL và concurrency thực kiểm chứng

New suite replay **toàn bộ14 historical SQL** qua migrateFixtureSchema vào owned order_test_<uuid> (reuse allowlisted fixture prefix, không schema-from-datamodel). Verify marker trước/sau; cleanup chỉ schema suite tạo. Public sandbox migrate/verify cũng chạy full history. RLS local roles/partial uniques/checks giữ nguyên.

**8 scenarios có lock-wait evidence**: external PG transaction giữ SELECT FOR UPDATE trên Listing hoặc ExchangeRequest; pg_stat_activity/application_name riêng chứng minh ≥2 lock waiters trước release:
1. Duplicate create cùng requester/listing: đúng1 open request, loser409, stock unchanged.
2. Hai owner accepts cho2 requesters: đúng1 ACCEPTED, request kia REJECTED, stock unchanged.
3. Accept vs pending cancel: đúng1 transition thắng; rollback listing no-op/request writes của loser.
4. Complete vs complete: đúng1 commit, final COMPLETED/SOLD/stock0, retry không mutate lần2.
5. New request creation vs Listing FREE→SALE edit sau request cũ CANCELLED: chỉ creation hoặc conversion thắng; không open request trên SALE.
6. Accept vs pending Listing metadata edit: chỉ accept ACTIVE hoặc edit→PENDING thắng; không stale stock/status overwrite.
7. Accept vs admin hide: một transaction thắng; không tự REJECTED.
8. Complete vs admin hide: một transaction thắng; nếu hide thắng, request giữ ACCEPTED/stock3/HIDDEN; nếu complete thắng, COMPLETED/SOLD/stock0.

**Concurrent scheduling, không claim ≥2 lock waiters:** accept/complete vs authorized type edit (edit bị existing PR-2A open/accepted/SOLD guard chặn trước row update); complete vs requester cancel (accepted cancellation vốn invalid). Database assertions kiểm final type/status/stock và request, không chỉ throw.

Positive/negative sequential cases: self/actor ownership, pending reject/cancel không stock/status writes, active availability, malformed historical SALE/self-request fixture, category hide, seller/requester suspension, HIDDEN/RESERVED/soft delete, repeat action conflicts và private projection. Một requester suspended không cấm requester khác lành mạnh gửi pending request; suspended caller bị403. All-suite asserts không tạo Order/OrderItem/CartItem.

PR-2A20 PostgreSQL regression cases và existing Orders integration vẫn chạy: expectedStock/allocated inventory, checkout/edit, cancel/return release once, multi-seller/historical snapshots. Không thay OrdersService để pass.

### 14.4 Commands và kết quả thực

Tại root, prefix: `node mamihub_back-end/test/sandbox.mjs`; mọi action trong bảng dùng runner này. Logs sanitized ở .tmp/baseline; command slice/scope audit sẽ lưu .tmp/pr2b. Không tăng timeout, không bypass guards, không new skips.

| Action | PASS / FAIL / SKIP | Evidence |
| --- | --- | --- |
| up / migrate / verify | PASS;14 migrations,38 indexes,65 constraints,22 RLS tables, anon/authenticated access denied | up/migrate-attempt9.log, verify-attempt7.log |
| integration đầu | **59 PASS,1 FAIL,5 archived SKIP** | integration-attempt8.log: assertion sai ở new test, tưởng requester suspension làm listing unavailable với requester khác; sửa assertion đúng và thêm suspended-caller test, không đổi nghiệp vụ theo expectation sai |
| integration final | **70 PASS,0 FAIL,5 archived coupon SKIP** | integration-attempt11.log;31 new PR-2B +20 PR-2A actually executed. Intermediate attempt9=61/5, attempt10=66/5 trước bổ sung moderation regressions |
| unit final | **516 PASS,0 FAIL,75 DB opt-in/archived SKIP** | unit-attempt10.log;70 active DB cases execute riêng trong integration,5 archived coupon cases vẫn SKIP. Intermediate attempt9=516/71 trước4 moderation DB additions; không cộng duplicate PASS |
| HTTP E2E đầu | **17 PASS,1 FAIL,0 SKIP** | e2e-attempt9.log; verified admin-hide auto-rejection bug, không gọi environment/flaky |
| HTTP E2E final | **18 PASS,0 FAIL,0 SKIP** | e2e-attempt10.log; real JWT/DB, known errors sanitized, accepted unavailable preserved |
| BE lint/type/build | PASS exit0;8 existing lint warnings | lint-backend-attempt12.log, type-backend-attempt12.log, build-backend-attempt6.log |
| FE lint/type/build | PASS exit0; existing chunk-size warning | lint/type/build-frontend-attempt6.log |
| Browser actual API/PG | **10 PASS,0 FAIL,0 SKIP** | browser-attempt12.log; no auth test/harness/frontend changes |
| Browser release mock | **64 PASS,0 FAIL,5 archived coupon UI SKIP** | release-attempt8.log; no new skips/test removals, coupon removal/no Chat/historical discounted display giữ |
| down | **PASS**, test-only container/network removed | down-attempt9.log |

Phân loại: integration đầu là **new test expectation bug** đã sửa; HTTP failure là **pre-existing business consistency bug đã xác minh** và sửa. Không final regression/environment failure nào ở các checks đã kết thúc. Không xóa attempts thất bại hoặc biến archived coupon BASE-001 thành xanh. pg query deprecation/Vite plugin/chunk/lint warnings còn; không thay dependencies để che warnings.

### 14.5 Remaining policy / migration / status

**Không cần migration.** Các fields/status/FKs/partial uniques/RLS hiện có đủ; code dùng conditional updates và PostgreSQL SERIALIZABLE. Không sửa SQL history, không dữ liệu migration/backfill/reset/seed, không convert legacy Orders. Sandbox PostgreSQL17.6 local, không hosted Supabase verification hoặc VPS load/benchmark.

**PR-3B/P07 vẫn PENDING:** accepted no-show/cancellation/reopen/reassign, recovery khi hidden/category hidden/soft-deleted hoặc locked owner/requester, support authorization/audit/hand-over rules. Existing availability guards vẫn chặn ACCEPT/COMPLETE trên unavailable Listing/participants; **không biến việc giữ request thành cơ chế fulfill/recovery đã hoàn thiện**. Owner hide/delete accepted free vẫn bị existing ListingsService guard chặn; admin hide được phép nhưng giữ request/stock. Không tự restore ACTIVE, restock hoặc chọn recipient khác. SALE TTL48h không áp free.

**PR-2B COMPLETE trong working tree,11/10/2026**: code và required final checks có evidence; không GitHub PR/merge/deploy hoặc Production GO. Full1B vẫn incomplete, PR-2C/3A blocked; không làm PR-3B. Rollback code-only reviewed patch, preserve exchange history/Order stock/audit; không public lại unsafe old mutation trong khi chờ corrective release.

Scope audit so với snapshot trước task: **699 original files**,8 existing files sửa đúng scope +1 new PostgreSQL suite, không file xóa. Frontend, PR-2A ListingsService/expectedStock/OrdersService/lifecycle, Prisma schema/toàn bộ14 migrations, product decisions, lockfiles/dependencies và production configs giữ nguyên hash. Command slice/scope audit ở .tmp/pr2b/results.json / changed-files.json; logs .tmp/baseline giữ cả attempts lỗi. Scoped CRLF-aware diff check PASS. Artifacts local ignored, không credentials trong reports. Docker test-only container/network đã down.

## 15. PR-2C.1 — Purchase Request core schema only (11/10/2026)

### 15.1 Authorization, scope và source

Chủ dự án trực tiếp **“Authorized PR-2C.1 Core Schema Only”**, mục2–7, cho ngoại lệ working tree/guarded PostgreSQL sandbox; registry **DR-T06 APPROVED**. Giữ11 approvals và DR-A11. **Gate1B NOT COMPLETE; PR-2C.2/3A BLOCKED; Production NO-GO.** Mục1–14 là lịch sử, không thay counts/failures/skips trước. Chỉ core schema, forward SQL, generated client, nullable contract compatibility và tests; không new business/API/frontend/contact/consent/case/retention runtime.

Files sửa:
- BE prisma/schema.prisma; new prisma/migrations/202610110001_purchase_request_core/migration.sql.
- BE test/purchase-request-postgres.integration.spec.ts **33 tests**; test/sandbox.mjs register suite + narrow guarded generate action; test/migration-fixture.ts optional beforeMigration hook giữ target allowlist; test/verify-migrations.mjs checksum verification + new partial index predicate.
- BE src/common/openapi.ts nullable Order.addressId; src/common/serializers.spec.ts generated Order fixture có purchaseRequestId:null + new nullable-address projection test. Existing serializer implementation không cần đổi: nó đã trả nullable scalar và required snapshot, không dereference live Address. FE src/types/order.ts addressId:string|null; legacy checkout DTO/createOrder address vẫn required, không pickup UI.
- Reporting/decision/spec/overview/runbook docs được đồng bộ scope override, core existence và activation blockers. Generated BE src/generated/prisma bằng installed Prisma7.10.0, theo ignored convention; không hand-edit hoặc dependency/lockfile changes.

### 15.2 Migration và constraints thực tạo

**202610110001_purchase_request_core**, transaction BEGIN/COMMIT, forward expansion; không sửa14 SQL cũ, backfill, stock update, Coupon/Chat removal hoặc global Order/OrderItem PROCESSING defaults. Add:
- PurchaseRequestStatus: PENDING/ACCEPTED/REJECTED/CANCELLED/EXPIRED; PurchaseDeliveryMethod: SELLER_DELIVERY/MANUAL_CARRIER. One buyer/Listing, direct listingId/quantity; không RequestItem hoặc seller-group parent.
- Identity/version/key/fingerprint/quote/confirmation/time/coarse area/Address reference và structured collection metadata. Không raw contact phone/private street snapshot/consent text/support case payload trong new core table.
- **7 named indexes:** buyer+requestKey unique; buyer+Listing partial unique WHERE PENDING; buyer/createdAt/id; seller/status/createdAt/id; listing/status; status/expiresAt/id; nullable unique Order.purchaseRequestId. Multiple buyers trên Listing và nhiều Listings cùng seller được phép. Stored overdue PENDING vẫn chiếm slot đến khi future service CAS EXPIRED, không time-dependent index predicate.
- **12 CHECKs:**10 request quantity1–99, buyer≠seller, exactTTL/status/resolved times, revisions/confirmation pair, positive price/nonnegative fee/Int32-safe aggregate, key/hash/product name, initial/full quote, collection allowlist/typed declarations, delivery/address mode, latest-confirmed ACCEPTED;2 Order checks legacy-null-link⇒nonnullAddress và linked⇒discount0/no coupon. NULL không bypass accepted/collection checks: predicates dùng IS TRUE nơi cần. Carrier COD chỉ declaration true, không proof đã thu tiền.
- **5 new RESTRICT/CASCADE FKs:** request buyer/seller→User, listing→Listing, nullable deliveryAddress→Address, Order→PurchaseRequest; new table PK. Existing Order.address FK giữ RESTRICT. Buyer sở hữu Address/seller sở hữu Listing không được chứng minh bằng FK đơn: future service phải kiểm authorization/ownership.
- New table RLS enabled, **no public policies/grants added**. Catalog: **15 migrations,45 named indexes,83 named constraints,23 RLS tables**. Verifier so applied names và SHA256 checksums với full local SQL history. Local anon/authenticated roles test denied reads/inserts và invisible update/delete ngay cả khi temporary grants rồi rollback; không hosted Supabase verification.

Core timestamps dùng DB-generated UTC current timestamp và cùng clock+48h, TIMESTAMP(3). Difference so proposal: expiresAt thêm DB default, createdAt dùng dbgenerated UTC để Prisma không independently supply application clock. Future writer không nhận thời gian từ buyer; explicit overrides phải dùng paired authoritative server time. No expiry processor, same-key response replay, confirmation service hoặc TTL restart recovery runtime đã implement.

### 15.3 PostgreSQL tests và compatibility thực kiểm chứng

33 tests mới được runner **thực collect/execute**, full SQL lịch sử vào owned order_test_<uuid>, verify marker trước migrate/cleanup. Positive/negative row assertions sau rejected transaction, không chỉ throw:
- Generated-client create persists48h/defaults và không Order/Cart/stock allocation; duplicate pending/key rejected; many buyers/Listing và buyer/many Listings same seller; terminal new key permitted, original key vẫn unique; elapsed PENDING slot chỉ release khi explicit EXPIRED test transition.
- Quantity/self/price/fee/overflow/key/hash/name/revision/TTL/terminal/confirmation/quote CHECKs, stale confirmed revision không ACCEPTED; carrier/address/collector declarations, JSON null/scalar/array/arbitrary contact field denied; seller unconfirmed full-address proposal có thể chờ buyer address.
- All5 new FK references/catalog checks, referenced address/user/listing/request deletion denied; nullable direct-meeting Order projection, duplicate link denied; linked discounts forbidden; global PROCESSING defaults và legacy snapshots/discounts/multi-seller items giữ.
- **3 concurrent SQL uniqueness scenarios:** two different keys/same pending pair; same key/different Listings; two Order inserts/same accepted request link. Independent pg clients, exactly1 commit/23505 loser/no partial row; stock unchanged. Đây là concurrent scheduling, **không claim forced ≥2 lock waiters** hoặc service accept/replay semantics.
- Populated upgrade: hook seed synthetic legacy Orders/Address/2 seller items/Coupon/Redemption sau14 SQL và trước15; compare full rows trước/sau (Order chỉ thêm null request link), stock/history/snapshots/status giữ nguyên; new request table empty/no backfill.

Existing PR-2A20 + PR-2B31 +19 other active PG tests vẫn PASS: checkout/edit/type/hide/fulfillment, cancel/return restock once, free transitions/concurrency/unavailable, historical net-subtotal discounts and multi-seller read/actions. **103 active PG PASS**,5 archived coupon SKIP giữ nguyên. BASE-001 không được sửa CHECK hoặc tuyên bố legacy fresh coupon checkout PASS.

SQL schema-only **không chứng minh** exactly-one OrderItem, ACCEPTED↔Order existence, final ownership/eligibility/consent/authorization, immutable snapshots/transitions, atomic stock allocation, HTTP idempotency/reconciliation, latest material terms fingerprint, cart revision/ABA, expiry worker/restart, private contact access/window/case. Test linked Order with0 items deliberately thể hiện giới hạn SQL, không acceptance implementation. Những invariants này vẫn các PR sau/full gate, chưa activated.

### 15.4 Commands và results thực

Tất cả commands từ root, prefix **node mamihub_back-end/test/sandbox.mjs**. Runner-only isolated env/localhost DB/marker; mocks mail/uploads/AI và network guards. Không seed/demo/reset, prod Supabase/provider/deploy. Logs giữ từng attempt ở .tmp/baseline; command slice/scope evidence .tmp/pr2c1.

| Action | Final PASS/FAIL/SKIP | Evidence (.tmp/baseline) |
| --- | --- | --- |
| up / migrate fresh / migrate repeat | PASS;15 SQL fresh replay, repeat no pending migrations | up-attempt11, migrate-attempt12/13.log |
| validate / generate | PASS; Prisma7.10.0 generated installed client | validate-attempt3.log, generate-attempt6.log |
| verify repeated / checksums | PASS;15/45/83/23, all RLS hidden, no public policies, fixtures rollback | verify-attempt9/10/11.log |
| drift final | PASS exit0: No difference detected | drift-attempt6/7/8.log |
| integration final | **103 PASS,0 FAIL,5 archived SKIP**;33 new tests +70 old active | integration-attempt16.log |
| unit final standalone | **517 PASS,0 FAIL,108 SKIP** =103 DB-opt-in cases executed separately +5 archived | unit-attempt14.log |
| HTTP E2E | **18 PASS,0 FAIL,0 SKIP** | e2e-attempt12.log |
| Browser actual API/PostgreSQL | **10 PASS,0 FAIL,0 SKIP** | browser-attempt13.log |
| Browser release mock | **64 PASS,0 FAIL,5 archived SKIP** | release-attempt9.log |
| BE lint/type/build final | PASS exit0;8 pre-existing warnings/0 errors | lint-backend-attempt15.log; type-backend-attempt16.log; build-backend-attempt9.log |
| FE lint/type/build | PASS exit0;existing chunk-size warning | lint/type/build-frontend-attempt7.log |
| safety / network guards | **7 PASS,0 FAIL,0 SKIP**, hosted/lookalike target refusal and no real outbound SMTP/provider call | safety-attempt6.log |
| down final | PASS;test-only container/network removed | down-attempt11.log |

Failed/intermediate attempts giữ nguyên:
- generate-attempt1/2: **FAIL EPERM unlink** on old generated files Windows; local ignored generated folder moved to .tmp/pr2c1/generated-before, installed generator rerun PASS. Không delete dependency/user source, downgrade hoặc hand-edit client.
- drift-attempt3: **FAIL exit2**, nullable relation Prisma inferred SET NULL trái legacy RESTRICT + interval normalization mismatch; schema explicit Restrict/canonical interval corrected. drift-attempt5: **FAIL exit2**, CURRENT_TIMESTAMP introspected Now vs DbGenerated mismatch; canonical DB UTC expression resolved. Final new draft migration15 finalized/replayed on fresh disposable sandbox; **14 history files never changed**, không production-applied migration edited.
- integration-attempt12: **73 PASS,28 FAIL,5 SKIP**. New schema/fixture failures: Prisma/application createdAt vs DB expiry caused exact48h CHECK failure; one test guessed P2004 while installed adapter returns P2039 for CHECK violation. Correct DB-clock default and actual adapter assertion; no loosened CHECK, skipped assertions hoặc business source changes. Intermediate attempt13=101/5, attempt14=102/5 while adding cases; final33 schema tests all executed.
- unit-attempt11 **515 PASS,1 FAIL,106 SKIP**; unit-attempt13 **512 PASS,5 FAIL,108 SKIP**: configure-app/auth unit **5000ms timeouts** while heavy checks/browser running. Same production source unchanged, standalone unit-attempt12=517/107, final-attempt14=517/108 PASS. Resource contention là **suy luận có căn cứ**, chưa profiling chứng minh nguyên nhân CPU/RAM cụ thể; không label regression đã chứng minh. Không tăng timeout, tắt guards/validation, sửa auth, xóa assertions hoặc hide failed logs. Chạy checks nặng tuần tự là điều kiện baseline reproducible; contention/flakiness vẫn hạn chế cần theo dõi.
- Lint intermediate attempt14 có1 warning mới test finally throw; chuyển cleanup vào guarded owned-schema helper, final chỉ8 warnings cũ. Không suppress rule.

### 15.5 Readiness, rollback và remaining

**PR-2C.1 COMPLETE đúng scope working tree/sandbox.** Không new request endpoint/module/writer/Model B checkout/contact exposed; historical data preserved, nullable contracts compile, relevant final regressions PASS. New core metadata protected personal-linked, không anonymous. No stock allocation/financial rewrite; no Chat/Coupon activation, no defaults change.

**Gate1B NOT COMPLETE, PR-2C.2/3A BLOCKED, Production NO-GO**: CONSENT-01 exact text/live version/third-party capture, PRIVACY-01 legal/operational storage/legacy/backup/retention, SUPPORT-01 actual channel/operator/capacity và dependent CONTRACT-01 activation unresolved. C1 scope exception không authorize C2/3A/3C/3D. Nullable Address readers cần full pickup/PII activation contract ở later PR; existing serializer regression không claim future UI hợp lệ hoặc 7-day access đã implement.

Rollback trước B writes: giữ additive schema, revert compatible code/image; không drop new table/unique/history hoặc rewrite stock. Old-image/backup restore/VPS staging/load rehearsal **NOT RUN**, thuộc PR-6. Sau B writes image assume nonnull Address/multi-seller/default states có thể unsafe; freeze writes/compatible forward fix, không bật lại old creator mù. Local RLS roles emulation không hosted grants/proxy proof. Existing lint/Vite/pg deprecation và resource-concurrent unit flakiness còn, không thay dependency để che.

Final scope audit: snapshot **702 original nonignored repository files**, **14 existing files changed +2 new files**,0 deleted; all14 historical migration SHA256 hashes unchanged. Baseline sections1–14 byte-identical; section15 appended only. PR-2A ListingsService/expectedStock, PR-2B ExchangeService/AdminService guards, OrdersService/order lifecycle/auth, tests cũ, dependencies/lockfiles và production configs giữ nguyên. Scope/link/UTF-8/fence/whitespace checks và CRLF-aware git diff --check PASS. .tmp/pr2c1/results.json/changed-files.json giữ command attempts/scope evidence, ignored generated client/backup không phải tracked source additions. Docker sandbox đã down; không production/paid provider/email thật/commit/push/merge hoặc C2 activation.

## 16. Email configuration — Gmail now, custom domain later (12/10/2026)

### 16.1 Scope và behavior đã kiểm chứng

Task độc lập email/support config theo owner authorization, **không Model B implementation**. Trước task: Nodemailer đã tách SMTP authentication và configured From, nhưng chưa có Reply-To/support-mailbox configuration hoặc public email CTA. Sau task: giữ transport/auth/From hiện tại, thêm optional `MAIL_REPLY_TO` cho từng email tự động, optional `SUPPORT_EMAIL` cho vận hành và public build-time `VITE_SUPPORT_EMAIL` cho Help/Footer. Không sửa `.env` thật, recipient routing, template, OTP/reset expiry hoặc order transaction.

`MailService.send` allowlist subject/text/html từ template; From/to/Reply-To do service/config quyết định, template không được ghi đè headers. Mock transporter xác minh Gmail587/STARTTLS và provider465/secure, auth username độc lập sender, tất cả OTP/reset/buyer/seller recipient giữ nguyên, support mailbox không trở thành notification recipient; unset/blank Reply-To không thêm header. Existing auth/order-mail tests kiểm tra delivery failure và post-commit notification behavior, không dùng email làm bằng chứng thanh toán/giao nhận.

Central env validation chấp nhận optional variables chưa có/blank, trim mailbox hợp lệ; reject invalid type/null/list/CRLF/NUL/mailto, lỗi chỉ nêu tên biến, không in credential/value. FE dùng Zod mailbox validation, mailto encode đúng recipient và không thêm query/headers; thiếu/invalid config không render CTA hoặc fake fallback. Help/Footer công khai, có email hiển thị và nút “Gửi email hỗ trợ”; user chưa đăng nhập/tài khoản bị khóa vẫn tìm được hướng dẫn. `VITE_CONTACT_URL` HTTP(S) contract giữ nguyên. Không Chat/Socket.IO, ticket, Gmail API/IMAP, inbox polling hay buyer–seller relay.

### 16.2 Files và isolation

Backend: `src/modules/mail/mail.service.ts`, `mail.service.spec.ts`, `src/config/env.validation.ts`, `env.validation.spec.ts`, `.env.example`, `test/sandbox.mjs`. Frontend: new `src/lib/supportEmail.ts`, `src/components/common/SupportEmailLink.tsx`, `tests/support-email.test.ts`; existing HelpPage, Footer, information.spec.ts, `.env.example`, Dockerfile. Deployment template: `deploy/.env.example`, `compose.production.yml` chỉ thêm optional frontend build arg, không chạy production Compose. Docs: PRODUCT_DECISIONS, 1B_OPEN_DECISIONS, PRODUCTION_FIX_PLAN, DEPLOYMENT_RUNBOOK và báo cáo này.

Runner đặt support email synthetic `.test`, blank optional backend email configs, không kế thừa credentials thật. New `support-ui` action chạy Node:test + installed TSX/React SSR với network isolation, không dependency mới. Unit runner giới hạn2 workers, giữ toàn bộ collection/assertions/timeout. Heavy checks chạy tuần tự. Docker test-only up/safety/down không migrate/seed/reset; safety kiểm tra marker/target từ chối hosted/lookalike target. Không gửi SMTP thật hoặc gọi paid AI.

### 16.3 Commands và kết quả thực tế

Commands từ root: `node mamihub_back-end/test/sandbox.mjs <action>`. Các attempt logs ở `.tmp/baseline`; task-specific result/scope evidence ở `.tmp/email-config`.

| Action | PASS / FAIL / SKIP | Evidence |
| --- | --- | --- |
| unit final | **528 / 0 / 108**;103 PostgreSQL opt-in NOT RUN trong lượt này +5 archived coupon skips | unit-attempt17.log |
| support-ui | **3 / 0 / 0**, React SSR positive/negative CTA, alias encoding, public compact footer | support-ui-attempt1.log |
| release final | **66 / 0 / 5 archived SKIP**;2 new browser cases, existing auth/order/no-Chat regression và public information layout ở375/430/768/1024/1440px | release-attempt11.log |
| lint-backend | PASS exit0,8 pre-existing warnings/0 errors | lint-backend-attempt17.log |
| type-backend / build-backend | PASS exit0 | type-backend-attempt17.log / build-backend-attempt10.log |
| lint/type/build-frontend | PASS exit0, existing chunk-size warning | respective attempt9.log |
| up / safety / down | PASS; safety **7 / 0 / 0**; sandbox down | up-attempt12.log / safety-attempt8.log / down-attempt12.log |
| PostgreSQL integration, migrate/verify/drift, HTTP E2E, browser actual API/PostgreSQL | **NOT RUN trong task email**; kết quả mục15 là historical, không chạy lại hoặc đổi thành current PASS | không sửa schema/API/auth/order lifecycle |
| SMTP delivery/receive, real Gmail inbox, provider/domain/DNS, production Docker image/deploy | **NOT RUN / NOT VERIFIED** | mock transporter không chứng minh deliverability |

**Failed/intermediate attempts được giữ và phân loại:**

- `unit-attempt15.log`: **526 PASS,1 FAIL,108 SKIP**, configure-app reverse-proxy test timeout5000ms; mail/config mới PASS. Đây là failure có sẵn đã xuất hiện mục15 dưới resource contention, chưa profiling chứng minh nguyên nhân môi trường cụ thể. Giới hạn worker2, không tăng timeout/tắt guard; rerun attempt16=527/0/108 và final17=528/0/108 sau bổ sung whitespace Reply-To case.
- `release-attempt10.log`: **65 PASS,1 FAIL,5 archived SKIP**. Root cause **bug test harness đã xác minh**: Playwright JSX transform đánh dấu element bằng `__pw_type`, React SSR trong Playwright không render normal component. Chuyển intact SSR positive/negative assertions sang Node/TSX `support-ui` (3 PASS); giữ browser parser test và real page CTA test, không bỏ/skip assertions để đạt PASS. Final release rerun ghi riêng ở bảng.
- `safety-attempt7.log`: **5 PASS,2 FAIL**. Lookalike marker test cần sandbox up nhưng container đã down: fail-closed, không được phép mutate target. Unsafe-child probe chưa tới guard trong bounded timeout khi browser đang chạy: resource contention là suy luận có căn cứ, không kết luận đã chứng minh. Up đúng test sandbox, chạy tuần tự safety-attempt8=7 PASS, rồi down; không đổi timeout hay assertions.

### 16.4 Approval, remaining và rollback

DR-A13 **APPROVED OPERATING APPROACH**: dedicated Gmail SMTP/support inbox, manual admin reply, future authorized sender/domain config-only cutover. **SUPPORT-01 operational verification PENDING**: actual public mailbox/inbox receive, admin phụ trách, giờ tiếp nhận, SOP bị khóa/cancel/failed delivery/return/dispute và năng lực trước SLA. Không lấy MAIL_FROM/MAIL_USER làm bằng chứng support inbox. Owner cần cấu hình optional Reply-To/support/public email trong môi trường riêng, đồng bộ backend/public build variable và rebuild FE; kiểm tra send/receive thực tế ngoài automated tests trong lượt được phép riêng.

Runbook mục3a chứa10 bước domain ownership/provider authorization/SPF-DKIM-DMARC/inbound mailbox/config/rebuild/controlled delivery+reply verification/rollback. Không chỉ đổi From thành domain trên Gmail rồi coi được authorized. Rollback config/images tương thích trước đó, optional unset Reply-To giữ client reply-to-From; không migration/data rollback cần thiết.

**Gate1B NOT COMPLETE; CONSENT-01 capture/publication PENDING; PRIVACY-01 PENDING; CONTRACT-01 activation BLOCKED; PR-2C.2/3A BLOCKED; Production NO-GO.** DR-A11/DR-A12/exact3 copies/v1 NOT LIVE và PR-1A/2A/2B/2C.1 COMPLETE giữ nguyên. No Model B/contact UI/API activation, no production access/paid service/SMTP real/deploy/commit/push/merge. Không chuyển sang PR tiếp theo.

Final scope verification: snapshot704 original nonignored files, **18 existing files changed +3 new files,0 deleted**. Prisma schema/all15 SQL migrations, auth/order/listing/exchange business source, dependency/lockfiles không thay đổi. Approved consent copies/11 business rows và baseline1–15 được giữ nguyên; historical baseline byte-identical prefix. UTF-8/local links/fences/whitespace và scoped CRLF-aware `git diff --check` PASS. Release screenshots Help375px được xem trực tiếp: support card/email/CTA và footer không tràn ngang; browser regression cũng kiểm375/430/768/1024/1440px. Container test đã down. SMTP send/receive/public-live support và production image verification vẫn chưa có bằng chứng; kết quả mock/unit/UI không đóng operational blockers.

## 17. Privacy-L1 — Secure Legacy Order Responses (12/10/2026)

### 17.1 Authorization và root causes

Owner trực tiếp giao **Privacy-L1 implementation trong working tree/PostgreSQL sandbox**. Scope read projections/legacy seller detail/frontend compatibility/tests, không blanket D-PV01–04 approval hoặc full Gate1B exception. Mục1–16 là historical baseline, không sửa counts/archived skips/failure logs. No schema/migration/retention/Model B/support-case/auth architecture changes.

**VERIFIED SOURCE bugs:** seller list trước đây copy toàn `Order.addressSnapshot`; admin list/detail dùng generic buyer `orderView` và `userView(..., true)` làm lộ rộng snapshot/email theo ADMIN role. `addressView` spread entity tại legacy checkout khiến snapshot có internal IDs/default/coords/metadata; snapshot storage giữ nguyên nhưng không cần trả toàn bộ cho seller/admin. Frontend SellerOrders/AdminOrderDetail phụ thuộc broad response, nên cần thay consumer cùng API contract. Không phát hiện foreign seller items/whole-order totals trong old seller view: existing group filtering được bảo toàn, không tạo finding giả.

### 17.2 API và authorization sau patch

| API | Contract / fields bị loại |
| --- | --- |
| GET `/api/seller/orders` | Explicit own-group summary: id/status/inspection/createdAt/owned items + subtotal/shipping/discountAmount/total. Không address/addressSnapshot/addressId, recipient phone/street/instructions, coordinates, owner/default metadata, buyer email hoặc foreign seller items. SQL summary select không tải Address JSON. |
| **New legacy-only** GET `/api/seller/orders/:id` | JWT/live session + actual OrderItem seller ownership; foreign/missing404, missing/invalid/revoked session401. Same summary + delivery.available. Chỉ unlinked legacy Order, nonterminal parent, uniform owned group PREPARING/SHIPPING và usable snapshot mới trả recipientName/phone/address/instructions? qua allowlist. Không internal ID/owner/default/coordinates/email. |
| Seller detail denial | PROCESSING/RETURN_REQUESTED/CANCELLED/DELIVERED/PARTIALLY_COMPLETED, mixed/invalid snapshot hoặc linked Model B: delivery.available=false + safe reason, không contact. Parent terminal trái active items cũng fail closed. Aggregate trạng thái seller khác không khóa own group hợp lệ; actual item ownership là authority, ADMIN role không override. |
| GET `/api/admin/orders`, GET `/api/admin/orders/:id` | Explicit operational/financial view + buyer{id,name}; không address/addressId/addressSnapshot hoặc buyer private email/contact/entity. Query chỉ select financial fields và buyer id/name. Existing dashboard đã dùng activity/count projections, không thêm contact route. Admin User/report APIs ngoài Order scope giữ nguyên, broader PRIV-002 chưa đóng. |
| Buyer-owned `/api/orders` list/detail/create/cancel/inspection | Own-user authorization/lifecycle không đổi; known Address fields qua explicit typed JSON allowlist thay raw snapshot. Không arbitrary keys/nested entities. Historical price/shipping/discount/couponCode/financial totals/multi-seller fulfillment và own history giữ. Đây không ordinary counterpart contact API. |

Order middleware đặt **Cache-Control:no-store trước guards/filters**, success và errors; seller detail decorator cũng có no-store. Không fake case assignment/admin read audit. Người bán chỉ xem private delivery tại detail khi backend cho phép, không dùng hidden frontend state để bảo mật. No 7-day Model B window, completion timestamp, consent capture hoặc private schema; C1 linked Orders deliberately không opt-in legacy contact.

### 17.3 Files và compatibility

- New `mamihub_back-end/src/common/order-privacy.ts`, `order-privacy.spec.ts`: financial/admin/seller/known buyer snapshot allowlists, fail-closed legacy detail và19 unit cases.
- Backend existing `common/serializers.ts`, `common/openapi.ts`, `configure-app.ts`, `modules/orders/orders.service.ts`, `orders.controller.ts`, `modules/admin/admin.service.ts`; SQL, generated client và stock/fulfillment mutations không đổi. Swagger schemas/binding khớp buyer vs seller summary/detail vs admin.
- Tests: existing `orders-postgres.integration.spec.ts` thêm7 active cases trong suite đã được sandbox runner collect; `test/app.e2e-spec.ts` thêm real-auth state/privacy boundary case. Không đổi runner hoặc collection/timeout/skip configuration.
- Frontend `api/marketplace.api.ts`, `api/admin.api.ts`, SellerOrders, AdminOperations và orders/admin-completion/api-integration specs. Seller detail chỉ load theo button; contact giữ local state, không global MarketplaceProvider/query persistence. Clear khi hide/unmount/action/state/actor changes; actor-scoped seller summary key chỉ cho consumer này, **không giải quyết global Privacy-L2**. Loading/error/unavailable/retry states, không fake phone/address, không Chat/tel-copy Model B component.
- Buyer OrderTrackingPage/AddressCard/history consumers không cần source change vì known buyer-owned contract giữ nguyên. Order mail/template/recipient behavior không sửa; existing unit/browser auth/order regressions vẫn chạy.
- Docs: báo cáo này, roadmap, PRIVACY_01_REVIEW implemented supersession,1B_OPEN_DECISIONS và backend docs/API.md. Registry exact approvals/notice draft/owner decision packet không đổi.

**Compatibility limitation có chủ đích:** legacy PROCESSING không còn delivery contact trước seller ACCEPT; terminal và RETURN_REQUESTED không có ordinary contact qua detail. RECEIVE_RETURN/financial history vẫn hoạt động, không tự cancel/restock. Nếu cần contact để xử lý return/dispute, phải có reviewed/assigned-case workflow PR-3D; không mở rộng permission ở L1. Mixed/malformed legacy records cần support resolution riêng, không đoán dữ liệu hoặc tạo clock/consent giả. Current returned-item inspection/business semantics không thay.

### 17.4 Actual verification và failures

Commands từ root, prefix `node mamihub_back-end/test/sandbox.mjs <action>`; isolated localhost PostgreSQL/test identity marker/network guards, all fixtures synthetic, mocks mail/paid AI/uploads. Fresh15 SQL migrations replayed trên sandbox; verifier checks checksums/RLS/index/CHECK/FK. Không db push/schema-only substitution hoặc production access/seed/reset. New PG suite cases nằm trong existing explicitly registered suite; unit include auto-collect new file.

| Action | PASS / FAIL / SKIP thực tế | Evidence `.tmp/baseline` |
| --- | --- | --- |
| up / migrate / verify | PASS;2 fresh replays full15 migrations;45 named indexes,83 constraints,23 RLS tables, no public policies, restricted-role checks and fixture rollback | up-attempt13/14.log; migrate-attempt14/15.log; verify-attempt12/13.log |
| PostgreSQL final integration | **110 / 0 / 5 archived SKIP**;7 new privacy cases +103 existing; PR-2A20/PR-2B31/core33 retained | integration-attempt18.log |
| HTTP E2E final | **19 / 0 / 0**; real JWT/session/foreign/admin/role/revocation/no-store/state denial/PII payload checks | e2e-attempt15.log |
| Unit final | **547 / 0 / 115**;19 new privacy cases;110 PG opt-in executed separately +5 archived | unit-attempt19.log |
| Browser actual API/PostgreSQL final | **11 / 0 / 0**, full actual suite + new privacy journey, on-demand allowed contact375px, no horizontal overflow; mobile screenshot viewed directly | browser-attempt16.log; attempt15 also11 PASS |
| Browser release mock | **68 / 0 / 5 archived SKIP**;allowed on-demand seller detail, unavailable/error/no preload, admin no-contact/history, no-Chat/Coupon regression | release-attempt12.log |
| BE lint/type/build final | PASS exit0;8 pre-existing warnings,0 errors | lint-backend-attempt19.log; type-backend-attempt21.log; build-backend-attempt12.log |
| FE lint/type/build final | PASS exit0; existing chunk-size warning | respective attempt11.log; previous attempt10 also PASS |
| safety / down | **7 / 0 / 0**, sandbox container/network removed after both browser runs | safety-attempt9.log; down-attempt13/14.log |
| Real SMTP/paid AI/hosted grants/privacy publication/VPS deploy | **NOT RUN / NOT VERIFIED** | outside scope |

PG/HTTP state fixtures deliberately create/set synthetic statuses to inspect read boundaries; this is not production data conversion or lifecycle change. Before/after read assertions compare saved Order/items/snapshots and stock. Multi-seller historical fixture uses unchanged net-subtotal SQL CHECK,100k discount and960k total; per-seller discounts/totals sum correctly, buyer historical receipt unchanged. No changing BASE-001 CHECK or claiming archived fresh coupon creation PASS. Existing concurrency/oversell/type/edit/cancel/return/exchange regressions actually executed; new L1 does not implement/test Model B accept/expiry/contact concurrency.

Failures/intermediate attempts retained:

- `type-backend-attempt18`: FAIL TS18048 because summary helper initially allowed undefined in list; fixed root contract to throw controlled NotFound if no owned group. No optional non-null suppression; subsequent typecheck PASS.
- `unit-attempt18`: **545 PASS,1 FAIL,115 SKIP**, configure-app reverse-proxy first test5000ms timeout;18 privacy cases at that stage PASS. Similar timeout exists baseline15/16; resource/cold-start contention is grounded inference, no profiling proves specific CPU/RAM cause. No increased timeout/disabled guards/skipped assertions. Final sequential rerun19=547 PASS after added terminal-parent case.
- `e2e-attempt13`: **18 PASS,1 FAIL**, new test incorrectly unwrapped detail.items as Page.items and tried buyer fields on OrderItem. Correct list-vs-detail harness handling, same payload assertions retained. Rerun14 and final15=19 PASS; no business fix to force test PASS.
- `browser-attempt14`: **10 PASS,1 FAIL**, new logout assertion expected exact `/login` while existing guard legitimately returned `/login?returnTo=...`. Correct pathname assertion accepts optional query, still awaits authenticated destination/account switch; no auth/guard/timeout change. Browser15=11 PASS. Logs/trace/screenshot retained.
- Lint18 had1 new unused import warning after moving seller projection; removed unused fulfillmentViews import, final19 only8 existing warnings. No rule suppression.

### 17.5 Remaining, rollback và status

Private data already disclosed/copied externally cannot be recalled by response changes. Legacy storage retains full snapshots; buyer-owned history still contains known delivery fields. Invalid/mixed/terminal/RETURN_REQUESTED detail denial may need manual support, but no role-only exception/raw SQL everyday workflow added. PRIV-002 admin User/report reads, global cache/token/profile/remembered street issues Privacy-L2,7-day Model B/case/access clocks PRIV-003 and overall legal/provider/retention/key/support decisions remain open.

Rollback is compatible read-code/images only; no database rollback/migration/backfill. Do not restore broad seller/admin PII exposure as routine rollback: disable affected detail UI or apply compatible forward fix. Older FE that expected seller summary.address/admin buyer.email needs coordinated FE/BE release; no production deployment performed. PostgreSQL stock/allocation/financial JSON remain untouched by read actions.

**Privacy-L1 COMPLETE đúng authorized scope trong working tree/sandbox.** Full required final suites PASS với explicit archived/PG-opt-in SKIPs, no blanket production/privacy approval. Gate1B NOT COMPLETE, PR-2C.2/3A BLOCKED, Production NO-GO; PRIVACY-01 overall PENDING, CONSENT-01 capture/publication PENDING, SUPPORT-01 approachAPPROVED/verificationPENDING, CONTRACT-01 activationBLOCKED. D-PV01–04 broader choices PENDING. PR-1A/2A/2B/2C.1 COMPLETE preserved. No Privacy-L2/PR-3C/3D/Model B/deploy/commit/push/merge continuation authorized.

Scope audit: snapshot710 original nonignored files, **20 existing files changed +2 new files,0 deleted**. All15 migrations/Prisma schema, generated client (no generation), dependencies/lockfiles, auth/session implementation, Mail/email, PR-2A Listing/stock and PR-2B Exchange guards preserved. Order mutation/lifecycle logic unchanged; patches cover imports/read methods/projections only. Registry approvals, exact consent copies, D-PV packet, privacy notice draft and deployment runtime configs untouched. Baseline1–16 byte-identical prefix;17 appended. UTF-8/links/fences/trailing whitespace, scoped CRLF-aware git diff --check and SHA256 scope verification PASS; task result slice/verification at ignored `.tmp/privacy-l1`. New19 unit/7 PG/1 actual browser/2 mock browser cases actually collected; no skipped/xóa old assertions to force PASS. Historical admin contact-visible assertion replaced by opposite prohibition because the authorized read contract changed, while financial/coupon receipt/timeline assertions retained. No real SMTP/provider/production access or deploy. Done and stop.

## 18. Privacy-L2 — Auth session, cache isolation & browser storage (12/10/2026)

### 18.1 Scope và verified source risks

Owner giao implementation riêng trong working tree/guarded PostgreSQL sandbox và **duyệt scoped D-PV01: loại persistent browser street/addressLine**, coarse province/ward được giữ. Không blanket retention/legacy DB deletion/legal/key/provider/support approval. Mục1–17 giữ nguyên byte-identical historical prefix, không đổi failures/skips trước đây.

- **PRIV-011 VERIFIED SOURCE RISK:** password/Google login truyền nguyên AuthResult vào setSession; JSON.stringify(next) giữ user/profile dù Session TypeScript chỉ khai báo2 token fields. readSession cũ pick tokens cho RAM nhưng không rewrite storage dư. Không bằng chứng password hash, Order hoặc addressSnapshot nằm trong sessionStorage này.
- **PRIV-004 VERIFIED SOURCE RISK:** useListingAddress persist province/ward/**addressLine** theo key user ID không expiry; logout không sanitize các keys. Đây là own listing address, không tự kết luận counterpart contact đang persist.
- **PRIV-005 pre-patch POTENTIAL RISK / current protection VERIFIED:** session/admin queries không có per-session namespace; refresh failure chỉ setSession(null), Provider không subscribe boundary; nhiều private keys có userId sẵn nhưng thiếu cancellation/generation guard. Async fetch/body/refresh hoặc logout cũ có thể hoàn tất sau session switch. Không khẳng định đã có production leak; deferred tests hiện chứng minh fail-closed của bản sửa.
- Backend AuthService.refresh thực tế trả `{accessToken,refreshToken,user}`; đổi role cần xử lý latest server actor/role, không giữ Admin cache theo token rotation đơn thuần. Không decode/local-invent actor hoặc thay JWT backend.

### 18.2 Session, boundary và race contract đã thực thi

| Component / source evidence | Current contract |
| --- | --- |
| `src/api/client.ts:11–29,41–48` | Runtime allowlist chỉ **accessToken + refreshToken**, nonempty strings. Read legacy valid tokens và rewrite đúng2 fields; malformed JSON/fields remove đúng mamihub-session key, không crash/log values. Memory/storage unavailable gracefully, không toàn bộ storage clear. |
| `client.ts:30–39,51–103` | Monotonic **session generation**, tracked AbortControllers, check sau fetch/body/custom response parser và trước retry. Same-key old async result không trả dữ liệu vào session mới ngay cả mock fetch bỏ qua abort. Native caller AbortSignal vẫn được giữ. |
| `client.ts:68–90` | Generation-bound single-flight refresh; normal rotation persist projected tokens và giữ generation/form state. Late old-token401 dùng token đã rotate thay vì rotate lần2; retry tối đa1. Refresh failure clears only its still-current session; old failure không clear B. Valid refresh + optional endpoint vẫn401 không tự logout. |
| `src/api/authCache.ts:6–35` | Existing QueryClient, private query **hash namespace theo generation** (không thêm auth framework). Existing buyer/seller userId keys giữ; session/admin/address suggestions/owner-aware catalog cũng isolated. Prefix invalidation giữ contract. Boundary cancel + remove private queries, clear mutation cache. Chỉ categories/provinces/wards được giữ như guaranteed public; catalog/product/profile refetch vì responses có thể phụ thuộc Authorization. |
| `authCache.ts` rotation handler; `MarketplaceProvider.tsx:25–43` | Latest server actor/role khác cached actor/role ⇒ boundary và authenticated /me recovery trước reuse private UI. Normal rotation revalidates /me. Role metadata chỉ dùng isolation/UI, không authorization thay backend. |
| `src/App.tsx:14–31` | useSyncExternalStore theo generation + keyed MarketplaceProvider subtree; remount clears cart/address selections, local forms, seller delivery detail, admin state. Không render stale user/context của A cho B. |
| `MarketplaceProvider.tsx:89–101,133–138` | Guard async perform success/invalidation/toasts theo generation. Logout local immediate kể cả network lỗi; best-effort public /auth/logout được phép hoàn tất revocation sau new login, nhưng không reset new session hoặc private cache. Narrow exemption chỉ POST /auth/logout message response, không private API. |
| `src/api/marketplace.api.ts:16–27` | allPages checks operation generation sau từng page, không combine pagination từ hai sessions. |

Session identity ở frontend là boundary namespace, **không trusted JWT authorization/identity verification**. Backend tiếp tục quyết định actor/ownership/roles. Không đổi claims/expiry/cookies/Bearer architecture, không reset auth validation để pass tests. Token-only projection không chống XSS: tokens còn readable bởi JavaScript.

### 18.3 Listing-address storage migration và Privacy-L1 compatibility

`src/lib/listingAddressStorage.ts:1–21` scan **chỉ** exact `mamihub-listing-address:v1:` prefix, sanitize tất cả existing accounts về provinceCode/wardCode đã validate, remove malformed owned-prefix values. Startup và auth boundary thực hiện cleanup; unrelated keys/admin-sidebar giữ nguyên. Không log/backup/copy raw street hoặc phone. Test execution trên synthetic Chromium/MemoryStorage, không thao tác browser production của user.

`useListingAddress.ts:27–58` chỉ persist coarse area; street nhập hiện tại giữ trong form memory qua re-render. Reload/new document không restore old persisted street. Owned DB default Address có thể populate live form theo existing contract khi chưa dirty, nhưng không serialize street xuống localStorage. Existing editing behavior/late default-address protection vẫn test. Không sửa DB Address/Order.addressSnapshot, không contact/retention purge, không tự ép name equality/verified phone.

Privacy-L1 seller summaries/admin Orders minimal, no-store, owned legacy PREPARING/SHIPPING detail allowlist, linked/terminal denial và on-demand local detail **giữ nguyên**. Auth subtree remount thu hồi local detail tại logout/switch/recovery. Historical buyer financial/discount/multi-seller history và stock/fulfillment không đổi. Backend business source,15 SQL migrations/schema/generated-client workflow/dependency/lockfile/production configs không sửa. Only backend change: sandbox runner đăng ký **privacy-ui** frontend Node/TSX suite; existing actions/target/network guards giữ.

### 18.4 Actual tests và evidence

Commands root: `node mamihub_back-end/test/sandbox.mjs <action>`. Heavy checks chạy tuần tự trong orchestration; hai FE checks đầu đã overlap, ghi rõ thay vì coi tất cả attempts tuần tự. Không SMTP thật/Google real/Cloudinary/paid AI/Supabase production. PostgreSQL tests dùng guarded localhost55432 marker;2 fresh full15 SQL replays và verifier, không db push/datamodel-only fixture.

| Action | Final PASS / FAIL / SKIP thực tế | Evidence `.tmp/baseline` |
| --- | --- | --- |
| privacy-ui frontend Node/TSX | **12 / 0 / 0**; explicit runner collection | privacy-ui-attempt4.log (earlier1=7,2=9,3=11 PASS as cases added) |
| Backend unit | **547 / 0 / 115**;110 PG opt-in chạy riêng +5 archived | unit-attempt21.log |
| PostgreSQL integration | **110 / 0 / 5 archived SKIP**; PR-2A20/PR-2B31/core33 +L1/history regressions | integration-attempt19.log |
| HTTP E2E | **19 / 0 / 0** | e2e-attempt16.log |
| Browser actual API/PostgreSQL final bundle | **12 / 0 / 0** | browser-attempt18.log; attempt17 also12 PASS before final rotation-role addition |
| Browser release final bundle | **73 / 0 / 5 archived SKIP**;78 collected, including actual React role-downgrade case | release-attempt16.log |
| FE lint/type/build final | PASS exit0; existing Vite chunk-size warning | lint-frontend-attempt16.log; type-frontend-attempt14.log; build-frontend-attempt14.log |
| BE lint/type/build | PASS exit0;8 existing lint warnings/0 errors | lint-backend-attempt20.log; type-backend-attempt22.log; build-backend-attempt13.log |
| up/migrate/verify | PASS full15 history,45 indexes,83 constraints,23 RLS tables; restricted anon/authenticated hidden/write denied; verification fixtures rollback | up-attempt15/16.log, migrate-attempt16/17.log, verify-attempt14/15.log |
| safety | **7 / 0 / 0** | safety-attempt10.log |
| down | PASS; test container/network removed | down-attempt15/16.log |
| Production/real SMTP/Google/provider/VPS/legal sign-off | NOT RUN / NOT VERIFIED | outside authorized scope |

**Races thực sự test:** multiple A responses ignoring abort → B; deferred response.json → new generation; cancelled React Query promise resolving late không reinsert old data; A→logout→B without reload with delayed A orders; private B fetch refresh failure while private data đã mounted; real revoked session without reload; same-user reauth + returnTo; real admin suspension/restore synthetic seller; refresh single-flight + delayed old-token401; old refresh failure vs B; old logout revocation vs B; role downgrade at successful refresh (Node + actual React mock UI); legacy session extra payload/malformed JSON; Google REST result projection; public cache retained; exact browser storage prefix cleanup/unrelated keys retained. No sleep-based race assertions: controlled promises/interception and explicit state/network boundaries.

Actual API suite vẫn register→verify→login→/listings/new, reload/token restore, buyer/seller/admin history, exchange, no-Chat/no-Coupon. No consumer/backend business contract widened. Google REST mocked projection + existing backend mocks không Google provider sign-off. Browser role downgrade is mock server role response, không pretend production role changed.

**Historical failures/intermediate attempts retained:**

- release-attempt13 **71 PASS/1 FAIL/5 archived SKIP**: test còn yêu cầu street restore sau page.goto (new document), trái scoped new UX. Retain live-memory assertion, change reload/new-document expectation to empty and keep province/ward checks; late default/address editing assertions intact. Release14/15=72 PASS/5 SKIP before final additional role case, không evidence cho case chưa collected.
- unit-attempt20 **546 PASS/1 FAIL/115 SKIP**: existing configure-app direct reverse-proxy test5000ms timeout, same source/hash as before task and earlier baseline15–17. Standalone rerun21=547 PASS. Cold-start/resource contention là grounded inference, chưa profiling chứng minh exact root cause. Không tăng timeout, skip, tắt guard hoặc sửa backend auth.
- Final role test thêm assertion **mở menu và kiểm menuitem**, tránh closed dropdown/link absence làm false positive. Final count/test name phải được collected trên rebuilt bundle; old77-test runs không được gán PASS cho test mới.

### 18.5 Remaining, rollback và gates

Bearer sessionStorage tokens vẫn chịu XSS; không HttpOnly migration/CSP redesign. Single-flight scope browser document, không cross-tab auth redesign. Backend revocation/suspension chỉ được UI nhận biết khi auth/private request/revalidation xảy ra; không real-time notification. Offline logout clears local state nhưng remote revoke vẫn best-effort. Abort không undo business write đã commit ở backend; không mới order idempotency/reconciliation. Browser copies/phone disclosure ra ngoài và legacy financial/address storage không được xóa bằng cache cleanup. Coarse area/userID metadata vẫn cần privacy policy; không suy ra blanket retention consent. PRIV-003/Model B7-day/case/private snapshot chưa implement; broader admin User/report PII/case permissions còn ngoài L1/L2.

Rollback compatible frontend code/image only, không database rollback. Không phục hồi broad profile/street persistence hoặc thiếu cache isolation như routine rollback; disable affected UI và forward fix nếu cần. No destructive retention, production deploy, provider/inbox access, commit/push/merge. [Privacy packet](PRIVACY_01_OWNER_DECISIONS.md) vẫn cần owner/legal/operations decisions, [notice](MAMIHUB_PRIVACY_NOTICE_DRAFT.md) DRAFT.

**Privacy-L2 COMPLETE trong authorized working tree/sandbox scope.** D-PV01 scoped browser street-persistence choice APPROVED theo task; broader retention/legacy database deletion và D-PV02–04 PENDING/NEEDS REVIEW. PRIVACY-01 overall PENDING; CONSENT-01 capture/publication PENDING; SUPPORT-01 approach APPROVED/verification PENDING; CONTRACT-01 activation BLOCKED. Gate1B NOT COMPLETE; PR-2C.2/3A BLOCKED; Production NO-GO. DR-A01–13/exact consent/version/SELF_ONLY/11 approvals, PR-1A/2A/2B/2C.1 và Privacy-L1 COMPLETE giữ nguyên. Không tự tiếp tục PR khác.

Scope: snapshot712 original nonignored files;14 existing changed +4 new,0 deleted/out-of-scope. Historical baseline1–17 byte-identical prefix. All15 migrations/schema/dependencies/lockfiles, backend auth/Order/Listing/Exchange/mail source và production configs preserved. Final SHA256/diff/UTF-8/local document links checks recorded at ignored .tmp/privacy-l2/verification.json; all command attempts retained in .tmp/baseline and task slice .tmp/privacy-l2/results.json.

## 19. PR-3C.1 — Private Contact & Consent Foundation, sandbox only (13/10/2026)

### 19.1 Authorization, scope và source evidence

Owner direct “Authorized PR-3C.1: Private Contact & Consent Foundation (Sandbox Only)” cho phép một additive migration, internal primitives, synthetic PostgreSQL/crypto tests và docs. DR-T07 ghi ngoại lệ đúng phạm vi; không cấp phép dữ liệu thật/activation/full1B/C2/3A. Đã đọc AGENTS/contract12.2, 15 migration history và runner/RLS/fixtures. Snapshot trước task gồm716 nonignored files; baseline1–18 giữ nguyên byte prefix, không rewrite lịch sử.

- `prisma/schema.prisma:566`: 2 enums +3 models; chỉ thêm inverse relations vào User/Request/Order. Không đổi C1 columns, nullable Address, global status defaults, stock, legacy Coupon/Chat. Generated Prisma7.10 client tại existing ignored output, không dependency change.
- `prisma/migrations/202610130001_private_contact_consent_foundation/migration.sql`: 3 tables, 9 indexes (withdrawal partial unique), 4 CHECKs +3 PKs +13 restricted FKs, RLS3 tables, 4 invoker functions/guards, deferred binding validation at COMMIT. Full catalog16 migrations/54 indexes/103 constraints/26 RLS tables; no public policies. SHA256 cả15 historical SQL giữ nguyên; database migration checksums khớp.
- `src/modules/private-contact/contact-crypto.ts:40`: AES-256-GCM, random12-byte nonce/tag16, formatVersion1/keyId/32-byte injected keys, AAD immutable selection identity/capability/version/key; no request/time mutable trong AAD. Strict minimal name/phone/conditional address/instructions/meeting payload, no entity dump/email/coordinates. Missing/wrong key, changed envelope/AAD/format fail closed; no plaintext fallback/env defaults/logging.
- `src/modules/private-contact/private-contact.store.ts:21`: narrow Serializable transaction wrapper sanitize cả deferred commit errors; create/read-own/claim/structural consent/binding methods kiểm active actor/ownership, ADMIN không bypass. Caller phải trusted authenticated principal, không REST DTO actor. Envelope/selection version immutable, staged claim CAS một request; same-request replay giữ ciphertext. No module/controller/HTTP route registered.
- `src/modules/private-contact/consent-policy.ts`: giữ đúng3 owner-approved copies và `mamihub-transaction-contact-v1`; server-derived public copy digest. Database kiểm event shape/kind/request/actor/latest quote/48h deadline/withdrawal provenance. Đây là evidence storage, **không actual unchecked-control capture hoặc LIVE consent**.

Binding có unique request + **required unique committed Order**, không orphan draft binding; buyer/seller immutable selections và evidence refs. SQL kiểm committed linked request/Order, latest seller/buyer quote/confirmation timestamp, no withdrawn evidence. Service kiểm single linked item và authoritative zero-discount financial shape trên synthetic fixture. Initial lifecycle/access/retention clocks NULL, không fake completion/cancel proof. No raw contact trong financial/core JSON, no historical backfill/stock mutation bởi foundation.

### 19.2 Verification thực chạy

Commands root: `node mamihub_back-end/test/sandbox.mjs <action>`; chỉ marker-guarded disposable `127.0.0.1:55432/mamihub_test`. No Supabase/.env real credentials/SMTP/Cloudinary/paid provider/deploy. Full historical SQL fixtures, không db push/reset/datamodel-only evidence. Main sandbox được down/up để replay draft migration lỗi trên tmpfs; không migrate-resolve/old SQL sửa. Heavy checks phần lớn tuần tự; đã có overlap phần cuối unit rerun với E2E, và FE lint/type checks, ghi rõ thay vì claim mọi attempts tuần tự.

| Action | Actual PASS / FAIL / SKIP | Evidence trong `.tmp/baseline` |
| --- | --- | --- |
| validate / generate | PASS exit0; Prisma7.10 client | validate-attempt6.log / generate-attempt8.log |
| Full migrations + repeat | PASS fresh16, repeat no pending | migrate-attempt21.log / migrate-attempt22.log |
| Catalog/checksum/RLS verifier | PASS full catalog, invoker/deferred guards, anon/authenticated reads hidden/write denied; fixtures rollback | verify-attempt17.log và final verify-attempt18.log |
| Drift | PASS exit0, No difference detected | drift-attempt10.log |
| PostgreSQL integration | **137 / 0 / 5 archived SKIP**, 8 suites collected; private foundation27 + existing110 | integration-attempt25.log và final integration-attempt26.log |
| Backend unit | **571 / 0 / 142 SKIP**;137 PostgreSQL opt-in cases chạy integration riêng +5 archived, không142 PASS | unit-attempt23.log; crypto suite24 PASS |
| HTTP E2E | **19 / 0 / 0** | e2e-attempt17.log |
| Browser actual API/PostgreSQL full suite | **11 / 1 / 0**, hai lần cùng failure; **NOT GREEN** | browser-attempt19.log / browser-attempt21.log |
| Browser targeted `--grep "change password"` | **1 / 0 / 0**, không thay thế full-suite result | browser-attempt20.log |
| Browser release | **73 / 0 / 5 archived SKIP**,78 collected | release-attempt17.log |
| Privacy-L2 session/cache tests | **12 / 0 / 0** | privacy-ui-attempt5.log |
| Public support CTA tests | **3 / 0 / 0** | support-ui-attempt2.log |
| Sandbox safety/network isolation | **7 / 0 / 0** | safety-attempt11.log |
| FE lint / type / build | PASS exit0; existing Vite chunk warning | lint-frontend-attempt17.log / type-frontend-attempt15.log / build-frontend-attempt15.log |
| BE lint / type / build | PASS exit0; final8 existing warnings,0 errors | lint-backend-attempt23.log / type-backend-attempt27.log / build-backend-attempt14.log |
| down | PASS test-only container/network removed | down-attempt19.log |
| Real keys/rotation/escrow/backup recovery/legal/provider/live capture/access | **NOT RUN / NOT VERIFIED** | outside sandbox scope |

**Historical intermediate failures retained:** validate4 refused absent sandbox identity (environment, no tests); migrate18/integration20–21 failed draft SQL parser CASE syntax (5 PASS/111 SKIP:5 archived +106 setup/unexecuted, failing suite hooks; **not green**). Parenthesized CASE fixed only migration16 draft, fresh16 replay then PASS. Integration22=111 PASS/5 archived,23=135/5 as cases added,24–26=137/5; earlier runs do not prove later uncollected cases. Type-backend23/24 failed new strict typing/fixture issues (dynamic field narrowing, Prisma bytes ArrayBuffer typing, nullable JSON fixture); fixed explicit unknown input/runtime byte copies/allowlisted fixture, no suppression. Lint22 had1 new cleanup-finally warning +8 existing; moved guard into cleanup helper, final23 retains only8 existing warnings.

Unit22=**570 PASS/1 FAIL/140 SKIP**, existing `configure-app.spec.ts:26` direct-IP test5000ms timeout; file unchanged and same timeout recorded baseline18. Unit23 unchanged full rerun571 PASS/142 SKIP (2 new PG cases collected separately). Cold start/resource contention is grounded inference, not profiled root cause; no timeout/guard/assertion change. Unsupported CLI `browser --grep ... --repeat-each=3` was rejected by existing runner before tests/DB execution; not PASS or SKIP, guard not relaxed.

### 19.3 Browser failure — verified result, scope and remaining blocker

Full actual API tests fail at `mamihub_front-end/tests/api-integration.spec.ts:501` (test declared494): expected exact `/login`, received `/login?returnTo=%2Fprofile%2Fsettings` after password change. Browser19 and21 both11 PASS/1 FAIL; isolated browser20 passes. Relevant source `ChangePassword.tsx:20` clears session then navigates `/login`; `AppRoutes.tsx:102–106` redirects unauthenticated private pages with returnTo; L2 session-generation remount/cache revocation remains unchanged. These source files/test hashes and frontend bundle content are unchanged by this PR. **Verified:** full-vs-isolated inconsistency and URL mismatch. **Grounded inference:** existing navigation/auth-boundary or suite-order interaction; exact scheduling/root cause NOT VERIFIED, no claim new schema caused it or bug was fixed.

No changes to frontend/Auth/Orders/Listings/Exchange, test assertion/timeouts/skips or auth guards to obtain PASS. This failure requires a separately scoped auth/browser triage; core SQL/crypto PASS cannot waive mandatory compatibility regression. **PR-3C.1 foundation IMPLEMENTED / sandbox schema+crypto VERIFIED, overall completion BLOCKED by full-browser regression; baseline NOT GREEN.** No extra retry until green, no Model B continuation.

### 19.4 Tests actually proved vs future runtime

Foundation27 PG cases prove own-only read/ADMIN foreign denial/suspended actor, real foreign request ownership denial, once-only claim and competing two-request claims (one commit/one loser), same-request replay, immutable8 envelope/identity fields, dimensions/FKs/nonce/request-version uniqueness, server event clocks/digests/SELF metadata, append-only update/delete denial, wrong actor/kind/stale quote/fake digest, withdrawal dedup/confirmation reuse denial, committed relational binding/no fake initial clocks, deferred rollback including staged record, expiry claim denial and stale seller consent at bind, no orphan binding, RLS with populated rows + restricted temporary grants, invoker/deferred catalog and clock rewrite guard. Populated15→16 upgrade compares all Order/OrderItem/Listing/Coupon/Redemption JSON exactly, no new contact/evidence/backfill; C1 fixture also replays16 over historical14 data. PR-2A20 and PR-2B31 regression cases keep their real checkout/edit/cancel/return/free concurrency assertions. Legacy multi-seller/discount/address snapshots and Privacy-L1/L2 browser/regression coverage retain classification.

Crypto24 unit cases prove roundtrip, fresh nonce/ciphertext, cipher/tag/nonce tamper, four AAD identity changes, wrong/missing/version/substituted key and format denial, old-key reader/pure re-encryption candidate, strict invalid/minimal payload, exact owner-approved copies and absence of runtime module/env fallback. No cipher/key snapshots or verbose logging.

**Not proved/implemented:** live consent capture/reconfirmation/selection API, atomic seller ACCEPT/stock decrement/exactly-one item throughout lifecycle, quote-vs-withdraw/accept/cancel/expiry concurrency, counterpart contact endpoint/UI, trusted completion clock/7-day access/case grants, restore/key operations/retention. Synthetic Order and clock fixtures test structural shape only, not real acceptance/collection/handover proof. SQL deferred INSERT validation does not recheck every later privileged parent mutation; future services must use lock order/CAS/Serializable and immutable terms. Serializable helper has no automatic retry; writer PR must review bounded retry before sanitized error mapping. Ability decrypt is not permission to view counterpart contact.

### 19.5 Preservation, rollback and final gates

No raw contact/consent text/support case in core; metadata still personal-linked/backend-only. Payload bytes/key reference immutable; rotation helper only creates candidate, no persisted re-encryption or key destruction. Actual rotation/redaction/holds require approved maintenance contract; no30-day purge/14-day backup expiry or mapping retention to request TTL. Contact access lifetime differs from storage retention.

Rollback compatible reader/image and disable future writers; retain additive schema/history/evidence/old-key readers, never DROP private tables/rewrite old migrations/backfill or restore broad legacy PII. Sandbox can guarded down/up; production restore/key recovery not authorized or verified. Scope preservation: 9 existing files modified +6 new,0 deleted/out-of-scope; reconstructed old schema hash matches after removing only new inverse relations/appended models;15/15 historical SQL byte-identical. Historical baseline1–18 prefix byte-identical. SHA256/diff/UTF-8/local links checks and complete task result slice at `.tmp/pr3c1/verification.json` / `results.json`.

**Status:** PR-1A/2A/2B/2C.1/Privacy-L1/L2 COMPLETE unchanged. PR-3C.1 **BLOCKED (mandatory browser verification)** despite implemented foundation. D-PV01–04 PENDING except scoped street choice; CONSENT-01 capture/publication PENDING; PRIVACY-01 PENDING; SUPPORT-01 verification PENDING; CONTRACT-01 activation BLOCKED; Gate1B NOT COMPLETE; PR-2C.2/3A BLOCKED; Production NO-GO. No commit/push/merge/deploy or next PR. Future C2 needs owner authorization and reviewed SELF capture/selection/live policy adapter + security/QA tests; schema availability alone does not unlock it.

## 20. AUTH-TRIAGE-02 — Password-change navigation và PR-3C.1 revalidation (13/10/2026)

### 20.1 Scope, diagnosis và VERIFIED root cause

Owner giao riêng AUTH-TRIAGE-02 working tree/guarded sandbox, không backend auth redesign/Model B/privacy storage implementation. Đã đọc nearest AGENTS, baseline12/18/19, registry/open decisions/spec12/roadmap/privacy review; đối chiếu ChangePassword, App/Provider/route guard/client/authCache/authRedirect, backend controller/service/SessionVerifier và Playwright setup/fixtures/cleanup. Snapshot trước task gồm722 nonignored files. Sections1–19 giữ nguyên byte prefix, cả failures PR-3C.1 trước đây không sửa thành PASS.

**Root cause VERIFIED: frontend SPA navigation cạnh tranh với protected-route redirect được tạo từ location cũ tại session boundary.** Backend đã trả PATCH `/api/auth/change-password`200 và client đã consume body; không refresh failure trước boundary trong trace này. `setSession(null)` tăng generation, abort old requests, dispatch event; `App.tsx:23` keyed Provider remount trong lúc React router location còn `/profile/settings`. Guard `AppRoutes.tsx:102–106` tạo `<Navigate>` về `/login?returnTo=...`; callback ChangePassword vẫn push `/login`, nhưng guard effect chạy sau và replace URL. BrowserRouter trong installed React Router (`chunk-HQO5H5CC.js:288–297`) dùng `React.startTransition` cho location state; history URL đổi sớm không đồng nghĩa router render/guard đã commit destination mới.

**Trace metadata trước fix, isolated và full cùng sequence:** submit8 → response200/10 → body consumed11 → session removed12/boundary13 → explicit push bare `/login`14 → delayed replace `/login` có returnTo16/17 → final stable login. Safe extracts ở `.tmp/auth-triage02/isolated-before-metadata.json` và `full-before-metadata.json`; raw traces chỉ local/ignored, không upload/commit. Assert15s thấy stable returnTo URL, không chỉ screenshot hoặc redirect thoáng qua. Initial DOM probe dùng autocomplete quá rộng cũng match login input, nên **không dùng flag settingsMounted của trace trước fix làm bằng chứng form còn hiện**; probe được thu hẹp về `name=currentPassword` khi kiểm tra sau fix. History/HTTP/session sequence không phụ thuộc probe đó.

**Full vs isolated:** ở task này cả old isolated (browser22:0 PASS/1 FAIL) và old full (browser23:11 PASS/1 FAIL) đều reproduce cùng bước overwrite sau explicit navigation. Baseline19 isolated PASS không có trace proving stable destination và chỉ await literal URL; có thể bắt transient bare login trước guard, nhưng exact scheduling của run cũ **NOT VERIFIED**. Không kết luận fixture pollution/previous account leftover. Playwright per-test contexts mới, workers1/fullyParallel=false/reuseExistingServer=false; backend fixture shared trong một run, cleanup sau journey cuối và server shutdown. Diagnostic first document starts signed-out; full-before failure không cần refresh/revocation pollution để giải thích. Hai post-fix full runs dùng server/fixture/context mới độc lập.

### 20.2 Fix và final UX contract

Source duy nhất sửa: `mamihub_front-end/src/components/profile/ChangePassword.tsx:19–24`. Sau API success: reset form, **giữ** `setSession(null)`/queryClient.clear, rồi `window.location.replace('/login')`. Một fresh document riêng cho security-sensitive password change chấm dứt old router effects/query memory; replace không lưu settings entry như push. Không sửa AppRoutes, App generation, client, authCache, Provider, authRedirect hoặc backend AuthService. Không global navigation workaround, timeout/sleep, generic auth manager hoặc cookie architecture.

Trade-off: một document reload cho successful password-change, public assets/queries có thể được tải lại; transient toast không được bảo đảm tồn tại qua reload. Login/logout/Google/refresh/normal returnTo và role/actor isolation giữ cơ chế hiện tại. Bare login là existing explicit intent của old component và backend yêu cầu sign-in again; returnTo từ unauthenticated protected navigation vẫn hợp lệ, không phải tự thân auth bypass. Failed password-change không sign out/navigate; actual successful response mới clear và redirect. No protected settings UI sau revocation, không tự restore old session/cache. Actor đổi trong khi request pending vẫn chịu existing `api` generation checks, không bỏ stale response protection.

**Intermediate candidate retained:** browser24 targeted FAIL0 PASS/1 FAIL khi thử flushSync(navigate+session boundary). Trace xác nhận history replace bare login trước clear nhưng delayed returnTo vẫn overwrite. Transition-based BrowserRouter update không được biến thành synchronous router commit chỉ bởi wrapper đó. Candidate đã bỏ; không thay BrowserRouter toàn app/useTransitions hoặc weaken guard. Final native-document candidate browser25 targeted PASS với enriched security checks.

### 20.3 Tests/diagnostic changes và server security evidence

- `tests/api-integration.spec.ts:495`: password journey dùng **UI login thật**, không authenticate/__test__ token injection. Giữ exact `/login$` assertion, await actual PATCH response200 + destination heading + removed old form/session, recheck stable URL sau server checks. Captures old tokens chỉ in-memory, không logs. Old access GET `/users/me`200 trước change →401 sau; old refresh401; old password login401; new password UI login200, own settings hiển thị và reload session recovery PASS. Đây là backend outcome evidence cùng reviewed transaction `AuthService.changePassword:146–156` và `SessionVerifier:21–30`; không chỉ tin toast/body success hoặc fake JWT. Other legacy fixture helpers giữ scope, không dùng chúng làm evidence password authentication mới.
- `tests/auth-admin.spec.ts`: thêm1 release regression, mocked rejected response400 giữ current session/settings; deferred response với controlled promise chứng minh pending không sign out/navigate; sau successful response mới tokens absent/bare login, form removed/reload stable. Không artificial sleeps/timeout increase/retry/quarantine.
- `tests/auth-navigation-diagnostics.ts` mới, **test-only**: method/path/status, event order/time, pathname/returnTo-presence, session-presence và DOM flags. Allowlisted bridge spans document navigation, no passwords/tokens/headers/body/user email/phone/address values/real env logging. JSON attachments/raw traces ở ignored artifacts, không persistent application telemetry. Response wrapper observes consumption nhưng không ghi nội dung.

Post-fix full-after-1/2 mỗi password-phase transcript27 records: successful body consume, clear/boundary, fresh `/login` document signed-out; **0 DOM commit settings-mounted khi signed-out, 0 unintended returnTo login observations** sau submit. Phân biệt DOM observation với lời hứa zero frame trên mọi browser: actual Chromium tests PASS và preserved source isolation, không browser-universal guarantee. Future XSS/cross-tab architecture risks không được giải quyết bởi reload.

### 20.4 Actual commands/results

All actions via `node mamihub_back-end/test/sandbox.mjs <action>`; browser targeted chỉ allowed `--grep "change password"`, whitelist/guards giữ nguyên. Full16 SQL migrations applied fresh and marker/catalog verification trước tests. Heavy browser/dist/DB/build checks tuần tự; prep safety action phần cuối đã overlap first targeted build, không claim tất cả attempts tuần tự. Không SMTP thật/Supabase production/paid AI/Cloudinary/provider inbox. No migration/schema edits, reset/db push/production deploy.

| Action | PASS / FAIL / SKIP thực tế | Evidence `.tmp/baseline` |
| --- | --- | --- |
| up / migrate / verify | PASS full16/checksums,54 indexes,103 constraints,26 RLS/no public policies; fixtures rollback | up-attempt20.log / migrate-attempt23.log / verify-attempt19.log |
| safety | **7 / 0 / 0** | safety-attempt12.log |
| Old isolated diagnostic | **0 / 1 / 0** | browser-attempt22.log; local isolated-before trace/extract |
| Old full diagnostic | **11 / 1 / 0** | browser-attempt23.log; local full-before trace/extract |
| Intermediate flushSync candidate isolated | **0 / 1 / 0** | browser-attempt24.log; first-fix trace/metadata |
| Final targeted security journey | **1 / 0 / 0** | browser-attempt25.log; isolated-after metadata |
| Final full browser run1 | **12 / 0 / 0** | browser-attempt26.log; full-after-1 metadata |
| Final full browser run2, consecutive | **12 / 0 / 0** | browser-attempt27.log; full-after-2 metadata |
| Browser release | **74 / 0 / 5 archived SKIP**,79 collected; new rejection/deferred/success case included | release-attempt18.log |
| privacy-ui / support-ui | **12 / 0 / 0**, **3 / 0 / 0** | privacy-ui-attempt6.log / support-ui-attempt3.log |
| Backend unit | **571 / 0 / 142 SKIP**:137 PG opt-in run separately +5 archived | unit-attempt24.log |
| PostgreSQL integration | **137 / 0 / 5 archived SKIP**,8 suites incl private foundation27/core33/PR2A20/PR2B31 | integration-attempt27.log |
| Backend HTTP E2E | **19 / 0 / 0** | e2e-attempt18.log |
| FE lint/type/build | PASS exit0, existing Vite chunk warning | lint-frontend-attempt18.log / type-frontend-attempt16.log / build-frontend-attempt16.log |
| BE lint/type/build | PASS exit0,8 existing warnings/0 errors | lint-backend-attempt24.log / type-backend-attempt28.log / build-backend-attempt15.log |
| Prisma validate/drift | PASS exit0, No difference detected; generate not repeated, unchanged schema/client | validate-attempt7.log / drift-attempt11.log |
| down | PASS disposable container/network removed | down-attempt20.log |
| Production/providers/real keys/privacy activation/legal sign-off | NOT RUN / NOT VERIFIED | outside task |

No failed attempts rewritten, archived skips not promoted to PASS. Unit opt-in skips not failures or integration acceptance by themselves. Test setups/fixtures/history/sandbox runner/retry/timeouts unchanged; added release test is actually collected. Final baseline gate green for executed sandbox suite only, not blanket Production GO.

### 20.5 Preservation, PR-3C.1 status and remaining gates

SHA256 snapshot verifies **all16 migration SQL files, schema/private crypto/store/policy/tests and backend Auth/Order/Listing/Exchange/mail code unchanged**. Privacy-L1 projections/no-store/legacy details and L2 App/client/authCache/Provider/authRedirect/browser-storage modules unchanged; compatibility tests run actual AB/revoked/suspended/late-response/role downgrade/normal returnTo/register-verify-login/reload/no Chat/no Coupon/free/history/discount/multi-seller paths. No application dependency/runtime config changes or private contact/consent schema activation. Historical baseline1–19 prefix byte-identical.

**AUTH-TRIAGE-02 COMPLETE. PR-3C.1 COMPLETE trong authorized working tree + guarded sandbox foundation scope**, sau 2 consecutive full browser12 PASS và required regression suites PASS. Không có live consent capture, private endpoint/UI, 7-day enforcement, support cases, operational encryption/key escrow/rotation/backup recovery hoặc legal/privacy sign-off. Foundation SQL/service tests vẫn không proof stock allocation/exactly-one accepted item throughout lifecycle; runtime writer PRs chưa tồn tại.

**Gate1B NOT COMPLETE; D-PV01–04 PENDING ngoài scoped street choice; PRIVACY-01 PENDING; CONSENT-01 capture/publication PENDING; SUPPORT-01 verification PENDING; CONTRACT-01 activation BLOCKED; PR-2C.2/3A BLOCKED; Production NO-GO.** Old PR-3C.1 BLOCKED records in baseline19 remain historical and are superseded only by this actual evidence, không approvals sửa. No commit/push/merge/deploy/next PR.

Rollback scoped compatible component/image, giữ session/cache revocation and stable public login; không restore racing SPA handler hoặc weakened auth guard như routine rollback. Native redirect relies on existing same-origin SPA `/login` serving, already tested by reload journeys; unavailable host/assets still operational risk, no server/backend auth fallback invented. Ignored artifacts/results/source hashes/docs links/UTF-8/diff checks at `.tmp/auth-triage02/verification.json` và `results.json`;10 affected files (9 existing +1 test helper),0 deleted/out-of-scope. Raw synthetic trace contents remain local and ignored.

## 21. PR-2C.2 — Buyer PurchaseRequest API, sandbox only (13/10/2026)

### 21.1 Authorization, scope và source thực tế

Owner giao “Authorized PR-2C.2: Buyer PurchaseRequest API (Sandbox Only)”, registry DR-T08. Đọc AGENTS/root/backend/frontend và decisions/open blockers/spec12.2–12.7/privacy/roadmap/runbook/baseline15–20; đối chiếu core/foundation SQL, store/crypto/consent policy, auth, Address ownership, PR-2A/2B và transaction patterns. Snapshot trước task + baseline1–20 ở `.tmp/pr2c2/`. Không rewrite historical results.

Source mới: `src/modules/purchase-requests/purchase-requests.controller.ts`, `.service.ts`, `.dto.ts`, `.spec.ts`, `.service.spec.ts`. Test-only module/policy/headers ở `test/sandbox-purchase-requests.module.ts`; fixture `buyer-request-fixture.ts`; PG suite `buyer-purchase-postgres.integration.spec.ts`; real JWT HTTP suite `buyer-purchase.e2e-spec.ts`. Sandbox integration action explicit collect suite mới; unit/e2e glob collect thực tế. No frontend/source AppModule/Orders/Listing/Exchange/Auth/privacy foundation/schema/SQL changes. API contract ở BE docs/API và spec12.9.

Routes chỉ isolated test app: POST `/api/purchase-requests` 201 (replay cũng201), GET own list/detail200, POST `/:id/cancel`200. JWT/session thật, no-store cả denied/errors. Missing/foreign404, ADMIN/seller không bypass buyer ownership. Production-shaped AppModule POST route404 đã test, không production import/env activation flag.

### 21.2 Invariants đã implement và được kiểm thử

- Strict SELF declaration/affirmative consent/exact v1 policy; reject unsupported/coupon/THIRD_PARTY/client actor/time/price/status/digest fields. Buyer/seller derive server; SALE/ACTIVE/category/participant/deleted/allowCod/quantity/available stock/Int bounds; active allocated legacy OrderItem cùng buyer+Listing block duplicate intent. Owned Address/selection không identity/phone verification.
- Internal staging encrypt/freeze own selection; Address snapshot integrity checked before create. Stable opaque selection reference across retry, one-time claim, no cross-request reuse. Create Request + claim + append server-derived BUYER_REQUEST consent same transaction; forced consent failure rolls back all. Digest/copy/crypto/SQL16 unchanged. Synthetic guarded policy not LIVE/public legal consent; default unpublished policy503.
- Canonical versioned intent fingerprint excludes raw contact, includes immutable opaque refs/SELF/policy; same key same valid intent returns original/effective state after lost response, Listing change or terminal state, no TTL/event renewal. Different intent409; different key/live owned pending409 with owned reference. No alias table. Many buyers stock1 and one buyer/multiple same-seller listings allowed without reservation.
- DB fresh clock after waits, paired exact48h. Read/replay effective EXPIRED projection is nonmutating; create new intent expires stale pending before slot reuse; cancel overdue commits EXPIRED. Valid own PENDING cancel once; repeated CANCELLED/EXPIRED returns unchanged; ACCEPTED/REJECTED denied. No stock release/cart/Order/OrderItem/Listing status writes or transaction-success email.
- Lock contract: sorted Users SHARE → Category SHARE → Listing UPDATE → Request CAS → selection/consent. Cancel User SHARE → own Request UPDATE only, no reversed Request→Listing. Known serialization retry max3: P2034 or exact raw-query P2010/40001 adapter shape; semantic/FK/CHECK/other errors not blanket retried, static sanitized error boundary.

**Actual concurrency evidence:** independent PG transaction/connection holds row lock; `pg_stat_activity` + `pg_blocking_pids` matches holder PID before releasing. Six cases: Listing hide, Category hide, seller suspension, price update (fresh price/time snapshot after wait), stock depletion, SALE→FREE type change. Also concurrent same key, different keys/same pair, multiple buyers/stock1, same selection/different listings, cancel/cancel and expire/cancel/create with final DB state assertions. Promise.all cases establish commit outcomes, not forced lock-order proof. No seller accept/Order allocation race claimed; future PR-3A tests remain required.

Allowlist responses: own request/product snapshots, quantity/unitPrice, effective state/times, quote state, coarse delivery area, safe actions. No Address entity/internal ref, counterpart contact, selection/envelope/key/consent/User dump. Private phone/street not in fingerprint, logs/email/URL. No counterpart read or 7-day enforcement implemented. Meeting selection currently has no core coarse-area scalar; structured area/quote collection deferred PR-3A.1, no invented enum or public contact.

### 21.3 Intermediate failures — retained, not reclassified as PASS

| Attempt/local log | Actual result | Verified classification / correction |
| --- | --- | --- |
| type-backend-attempt29.log | FAIL1 compiler error | New service referenced nonexisting Listing.image; use first sorted ListingImage URL, matching existing legacy snapshot convention |
| integration-attempt28.log | 157 PASS /2 FAIL /5 archived SKIP | New FREE_EXCHANGE fixture violated price CHECK (set valid price0); new concurrent cancel exposed raw-query serialization mapping gap |
| integration-attempt29.log | 157 PASS /2 FAIL /5 archived SKIP | Cancel raw P2010 meta has driverAdapterError, not meta.code; exact40001 handling added. Existing C1 legacy-upgrade test hit unchanged5000ms timeout while9 PG suites ran concurrently: environment/resource contention consistent with subsequent bounded2-worker PASS. No timeout/assertion/skip changed |
| e2e-attempt19.log | 21 PASS /6 FAIL | New DTO instance optional deliveryAddressId initialized undefined, internal validation erroneously rejected it; fixture also exceeded shared login window. Correct optional validation + reset only test fixture throttle window between tests, same existing harness convention; guards/limits retained |
| e2e-attempt20.log | 23 PASS /4 FAIL | Optional-field validator issue still present; fixed runtime undefined handling, null still rejected |
| integration-attempt30.log /e2e-attempt21.log /unit-attempt25.log | 159 PASS/5 SKIP;27 PASS;607 PASS/167 SKIP | Intermediate smaller collection; superseded by added tests, not final counts |
| integration-attempt31.log | 164 PASS /1 FAIL /5 SKIP | Added legacy allocated-Order fixture missing required shipping; corrected fixture to shipping0 |
| type-backend-attempt31.log | FAIL2 compiler errors | Added OrderItem fixture missing required image (and consequent inferred items type); corrected fixture, no schema change |
| safety-attempt13.log; guarded verify refused | 6 PASS /1 FAIL; verify FAIL before mutation | Local sandbox container was stopped (runner up reported Starting); underlying stop cause NOT VERIFIED. Guard correctly refused connection/identity verification. No marker rewrite/guard bypass. Recovered via authorized runner up, full16 migrate, verify, safety7 PASS, then repeated PG/HTTP |
| Session interruption during queued checks | NOT COMPLETED /not counted | User continue interrupted orchestration cell; no fresh release result then. Reran release sequentially and used actual exit0/log, not old cached release output |

### 21.4 Final commands and actual results

All DB/test actions through `node mamihub_back-end/test/sandbox.mjs <action>`; no production target, real customer data/providers/SMTP/Cloudinary/paid AI. Heavy checks sequential; integration workers bounded2 for additional schema suite, all assertions/timeouts retained. Exact immutable attempt logs + exit codes in `.tmp/pr2c2/results.json` and `.tmp/baseline/`.

| Action | Final actual result | Scope/classification |
| --- | --- | --- |
| up; migrate; repeat migrate; verify | PASS | Full16 history; repeat no pending;54 indexes/103 constraints/26 RLS tables, anon/authenticated denied all tables, verifier rolled back |
| unit | **626 PASS /0 FAIL /170 SKIP** | New55 unit cases (DTO/projection/retry36 + service19) collected;165 PG opt-in cases run separately in integration, plus5 archived coupon SKIP |
| integration | **165 PASS /0 FAIL /5 archived SKIP** | New buyer28 + preserved137 PG cases. Full16 fixture history, C1/C3 crypto/evidence/RLS and PR-2A/2B/legacy discounts/multi-seller compatibility. Repeated165 PASS after sandbox recovery |
| e2e | **27 PASS /0 FAIL /0 SKIP** | Existing19 + buyer8; real login JWT/sessions, DB state, no-store/private boundaries, strict cancel body and production404. Repeated after recovery |
| browser | **12 PASS /0 FAIL /0 SKIP** | Full actual auth/API/PostgreSQL including AUTH-TRIAGE-02 password change, L1/L2 and existing commerce; new B routes not mounted here |
| release | **74 PASS /0 FAIL /5 archived SKIP** |79 collected; no Chat/Coupon active flow, historical discount rendering/admin/seller/buyer privacy/cache regressions |
| privacy-ui; support-ui; safety | **12 PASS;3 PASS;7 PASS**, no FAIL/SKIP | Synthetic session/cache/street cleanup, configured Gmail support CTA, unsafe target/provider/marker guards |
| lint-backend; type-backend; build-backend | PASS | Lint0 errors/8 pre-existing warnings; current application and all test typings compiled |
| lint-frontend; type-frontend; build-frontend | PASS | No FE source change; existing large-chunk build warning retained |
| validate; drift | PASS | Prisma valid; no schema difference |
| generate | NOT RUN /not required | Schema/client unchanged; installed generated client exercised by all SQL/type/build tests, no regeneration needed for this code-only PR |
| down | PASS | Dedicated test container/network removed by runner; no production target |

### 21.5 Preservation, verification and remaining gates

No migration required/created: all16 historical SQL files, schema and crypto/consent foundation retained byte-for-byte. No changes to legacy Order/Item financial/status defaults, addressSnapshot, discount/coupon history, stock guards, free flow, Auth/L1/L2/frontend or production configs. Before/after hashes + scope/docs UTF-8/links/whitespace checks recorded in `.tmp/pr2c2/verification.json`; baseline1–20 original byte prefix preserved. Repo-wide git diff --check flags pre-existing whitespace in unrelated mock checkout file; unchanged hash and scoped check distinguish it from this PR (not silently fixed).

**PR-2C.2 COMPLETE authorized working tree/guarded sandbox only.** Rollback unregisters isolated test module; production app has no new routes/writes to disable, no schema downgrade/backfill/drop/key deletion. Fixture cleanup guarded owned schema only; no historical production purge. No commercial quote/confirmation/seller action/accept/Order allocation/contact binding/API/UI/7-day/case/scheduler/cart ABA/live checkout/retention/operational keys/publication implemented.

**Gate1B NOT COMPLETE; PR-3A BLOCKED; Production NO-GO.** DR-A11/A12/A13, exact v1 copies, C1/3C.1/AUTH-TRIAGE-02/L1/L2 COMPLETE unchanged. D-PV01–04 PENDING outside scoped street choice; CONSENT-01 synthetic buyer capture tested but overall capture/commercial binding/publication/basis PENDING/NOT LIVE; PRIVACY-01 PENDING; SUPPORT-01 verification PENDING; CONTRACT-01 activation BLOCKED. No commit/push/merge/deploy/next PR. Legal/privacy/support/provider/key/backup/access sign-offs remain activation requirements, not inferred from sandbox PASS.

## 22. PR-3A.1 — Seller quote, buyer confirmation và consent withdrawal (13/10/2026)

**COMPLETE trong authorized working tree + guarded PostgreSQL sandbox**, theo owner DR-T09; không production activation. PR-2C.2/3C.1/AUTH-TRIAGE-02/Privacy-L1/L2 COMPLETE giữ nguyên. Toàn bộ mục1–21 giữ byte prefix trước lượt này; không đổi historical FAIL/SKIP.

### 22.1 Source, API và giới hạn

New `purchase-quotes.dto.ts`, `purchase-quotes.service.ts`, `purchase-quotes.spec.ts`, `seller-purchase-requests.controller.ts`; mở rộng buyer controller và isolated test module. New PG/HTTP suites được runner collect (32/7 cases), fixture shared, helper Serializable dùng chung. PrivateContactStore chỉ thêm optional **internal server-reserved event ID** để quote fingerprint/event bind atomically; không caller-controlled ID. C2 stage/create và quote paths thêm owned Address SHARE để bảo đảm freshness. Không application frontend, production AppModule/config, schema,16 SQL migrations, crypto/policy exact copy, dependency hoặc legacy lifecycle changes.

Routes JWT thực trong isolated app:

- Seller GET `/api/seller/purchase-requests`, GET `/:id`, POST `/:id/reject`, POST `/:id/quote`.
- Buyer POST `/api/purchase-requests/:id/confirm`, POST `/:id/delivery-selection`; GET own detail thêm commercial allowlist.
- POST `/api/purchase-requests/:id/withdraw-consent`: đúng participant rút CONTACT của mình, chỉ buyer rút CONFIRMATION; không role bypass. Không arbitrary predecessor/actor/time/digest input.

Mutations200, foreign/missing404 indistinguishable, stale/terminal409, invalid strict input400, unpublished grants503; no-store cả denied/errors. Production-shaped application kiểm404, không env flag mở runtime. DTO/response đầy đủ tại backend docs/API.md và spec§12.10.

Quote giữ buyer quantity/server creation price; current price hoặc productName khác snapshot409 new intent. Integer-safe subtotal=unitPrice×quantity, discount0,total=subtotal+shippingFee, không default30k/coupon/frontend money authority. MANUAL_CARRIER cần address-required, collectorCARRIER và declared COD support=true; SELLER_DELIVERY collectorSELLER, false address-required là meeting. Declaration không PAID/carrier proof.

Material quote/opaque selections/consent refs làm revision/fingerprint đổi và clear confirmation; unchanged valid quote/confirmation replay không duplicate evidence/revision hoặc renew48h. Fingerprint không raw phone/street. Buyer contact replacement phải immutable version cao hơn, renewed SELF consent, seller re-quote consent rồi buyer reconfirm; sau complete quote không tự đổi delivery mode. Seller contact change/withdraw làm confirmation vô hiệu. Append-only BUYER_REQUEST/SELLER_HANDOVER/BUYER_CONFIRMATION/WITHDRAWAL, exact approved policy version/digest; confirmedAt dùng exact server event clock. Current buyer consent chọn highest selection version, không fallback stale withdrawn contact.

Withdrawal không tự cancel Request/delete selection/restock. Repeated same-current withdrawal replay unchanged. Existing SQL16 chỉ nhận evidence trên unexpired PENDING; terminal/post-expiry privacy handling vẫn deferred reviewed support. Generic seller/buyer commercial responses không contact, Address/selection/event/envelope/key entities. No contact endpoint/UI hoặc full consent events returned.

### 22.2 Transactions và concurrency evidence

Ordered sorted Users SHARE → Category SHARE → Listing UPDATE → Request UPDATE → sorted owned Address SHARE → input own selection UPDATE → claim/evidence. Re-read eligibility, fresh UTC database clock sau waits; bounded3 Serializable retries chỉ P2034/P2010 underlying40001. Expired action commit CAS EXPIRED rồi trả409; không stock release. Không network/provider calls trong tx. C2 cancel không lấy Listing sau Request lock.

**Verified root cause/fix:** forced Address writer giữ buyer User UPDATE rồi sửa Address.phone trong independent PG transaction. Blocker PID được chứng minh bằng `pg_blocking_pids`; User SHARE wait một mình không refresh snapshot của Address trong Serializable. Test trước patch cho confirmation sai thành công: integration-attempt35 **196 PASS/1 FAIL/5 archived SKIP**. Owned Address FOR SHARE buộc serialization retry sau changed row; retry revalidates frozen selection so mismatched current Address409. Không sửa assertion hoặc timeout để pass.

PG32 positive/negative cases: atomic quote+consent/confirmation, unchanged replay, fee/contact revision, withdrawal/reaffirmation, ownership, event-write rollback, no orphan claim, carrier/address/mode, terminal/expiry, quote-vs-quote/confirm/cancel/reject, confirm-vs-withdraw/replacement. Six actual blocker-PID scenarios price/hide/type/seller suspension/Address/expiry revalidate final state. Concurrent losing CAS intent được reconcile bằng fresh version rõ ràng; không gọi Promise.all là proof của forced wait. Future acceptance preconditions read-only helper từ chối withdrawn confirmation, **không** chứng minh stock1 accept/exactly-one Order/Item/authorization/allocation; thuộc PR-3A.2.

Trong foundation actions, database assertions chứng minh stock/status/cart/Orders/OrderItems/committed ContactBinding không đổi. Không Scheduler, final ACCEPT, fulfillment/case/return/7-day enforcement hoặc retention runtime tests được claim PASS.

### 22.3 Intermediate failures và môi trường

- type-backend-attempt35 exit2: hai fixture casts incomplete PurchaseRequest. Sửa thành typed complete fixture; final typecheck PASS, không suppress TS.
- integration-attempt34 PASS197/5 nhưng Address scenario ban đầu chưa kiểm actual Address mutation; không dùng attempt đó làm bằng chứng fix freshness. Actual writer test ở attempt35 FAIL196/1/5; patch Address locking, attempt36 và final37 PASS197/5.
- New test helper class-typed spread gây lint warnings ở attempt29; sửa typed literal fixtures, final lint30 còn đúng8 existing warnings/0errors. Không thay rule/assertion/skip.
- safety-attempt15 **6 PASS/1 FAIL** identity check không kết nối được sandbox. `up-attempt24` exit1 xác nhận Docker daemon pipe unavailable; không bypass guard. Khởi động installed Docker Desktop (không config change), up25 PASS, replay16/repeat migration29–30, verifier24 PASS, safety16 **7 PASS**. Nguồn daemon dừng chưa xác minh; không coi là business/auth regression. Không unsafe target mutation.
- Browser process tool session mất handle sau user continue; durable runner result/browser-attempt29 exit0 và log12 PASS là bằng chứng, không suy PASS từ interrupted handle. Failed attempts còn lưu local ignored `.tmp/baseline`, không upload trace/secrets.

### 22.4 Commands và kết quả thực

Mọi action dưới đây chạy bằng `node mamihub_back-end/test/sandbox.mjs <action>`; heavy database/browser runs tuần tự. Synthetic records/keys + provider/network mocks; không real SMTP/AI/Cloudinary/Supabase production. Final logs ở `.tmp/baseline/`; summary/preservation ở `.tmp/pr3a1/`.

| Action | Final result | Evidence |
| --- | --- | --- |
| up/migrate/repeat migrate | PASS | up25, migrate29 full16, migrate30 no pending; initial up23/migrate27–28 cũng PASS |
| verify | PASS | verify24:54 indexes,103 constraints,26 RLS tables,no public policies; anon/authenticated local roles denied; checksums/catalog/behavior, fixture rollback |
| integration | **197 PASS /0 FAIL /5 archived SKIP** | integration37,10 collected suites; new32 + existing165, full16 SQL history |
| e2e | **34 PASS /0 FAIL /0 SKIP** | e2e26,3 suites, new7+existing27; real JWT+PG+production404+no-store/PII inspections |
| unit | **659 PASS /0 FAIL /202 SKIP** | unit29, new33;197 opt-in PG tests not enabled in unit action +5 archived coupon. Không gọi202 PASS |
| browser actual API/PG | **12 PASS /0 FAIL /0 SKIP** | browser29, password-change/AB/auth/legacy/privacy journeys; không new public quote UI |
| release | **74 PASS /0 FAIL /5 archived SKIP** | release20, no-Chat/no-Coupon/legacy UI/cache regression |
| privacy-ui | **12 PASS /0 FAIL /0 SKIP** | privacy-ui8 |
| support-ui | **3 PASS /0 FAIL /0 SKIP** | support-ui5; synthetic mailbox only |
| safety | **7 PASS /0 FAIL /0 SKIP final** | safety16 after daemon recovery; safety15 failure preserved |
| lint/type/build backend | PASS | lint30(8 existing warnings/0 errors),type39,build19 |
| lint/type/build frontend | PASS | lint20,type18,build18; existing bundle>500k warning, no source change |
| validate/drift | PASS | validate9 schema valid,drift13 no difference |
| generate | NOT RUN /not needed | No schema/client change; existing generated client exercised |
| down | PASS | down22 dedicated test container/network removed; no production action |

No real sender/receiving/key recovery/provider/legal/privacy publication verified. Unit skipped SQL cases executed separately under integration action. Archived coupon skips unchanged.

### 22.5 Preservation, rollback và gate

Before/after hashes:16 migrations/schema/crypto/exact consent copies/FE/Auth/AppModule/legacy Order/Listing/Exchange/Privacy-L1/L2/dependencies/production config unchanged; no deleted file. Only quoted source/test/docs scope changed; no migration added. Baseline1–21 exact byte prefix preserved. UTF-8/replacement/link/scope whitespace checks PASS. Repo-wide `git diff --check` still flags pre-existing unrelated FE mock checkout whitespace; that file hash unchanged, scoped check PASS, không âm thầm sửa.

Rollback remove isolated registrations/quote layer; no production new routes to disable, no SQL downgrade/backfill/evidence purge, no key deletion. Internal read-only confirmationEvidence is a dependency for future acceptance, not stock allocation or authorization capability. PR-3A.2 cần riêng owner scope, locked current Address/eligibility/consent/time + atomic Order/Item/stock/ACCEPTED/binding and replay/concurrency tests.

**PR-3A.1 COMPLETE sandbox scope; PR-3A.2 BLOCKED/unassigned.** Gate1B NOT COMPLETE; D-PV01–04 PENDING ngoài scoped approvals; CONSENT-01 activation/publication PENDING, PRIVACY-01 PENDING, SUPPORT-01 verification PENDING, CONTRACT-01 activation BLOCKED; Production NO-GO. Không live policy/contact/7-day/key operations/support/retention/checkout cutover; không commit/push/merge/deploy hoặc tự làm PR kế tiếp.


## 23. PR-3A.2 ? Atomic Seller Acceptance, parallel sprint (13/10/2026)

**COMPLETE trong authorized local working tree + guarded PostgreSQL sandbox only**, owner task DR-T10. Gate1B NOT COMPLETE; no production activation. Sections1?22 and historical FAIL/SKIP retained; no commit/push/merge/deploy/next PR.

### 23.1 Actual three-agent work and file ownership

Exactly3 subagents spawned concurrently; no child agents. `transaction_architect` read-only reviewed request/quote/legacy financial and lock semantics, identified explicit PREPARING, ordered locks, Address freshness, replay and no existing Order mutation lock. `consent_security` read-only reviewed latest SELF/handover/confirmation evidence, withdrawals, Address/envelope privacy and required origin guard. Neither edited files or mutated database. `postgres_qa` wrote only new `test/purchase-acceptance-postgres.integration.spec.ts` and `test/purchase-acceptance.e2e-spec.ts` after Main supplied DTO/constructor/response contract; final32 PG +7 HTTP cases. QA performed static TypeScript preparation (two projection-field errors corrected; no sandbox/database execution); Main owns all guarded runs and final compilation gates. Main shared database and heavy regression actions were sequential.

Main added `purchase-acceptance.dto.ts`, `purchase-acceptance.service.ts`, `purchase-acceptance.spec.ts`; integrated seller controller and guarded sandbox provider/runner, added one origin-denial line in `OrdersService.lockedOrder`, updated API/spec/decision/open-gate/roadmap/baseline docs. No other business refactor, dependency or frontend change.

### 23.2 Writer, concurrency, exactly-one and privacy proofs

JWT/session isolated POST `/api/seller/purchase-requests/:id/accept`,200; strict `{expectedVersion,expectedQuoteRevision,expectedQuoteFingerprint}`, no query/actor/status/price/quantity override. Nonowner/missing404 identical; ADMIN no bypass. Success/errors no-store. Production-shaped AppModule route404.

Serializable bounded3 known-conflict helper; sorted participant Users SHARE ? Category SHARE ? Listing UPDATE ? PurchaseRequest UPDATE ? owned Address SHARE ? sorted immutable selections/evidence SHARE. Complete eligibility/commitment/quote/confirmation/evidence/SELF/digest/selection ownership and both encrypted payloads checked; owned Address name/phone/street/instructions/coarse area/mode revalidated. Fresh UTC DB clock after waits. Stock CAS includes current expected available stock and stock>=quantity. Zero stock RESERVED, competitors stay PENDING. Exactly one PREPARING Order + PREPARING item, original quantity/unit-price/name/image, confirmed shipping, backend total, discount0/coupons null, COD not payment receipt. Meeting Address null; snapshot contains only coarse delivery/collection terms. ACCEPTED/resolvedAt and mandatory Binding share commit; all lifecycle clocks initially NULL.

PG32 verifies all16 requested scenarios plus private key failure and corrupt replay. Stock1 two buyers yields one winner/one pending/one item; mixed quantities stock2 allocate exactly2 units without oversell. Same-request concurrent accept and lost-response replay return original unique Order without second decrement/evidence/binding. Replay handles stale valid preconditions, hidden Listing, exhausted stock and passed pending deadline; missing Order or missing Binding fails closed without repair. Independent PostgreSQL blockers prove actual `pg_blocking_pids` holder PID before release in14 cases: price/hide/type/stock, buyer/seller suspension, category hide, Address change, expiry, quote, confirmation, buyer/seller withdrawal and cancel. Final database state checked after each race. The expired locked request becomes EXPIRED/409 without allocation.

Failure injection before binding and after binding proves inventory/Order/item/request/binding rollback. Independent connections see no uncommitted financial/binding records. Deferred-COMMIT test proves binding insertion returned successfully, then an accepted CHECK-valid confirmation-clock mismatch fails the deferred trigger at commit; all allocation rolls back. Missing and wrong synthetic keys503 with no allocation. Exactly-one resource is checked in SQL final counts and HTTP; uniqueness alone is not claimed as proof of single-item or stock rules.

HTTP7 real JWT checks ownership/non-enumeration/strict DTO/no-store/privacy/current suspended session/replay/production404, plus linked legacy cancellation/inspection/SHIP denial before writes. No contact/envelope/key/raw evidence/User/Address returned; no contact API/UI or real email/provider call. Full legacy PG/browser/release regressions preserve historical multi-seller/discount financial/address snapshots and independent free flow. Model B Orders cannot enter unsupported legacy fulfillment/support mutations.

### 23.3 Intermediate failures retained and actual correction

| Attempt | Actual result | Correction / limitation |
| --- | --- | --- |
| integration38 | 220 PASS /7 FAIL /5 archived SKIP | Stock1 assertion mapped winner by unordered rows[0] instead of accepted request ID; immediate duplicate-consent shape CHECK was incorrectly used as deferred failure fixture; initial replay aging violated temporal CHECK; incomplete item projection fields and missing legacy AddressId also required fixture correction. Final fixtures preserve original assertions and actual deferred insert/commit distinction |
| integration38 buyer/seller raw withdrawal cases | Two acceptance successes where deny expected; included in7 FAIL above | Fixtures appended WITHDRAWAL in a default ReadCommitted transaction without atomically changing request version/confirmation. This bypassed the supported writer protocol and Serializable snapshot stayed unchanged. Correct fixtures append event + version increment + confirmation invalidation together, matching `PurchaseQuotesService.withdraw`; deny/final-state/blocker assertions unchanged. No claim that SQL16 protects arbitrary privileged raw parent/event edits. Every future writer must use ordered locks, Serializable/CAS and atomic evidence invalidation; no ordinary/public raw writer exists |
| integration39 | 228 PASS /1 FAIL /5 archived SKIP | Historical discount fixture total205000 violated unchanged legacy CHECK total=subtotal+shipping. Correct to230000 with subtotal200000/shipping30000 and keep discount25000 plus exact full-object preservation assertion. No schema/default/history/business change |
| unit30 | 680 PASS /232 SKIP | Initial30 new PG cases opt-in skipped here; superseded by final32 PG collection in unit31, not relabeled as PASS |

No increased timeouts, added arbitrary transaction/test retries, removed assertions, new skips or old migration changes. Polling waits synchronize on an actual blocker graph; only known serialization errors use existing max3 retry. Previous sections19?22 failures (including resolved AUTH-TRIAGE-02 browser failure) remain historical. Existing5 archived coupon skips remain skips.

### 23.4 Commands and final actual results

All shared DB/regression actions: `node mamihub_back-end/test/sandbox.mjs <action>`. Dedicated localhost disposable database, identity marker/catalog/checksums and blocked real provider/SMTP targets. Immutable per-attempt redacted logs in `.tmp/baseline/`; current task slice/preservation in `.tmp/pr3a2/`.

| Action | Final PASS / FAIL / SKIP | Evidence |
| --- | --- | --- |
| up; migrate; repeat migrate; verify | PASS | up26,migrate31?32,verify25:full16,54 indexes,103 constraints,26 RLS tables,no public policies; anon/authenticated denied; fixtures rolled back |
| unit | **680 /0 /234** | unit31:229 PG opt-in cases executed separately +5 archived;21 new strict authority-boundary tests |
| integration | **229 /0 /5 archived** | integration40:11 suites,32 new +197 existing, actual full16 fixture history |
| HTTP E2E | **41 /0 /0** | e2e27:7 new +34 existing, real JWT/DB/projections |
| browser actual API/PG | **12 /0 /0** | browser30:full auth/legacy/privacy journeys; Model B production API/UI remains unmounted |
| release | **74 /0 /5 archived** | release21:79 collected; no active Chat/Coupon, history/L1/L2/auth preserved |
| privacy-ui; support-ui; safety | **12 /0 /0;3 /0 /0;7 /0 /0** | privacy-ui9,support-ui6,safety17 |
| lint/type/build backend | PASS | lint31:8 existing warnings/0 errors,type41,build20 |
| lint/type/build frontend | PASS | lint21,type19,build19; existing bundle>500k warning retained |
| Prisma validate; drift | PASS | validate10,drift14:no difference detected |
| generate | NOT RUN /not needed | Schema/client unchanged; actual generated client exercised by type/build/SQL |
| down | PASS | down23:test container and network removed |

### 23.5 Preservation, rollback and open production gates

No migration/schema blocker. Existing16 migration files and schema unchanged; no new migration/client generation. SHA256 comparison with prior sprint preservation manifest confirms508 protected files unchanged, including frontend, all migrations/schema, AGENTS, deployment configs, AppModule, crypto and exact consent copies. Existing Order change is only linked-origin guard; unrelated legacy tests/flows untouched. Baseline1?22 byte prefix retained. Documentation UTF-8/link/whitespace checks recorded locally; Git diff check PASS (line-ending notices only).

Rollback unregister isolated acceptance provider/route/runner collection; no production new writer to disable, no SQL downgrade/backfill/history repair/evidence purge/key deletion. This PR does not implement PR-3C.2 contact API/UI, PR-3A.3 scheduler, PR-3A.4 cart revision, PR-3D support/returns, frontend cutover, retention purge, real rotation or production deployment. Existing legacy origin denial should remain until separately reviewed Model B lifecycle exists.

**PR-3A.2 COMPLETE scoped working tree/synthetic sandbox.** Gate1B NOT COMPLETE; CONSENT-01 publication PENDING/NOT LIVE; PRIVACY-01 PENDING; SUPPORT-01 verification PENDING; CONTRACT-01 activation BLOCKED; Production NO-GO. Sandbox PASS does not verify legal/privacy/publication/support/provider/key/backup operations. No commit/push/merge/deploy; stop after this task.


## 24. Automatic Model B worktree integration ? 13/10/2026

**MERGE COMPLETE local only**, owner authorized safe scoped commits + no-ff merge of feat/model-b-frontend into feat/model-b-backend. [Full discovery/commit/conflict/source/API/results report](MODEL_B_INTEGRATION_REPORT.md). Initial BE9e1a69d already contained real Antigravity Model B source; FE worktree at checkpointf01634a had none, causing its pathspec failure. Copied20 source/test files with originals preserved; no fake files. Existing broad user commit preserved without resetting/rebasing checkpoint.

New BE harness2e77754, FE07e4dc1, merge9824dd4 (parents2e77754/07e4dc1). Five add/add conflicts reviewed/resolved by hunk; only Mock selection context/preview notices/test changes retained. Buyer confirmation no longer hardcodes another request's selection; current own reference, missing/stale denial and2 regression cases. No production Model B route/API activation, no new public contact capture/read endpoint. Backend src/prisma/16 migrations/Auth/crypto/policy unchanged, PR-3A.2 acceptance/origin guard/baseline23 preserved.

Actual guarded commands: model-b-ui23 PASS (original21 +2), FE type/lint/build PASS, up/full16 migrate/repeat/verify/safety7 PASS, unit680 PASS/234 SKIP, PG229 PASS/5 archived SKIP, HTTP41 PASS, BE lint/type/build PASS (8 existing warnings), browser12 PASS, release74 PASS/5 archived SKIP, privacy-ui12/support-ui3 PASS, Prisma validate/drift PASS, down PASS. All heavy suites sequential. Immutable task slice/logs in .tmp/git-integration and .tmp/baseline.

**Intermediate unit32 retained:679 PASS/1 FAIL/234 SKIP**, unchanged configure-app.spec.ts direct-IP5000ms timeout matching prior history; exact timing cause NOT VERIFIED. Unit workers reduced2?1, full rerun unit33 PASS680, no timeout/retry/skip/assertion change. Existing bundle warning and archived skips retained. Initial frontend whitespace staging check refusal corrected only copied test blank-line whitespace; no assertion removed. Earlier Already up to date merge attempt before FE commit created no merge and does not substitute for actual9824dd4.

Three unrelated untracked public image assets appeared during task; preserved unstaged, not committed. No secrets/env/.tmp/runtime/build artifacts staged. Baseline1?23 byte prefix preserved. Final related documentation/serialized-runner commit recorded separately from the merge. Both source groups retained; no unresolved conflict. All Model B screens still MOCK/PREVIEW/unmounted; staging and live API transport remain separate activation work.

**Production NO-GO; Gate1B NOT COMPLETE.** CONSENT-01 publication/PRIVACY-01/SUPPORT-01 verification PENDING; CONTRACT-01 activation BLOCKED. No push/deployment/PR-3A.3/PR-3C.2 or subsequent PR.
