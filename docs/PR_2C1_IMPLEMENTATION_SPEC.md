# PR-2C.1 — PurchaseRequest schema implementation spec

**Current PR-2C.2 supersession13/10/2026:** owner DR-T08 cho phép isolated buyer API và synthetic capture trên sandbox; source/contract tại §12.9, evidence baseline21. “Chưa API/writer” và C2 BLOCKED trong các review trước giữ lịch sử, không status source hiện tại. Production routes vẫn không mount; full1B NOT COMPLETE, PR-3A BLOCKED, Production NO-GO.

**SELF_ONLY contract update11/10/2026 — DR-A12:** recipient SELF_ONLY +3 exact copies/content identifier `mamihub-transaction-contact-v1` OWNER APPROVED, **NOT LIVE/NOT IMPLEMENTED**; current spec in [open decisions3](1B_OPEN_DECISIONS.md) and [registry2c](PRODUCT_DECISIONS.md). THIRD_PARTY deferred/out of MVP, no mandatory third-party approval for SELF_ONLY. Pre-DR-A12 statements “exact copy/version pending” superseded về product/content choices; capture/notice/publication/basis/private/storage/support vẫn pending. **PR-2C.1 COMPLETE/core15/33 tests unchanged; full1B NOT COMPLETE; PR-2C.2/3A BLOCKED; Production NO-GO.** Recipient policy không cần đổi schema để ghi quyết định này; no migration/generate/runtime/tests task này.

**Current implementation supersession 11/10/2026 — DR-T06 APPROVED limited core exception.** Owner direct “Authorized PR-2C.1 Core Schema Only” cho phép working tree và guarded PostgreSQL sandbox, không full Gate 1B/activation unlock. Core source + migration `202610110001_purchase_request_core` hiện đã được triển khai; API/private storage/contact UI/case module chưa có. Các mục review/proposal bên dưới giữ design rationale và lịch sử trước authorization; actual tests/status ở [baseline mục 15](BASELINE_TEST_REPORT.md) và [roadmap](PRODUCTION_FIX_PLAN.md).

Implementation differences/refinements so với snippet mục 3:
- `createdAt` dùng DB-generated UTC expression `timezone('UTC'::text, CURRENT_TIMESTAMP)`; `expiresAt` default cùng expression + 48 hours. Prisma `@default(now())` có thể cấp application timestamp, không dùng với DB-derived expiry vì exact TTL CHECK. Explicit overrides của future writer vẫn phải lấy một server clock, paired milliseconds; DB shape không chứng minh clock của caller. Không expiry processor/API trong PR này.
- Nullable `Order.address` ghi rõ `onDelete: Restrict`, giữ FK legacy; không để Prisma suy nullable relation thành SetNull. `Order.addressSnapshot` vẫn required Json; global status defaults PROCESSING giữ nguyên, future B writer vẫn explicit PREPARING cả Order/item.
- Collection terms CHECK allowlist đúng 4 keys đã review; bool phải JSON boolean, seller collector SELLER, carrier collector CARRIER + true declaration; không raw contact/arbitrary JSON. Meeting mapping SELLER_DELIVERY + false, không enum thứ ba. Buyer-confirmed full-address quote cần Address reference; seller proposal chưa confirm có thể chờ Address.
- Schema suite ở `BE/test/purchase-request-postgres.integration.spec.ts`, đăng ký explicit runner. Test-only migration fixture có optional beforeMigration hook để seed synthetic legacy rows giữa migration 14 và 15, xác minh upgrade không rewrite history. Không widening target/schema guards.
- Nullable Address contract compatibility: BE OpenAPI addressId và FE Order.addressId nullable; existing serializer đã preserve null và required addressSnapshot, thêm tests không fabricate contact. Đây chưa là complete frontend pickup rendering/activation contract.

Full **Gate 1B NOT COMPLETE; CONTRACT-01 activation BLOCKED; PR-2C.2/3A BLOCKED; Production NO-GO**. Chỉ core prerequisite được owner cho ngoại lệ; không tự triển khai bước tiếp theo.

Review **11/10/2026**, source working tree sau PR-2A/2B. **SPEC ONLY / IMPLEMENTATION BLOCKED**: [decision registry](PRODUCT_DECISIONS.md), [1B review/blockers](1B_OPEN_DECISIONS.md), [roadmap](PRODUCTION_FIX_PLAN.md). Owner approved11 business records, nhưng exact consent/public privacy/retention/support operations chưa verified. Full1B prerequisite giữ nguyên; không schema/client/SQL generation hoặc DB operation ở task này.

**Contact Handover update11/10:** DR-A11 **APPROVED UX** theo owner direct instruction, final accepted+Order commit participant detail contact/call-copy. Mục11 thêm dedicated contact API/serializer/UI/capture/activation contract **PROPOSED, NOT IMPLEMENTED**; consent/privacy/support không auto approve. Core static design review PASS candidate, **overall CONTRACT-01 BLOCKED** phụ thuộc exact consent/private storage/case/legacy contract và execution evidence. No scoped gate mở.

## 1. Scope và current evidence

PR được giao sau gate: schema core, forward migration, generated client và guarded PostgreSQL schema/compatibility tests. Không controller/module/API/frontend, không new request traffic, không business allocation/stock updates, không private purge/case module hoặc legacy backfill.

| Source hiện tại | Hệ quả review |
| --- | --- |
| BE prisma/schema.prisma:186,277,286,314,406,423,437 | Listing/CartItem/Address/Order/OrderItem/ExchangeRequest/Report có thật; chưa PurchaseRequest, delivery enum, consent hoặc support case. User không có phone scalar hiện tại |
| Order.addressId:String + Address relation required; addressSnapshot:Json required | Hẹn trực tiếp không phải tạo fake home Address. Cần nullable addressId expansion + origin-aware readers trước new Orders |
| Order/OrderItem status default PROCESSING, OrderItem.sellerId scalar không FK | New Model B writer phải explicit PREPARING **cả Order và item**; FK trên request không sửa legacy item/history |
| CartItem chỉ compound PK userId/productId,quantity; CartService.put upsert quantity | Chưa revision/ABA protection. Future PR-3A.4 cần opaque revision rotate mỗi write/recreate + CAS clear; không claim quantity-only đủ approved version contract |
| ListingsService:53–121 | PR-2A stock/expectedStock/CAS/Serializable, nonterminal item/open exchange guards. Future request relation guard là extension sau schema, không vô hiệu guards cũ |
| ExchangeService:18–67; AdminService:58–73 | PR-2B free type/stock-CAS/known conflicts; hide không auto reject. New free recovery là separate approved workflow, chưa code |
| OrdersService:21–42,66–132; order-lifecycle.ts | Existing create/lockedOrder/releaseStock/status actions là legacy. REJECT/RECEIVE_RETURN không có new reason/resellable/case contract; không reuse mù cho linked B Orders |
| CouponsService:17–23 serializable() | Existing helper retry P2034 tối đa3 lần, không retry mọi error. Source helper name/location không có nghĩa bật coupon; extraction rộng không cần cho PR này |
| Initial SQL:341,374–379; migrations030003/080004 | Old Order FK/CHECK totals, qty1–99, nonnegative stock, exchange partial uniques và RLS là history phải giữ. Chưa index OrderItem(productId,status) riêng |

14 migrations hiện có từ202610030001_initial đến202610080004_order_item_lifecycle; generator prisma-client output src/generated/prisma, runtime PrismaPg adapter schema configured. Baseline14:70 PG PASS/5 archived SKIP,516 unit PASS/75 DB opt-in/archived SKIP,18 HTTP,10 API browser,64 release/5 skips. **Không chạy lại; không evidence Model B runtime.**

## 2. Delivery mapping và schema boundary

Technical recommendation: chỉ2 giá trị mới `SELLER_DELIVERY`, `MANUAL_CARRIER`, tên enum là technical proposal. Theo approved1B-03, hẹn trực tiếp là **seller trực tiếp bàn giao** trong SELLER_DELIVERY, không third delivery method. Dùng `requiresDeliveryAddress` trong confirmed quote: true khi giao tới địa chỉ, false khi hẹn trực tiếp. MANUAL_CARRIER MVP yêu cầu true; không thêm carrier pickup/payment integration. Buyer confirm mode/coarse meeting area cùng quote. Seller trực tiếp thu tiền khi hẹn; shippingFee có thể0 nhưng phải explicit confirmed, không default.

Mapping này không thay quyền/chi phí approved; cần acceptance trong technical contract review, không tạo enum PICKUP thứ ba. Không dùng false để bỏ required recipientName/phone/consent hoặc cho carrier thiếu address. Exact public wording còn blocker CONSENT-01.

Recommended PR-2C.1 core **không lưu phone/street/coordinates/consent wording/private JSON**. Private contact snapshot/consent/case schema tách ở reviewed forward PR-3C/3D trước accept activation. Request có private owned Address reference nullable; serializer future tuyệt đối không expose reference cho pending seller. Đây là core-boundary recommendation, **không scoped gate unlock**.

## 3. Prisma proposal — chưa tồn tại trong source

```prisma
enum PurchaseRequestStatus {
  PENDING
  ACCEPTED
  REJECTED
  CANCELLED
  EXPIRED
}

enum PurchaseDeliveryMethod {
  SELLER_DELIVERY
  MANUAL_CARRIER
}

model PurchaseRequest {
  id                     String @id @default(uuid())
  buyerId                String
  buyer                  User @relation("PurchaseRequestBuyer", fields: [buyerId], references: [id], onDelete: Restrict)
  sellerId               String
  seller                 User @relation("PurchaseRequestSeller", fields: [sellerId], references: [id], onDelete: Restrict)
  listingId              String
  listing                Listing @relation(fields: [listingId], references: [id], onDelete: Restrict)
  quantity               Int
  status                 PurchaseRequestStatus @default(PENDING)
  createdAt              DateTime @default(now())
  updatedAt              DateTime @updatedAt
  expiresAt              DateTime
  resolvedAt             DateTime?
  resolutionReason       String? @db.VarChar(500)
  version                Int @default(1)
  requestKey             String @db.VarChar(128)
  creationFingerprint    String @db.VarChar(64)
  unitPrice              Int
  productName            String
  image                  String @default("")
  quoteRevision          Int @default(0)
  quoteFingerprint       String? @db.VarChar(64)
  buyerConfirmedRevision Int?
  confirmedAt            DateTime?
  deliveryMethod         PurchaseDeliveryMethod?
  requiresDeliveryAddress Boolean?
  shippingFee            Int?
  collectionTerms        Json? @db.JsonB
  deliveryProvinceCode   String?
  deliveryWardCode       String?
  deliveryAddressId      String?
  deliveryAddress        Address? @relation("PurchaseRequestDeliveryAddress", fields: [deliveryAddressId], references: [id], onDelete: Restrict)
  order                  Order? @relation("PurchaseRequestOrder")

  @@unique([buyerId, requestKey])
  @@index([buyerId, createdAt, id])
  @@index([sellerId, status, createdAt, id])
  @@index([listingId, status])
  @@index([status, expiresAt, id])
}
```

Các inverse fields dự kiến: User.purchaseRequestsAsBuyer @relation("PurchaseRequestBuyer"), User.purchaseRequestsAsSeller @relation("PurchaseRequestSeller"), Listing.purchaseRequests, Address.purchaseRequests @relation("PurchaseRequestDeliveryAddress"). Order thêm `purchaseRequestId String? @unique` + `purchaseRequest PurchaseRequest? @relation("PurchaseRequestOrder", fields:[purchaseRequestId], references:[id], onDelete:Restrict)`; không thêm request.orderId duplicate source of truth. Các names/inverses cần Prisma validation sau khi task implementation được giao, snippet **chưa validated/generated**.

Order.addressId và address relation đổi nullable (preserve FK Restrict); giữ addressSnapshot Json required cho legacy compatibility. Thêm SQL `purchaseRequestId IS NOT NULL OR addressId IS NOT NULL`: legacy null-link vẫn required valid Address; linked B pickup có thể null, không fake address row. New pickup addressSnapshot là minimal non-PII/coarse handover object, new origin-aware private serializer lấy contact từ approved private storage; không full private JSON vào financial/history row. Exact response cho nullable address nằmPR-3C/3A.4, trước new writes. Nếu reviewer muốn defer nullability sang3C, ghi quyết định boundary explicitly; **không** dùng required address/fake values để bypass.

Không PurchaseRequestItem/group parent, price engine, coupon fields, quantity editing/partial returns, FK seller backfill trên OrderItem hoặc change existing status default. Reuse Order.shipping, subtotal,total,discountAmount=0; no new Order subtotal copy trên request. Creation fingerprint hash canonical initial intent (listing/qty/owned delivery input/coarse area/cart reference khi dùng), không FE price/total/current quote; stable replay trước mutable Listing check. quoteFingerprint hash latest material Listing/price/qty/delivery/collection/contact-consent **references/revisions**, không clear PII; private consent storage vẫn deferred.

collectionTerms allowlist do backend derive: collector SELLER hoặc CARRIER, sellerAdvancesShipping=true, buyerPaysConfirmedTotal=true, carrierCodSupportedDeclared cho carrier. Chỉ declaration, không paid/remit status/proof. Không cho frontend arbitrary JSON; no phone/street/email/reference receipt trong core quote JSON. New quote version0 chưa negotiated, fee/method/collection null; version≥1 complete explicit method/fee/collector. Changed quote may retain old buyerConfirmedRevision<quoteRevision để UI thấy cần confirm; ACCEPTED đòi equality.

## 4. SQL plan forward-only — mô tả, không migration thực

1. Generate/create migration **chỉ sau full gate và task riêng**, trên sandbox guarded. Review diff: new2 enums/table/FKs/indexes/RLS, nullable unique Order link, Order address nullability + legacy address check. No DROP/truncate/update history. Migration ID timestamp mới thực tế, không invent applied migration hoặc sửa14 files cũ.
2. FK request buyer/seller→User, listing→Listing, nullable deliveryAddress→Address và Order→request: ON DELETE RESTRICT, current ON UPDATE CASCADE convention. Không cascade xóa history/keys. sellerId derive từ Listing; FK User không chứng minh seller sở hữu Listing hoặc buyer sở hữu Address: **service invariant cần tests**, không fake SQL CHECK cross-table. Không thêm redundant Listing(id,sellerId) unique nếu chưa cần composite ownership FK; buyer≠seller SQL CHECK được.
3. SQL-only partial UNIQUE `PurchaseRequest_one_pending_per_buyer_listing` on(buyerId,listingId) WHERE status='PENDING'. Không Prisma @@unique pair unconditional, không WHERE expiresAt>now(); expired stored PENDING phải CAS EXPIRED trước new intent, same-key replay không tạo slot mới.
4. CHECKs cần đặt tên và giữ verifier expectations:

| CHECK | Predicate/effect cần implement/test |
| --- | --- |
| quantity/self | quantity BETWEEN1 AND99; buyerId<>sellerId |
| time | expiresAt=createdAt+interval'48 hours'; terminal resolvedAt≥createdAt; PENDING resolvedAt NULL; terminal resolvedAt NOT NULL; ACCEPTED resolvedAt<expiresAt; EXPIRED resolvedAt≥expiresAt |
| revision | version≥1; quoteRevision≥0; confirmedRevision NULL hoặc1..quoteRevision; confirmedRevision/confirmedAt cùng null hoặc cùng present; confirmedAt≥createdAt |
| initial/full quote | revision0: method/address-mode/fee/collection/fingerprint null, confirmation null; revision≥1: all quote fields present, valid fingerprint and collection JSON object |
| financial | unitPrice>0; shippingFee NULL hoặc≥0; `unitPrice::bigint * quantity + COALESCE(shippingFee,0) <= 2147483647`; integer arithmetic không overflow trước guard |
| fingerprint/key | canonical SHA256 lowercase64hex; quote hash tương tự khi present; nonblank bounded key8..128; productName không rỗng; reason bounded500/no PII theo service |
| mode | MANUAL_CARRIER⇒requiresDeliveryAddress=true; current confirmed quote hoặc ACCEPTED + full-address mode requires deliveryAddressId; pending unconfirmed seller proposal có thể chờ buyer chọn Address; meeting SELLER_DELIVERY false không đòi home Address |
| accepted | ACCEPTED⇒complete quote + buyerConfirmedRevision=quoteRevision + confirmedAt≤resolvedAt; no request expiry applied to accepted Order |
| legacy address | Order.purchaseRequestId NULL⇒addressId NOT NULL; existing values/snapshots không update |
| new discount | Order.purchaseRequestId NOT NULL⇒couponId/couponCode NULL và discountAmount=0; legacy null-link discounted snapshots không bị hạn chế thêm |

Timestamp precision theo existing DateTime/TIMESTAMP(3). Create writer lấy một UTC server/DB time sau lock, làm tròn milliseconds, explicit cùng createdAt/expiresAt; không để DB transaction-start default now() và app-now khác nhau vi phạm exactTTL. ResolvedAt lấy fresh time **sau waits**. SQL CHECK dùng immutable timestamps stored, không current-clock predicate. Address reference không proof ownership/version/consent; service future kiểm owned input và consent. Buyer chọn/đổi address sau seller propose làm material fingerprint/revision đổi trước confirm, không silent bind address khi accept; không chặn seller proposal chỉ vì private address chưa chọn.

5. RLS enable new table, **không public policies**. Expect anon/authenticated SELECT không đọc rows và INSERT/UPDATE/DELETE bị deny; review actual grants trong schema-only sandbox/provider role rehearsal. Backend dedicated owner/BYPASSRLS hoặc private explicit backend-only policies theo deployment role review; không grant anon/auth write để fix tests. RLS backend-owner bypass không thay NestJS actor authorization. Nếu migration thêm grants/revokes, chỉ new table/backend permissions reviewed, không đổi unrelated grants.
6. Không tự enforce ACCEPTED↔Order existence bằng generic triggers: unique nullable FK chứng minh **at most one Order/request**, không exactly one item/buyer/accepted status/stock allocation. Exactly-one/orderItem/buyer/seller/snapshot/stock transition enforced transactional service và testsPR-3A.2; không coi schema-only PASS chứng minh business concurrency. Terminal snapshot immutability/revision increments cũng không được CHECK đơn lẻ bảo đảm.
7. Index thêm ngoài model chỉ partial unique. Missing productId/status OrderItem index ảnh hưởng active-order gate: đề xuất future measured forward index cùng2C.2 nếu EXPLAIN/fixtures chứng minh, không broad index refactor vào core PR. Tables trống schema-only, không existing-row backfill.

## 5. Privacy/consent/retention schema options

**Recommended:** defer physical private snapshot storage khỏi core PR; future small transaction-bound private table với allowlisted nullable fields, owner/consentPolicyVersion/actor/time/termsRevision, access restriction/case references, retention classification/hold metadata. Không set default retentionDays90 hoặc purgeAt now+90, không accepted claims khi chưa consent contract. Read authorization enforce ordinary7-day limit + narrowly authorized active return/support access dù Order canceled; denied paths không eager return PII. Coarse quote area không private house address.

Alternative nullable private JSON trên Order/request chỉ sau legal/operational review: nguy cơ generic include/orderView/addressSnapshot expose hoặc không thể redact mà phá immutable history. Financial/quote commitment immutable; personal payload có lifetime khác, sau reviewed redaction giữ minimum provenance/snapshot version và financial evidence, không phone trong hash/log/email/UI cache. **90d snapshot/30d backup/7d resolution target chưa approved execution.** Active-case hold, legacy addressSnapshot and backup restore handling còn blocker; không automate destructive retention vàoPR2C.1.

Schema-only không cần case table/cancel log/return outcome ởPR này. Future3D phải model named action/outcome and restock-once marker distinct from Order.status; SOLD return relist qua moderation riêng, không reset DELIVERED/history. New B consumers phải chặn legacy REJECT/RECEIVE_RETURN thiếu approved proof/reason; giữ source legacy behaviour đúng origin.

Consent capture future theo open-decisions3, **mamihub-transaction-contact-v1 OWNER APPROVED content, NOT LIVE/NOT IMPLEMENTED**. SELF_ONLY affirmative declaration từ authenticated buyer, no verified identity/phone claim; THIRD_PARTY rejected/out of MVP. Core fingerprint chỉ opaque private-selection/consent versions + material non-PII terms, không phone/address hoặc dictionary-reversible PII hash. Immutable exact-copy digest khác terms hash: server computes từ known approved content, không caller text/digest. Accepted private payload + valid consent references persist cùng allocation/request/Order commit hoặc fail closed; no asynchronous private save after Order commit. Physical consent/private schema reviewedPR-3C, no core modification.

## 6. Legacy compatibility / rollback matrix

| Context | Contract sau core schema / trước activation |
| --- | --- |
| Existing Orders all statuses/multi-seller | request link NULL, address nguyên, price/fee/discount/item states unchanged; no conversion/TTL/backfill |
| Existing creator | global defaults PROCESSING, fee legacy và no-coupon giữ cho controlled legacy traffic đến reviewed cutover; schema không tự bật B |
| Existing readers sau migration nhưng chưa B writes | nullable fields thêm không thay rows; old readers hoạt động với legacy rows, verify real builds/API tests |
| New B Orders sau later activation | exactly one linked Order/item, both PREPARING, confirmed shipping, discount0; pickup addressId có thể NULL; compatible origin-aware readers required |
| Rollback schema-only trước B writes | code/image revert được nếu rehearsed; giữ additive expanded schema, no down migration/drop table; no new request data writes |
| Rollback sau B writes | old image có thể ignore requests hoặc assume nonnull address/default lifecycle; **unsafe** public writes/read endpoints nếu incompatible. Freeze writes, compatible image/forward fix; không restore stock hoặc bật lại old creator |
| Historical coupon/FREE/chat | schema/history/rows/RLS giữ; archived skips vẫnSKIP; không overload ExchangeRequest, no48h free TTL hoặc Chat activation |

## 7. Critical concurrency review — design, chưa chạy Model B tests

Old recommendation “request first then Listing” chưa xét mọi writer; review chọn **Listing first→owned PurchaseRequest** cho new eligibility/stock mutations, nhưng không tuyên bố source helper hiện đã implement.

Guard participant/category changes: current AdminService.suspend updates User và sessions, không SERIALIZABLE shared listing transaction; chỉ read suspendedAt tại accept chưa chứng minh commit-time exclusion. Future transactions cần ordered **User rows(sorted id) FOR SHARE → Category FOR SHARE → Listing lock → Request lock/CAS**, owned delivery reference lock/version khi bind quote/consent. FOR SHARE phải schema-qualified trusted adapter schema và parameterized IDs, không raw user SQL/assume public trong isolated PG fixture. Use locks chỉ rows liên quan/bounded, validate request ownership trước private reads và revalidate sau locks. Pure cancel/reject/expiry request-only CAS không được lock Request rồi tiếp tục lock Listing. Guard address change theo shared lock/version; exact private row lock order finalize3C.

Legacy fulfillment giữ **Order→Listing** và multi-item sorted productIds. New accept/create không lock **existing** Order sau giữ Listing: active allocated predicate đọc trong SERIALIZABLE, no current Order mutation; accepted retry read authorized existing link không allocate/lock Listing; support/cancel newOrder cũng Order→Listing, không quay về mutate ACCEPTED request. No provider/network inside critical locks. Listing edit relation checks phải include new pending requests và remain SERIALIZABLE; hide/delete dù hiện single update vẫn serialize vào shared Listing row. Participant/category FOR SHARE đảm bảo concurrent nonserializable moderation linearizes trước/sau commit, không chỉ tin SSI cho hỗn hợp isolation.

| Race / future regression | Expected invariant / observation |
| --- | --- |
| Create vs metadata/stock edit | same Listing lock, fresh eligibility/price/time; một creation snapshot hoặc edit coherent, no stale quote accepted; no stock allocation at create |
| Pending vs SALE↔FREE edit | future type guard includes PENDING requests; protected legacy Order/exchange guards unchanged; no request trên wrong type commit |
| Accept vs expectedStock edit | stock CAS + SERIALIZABLE; one compatible allocation/edit or safe409; never overwrite allocated quantity/retry absolute edit |
| Two buyers stock1 | conditional decrement gteqty, request+Order/item+state same commit; only one allocated; loser stays pending until48h/unavailable, không auto reject |
| Two accepts same request | request lock/CAS + unique link, one Order/item/allocation; replay returns committed link before current stock/TTL checks |
| Cancel vs accept | one request CAS winner; cancel no release; accept loser no partial writes |
| Expiry vs accept | fresh clock after waits; before deadline one winner; after deadline cannot commit acceptance with old transaction now(); expiry persists even conflict response |
| Quote update vs confirm/accept | expected row/revision + material fingerprint; no old consent used/new fee quietly accepted; unchanged confirm no extra round |
| Hide/delete/participant/category lock vs accept | moderation before accept blocks; after accept giữ committed Order/snapshot/stock, không auto cancel; share locks test including ReadCommitted suspension/category writer |
| Order cancel/return vs SHIP/Listing edit | Order lock+Listing CAS, allocated/resellable proof and release markeronce; current expectedStock guards unchanged; no arbitrary restock/no partial quantity return |
| Two create keys + active Order predicate | pending partial unique, legacy/new nonterminal OrderItem predicate; serializable create/accept race cannot produce new duplicate pending after active allocation without fail/recheck |
| Cart change/delete/recreate vs request reconciliation | future opaque revision rotate prevents ABA clear; successful request remains, changed/failed cart row retained; not parent all-or-nothing transaction |

Deadlock: participants sorted; stable single Listing/request; no reverse Request→Listing or Listing→existing Order; limit multi-row legacy support sorted. Retry **only known P2034 bounded3**, fresh authorisation/eligibility/revision/time each attempt; don't reuse stale snapshot or externally send notification in retry. Detect deadlock/error mapping in sandbox; helper currently doesn't justify retry any PG error code blindly. Reject request/body/version conflicts as409 with owned reconciliation. Unique create conflict read original key safely; no privacy leak/alias. Deferred terminal/order proof/raw SQL procedures không scopePR này.

## 8. Exact anticipated files / implementation order

Paths BE dưới mamihub_back-end. **Chưa sửa file nào trong list này.**

1. prisma/schema.prisma:2 enums, PurchaseRequest + inverse relations, Order nullable unique link/address expansion; no unrelated models defaults changes.
2. prisma/migrations/<new_forward_timestamp>_purchase_request_core/migration.sql: reviewed new schema and SQL-only checks/partial unique/RLS; actual name chosen at implementation time.
3. src/generated/prisma/**: generate only using installed Prisma version, honour existing ignored/tracked convention; no dependency/lockfile changes or hand-edit generated client.
4. test/verify-migrations.mjs: extend existing14/38/65/22 catalog expectations by exact reviewed delta, keep every old assertion/role test.
5. src/modules/purchase-requests/purchase-request-schema-postgres.integration.spec.ts: **schema test file only**, no module/controller/endpoints. Use full SQL fixture and marker; reuse allowlisted order_test UUID schema prefix.
6. test/sandbox.mjs: explicitly collect new test file; nếu cần client generation, add narrow generate action bằng installed CLI/prisma.test.config.ts dưới same guarded environment (action hiện chưa có), no arbitrary extra args/ambient prod dotenv. test/migration-fixture.ts chỉ đổi nếu safe replay cần thật; initially no helper change, không widen target guards.
7. docs/BASELINE_TEST_REPORT.md/PRODUCTION_FIX_PLAN.md: actual commands/pass/fail/skip and schema-only status, not Model B ready claim.

Cart revision/contact/case/returns schema and service changes later scoped PRs. Future command names use guarded `node mamihub_back-end/test/sandbox.mjs <action>` only; no production env. After separate task: snapshot→guarded up→review full historical+new migration→migrate/verify→integration/E2E/unit/type/lint/build→compatibility/drift review→down. validate/generate steps must use guarded config/target, not ambient production .env. No commands executed in this docs task.

## 9. PostgreSQL test matrix / acceptance

| Required schema test | Must prove, not just throw |
| --- | --- |
| Full history fresh/legacy/repeat | existing14 + new migration replay; legacy null link/non-null address unchanged; schema SQL-only constraints retained; migration deploy repeat no second effects |
| Key/pending uniqueness | concurrent same buyer/key→one row, different body handled in later API; two pending same buyer+Listing→one row; other buyers/multiple Listings same seller allowed; terminal rows free pending slot, old key remains |
| Order nullable unique FK | many legacy nulls allowed; valid linked Order; duplicate link/FK delete invalid rollback; no existing Order backfill |
| Scalar/quote/time checks | invalid qty/self/hash/key/revision/method/fee/totals/time combinations rejected; valid unset quote and explicit zero quote accepted; exact48h/time-boundary fixtures; final tables unchanged after failed writes |
| Address/FK | legacy null address forbidden; linked meeting null address allowed; pending unconfirmed quote thiếu reference được phép, current confirmation/ACCEPTED full-address mode không thiếu reference; cross-owner reference service concern, not SQL auth proof |
| RLS/grants | real anon/authenticated principals no rows/no writes on new table; existing22 tables remain protected; sandbox roles emulation not hosted Supabase proof |
| Existing history regression | PR-2A20/PR-2B31 real PG suites and legacy order/coupon read/fulfillment unchanged; archived5 remainSKIP, no assertion removal |
| Read compatibility | existing unit/HTTP/browsers/builds cover only current traffic; new null address/read/one item contracts implemented/tested before activation, not fakePASS by schema tests |

CompletionPR-2C.1 requires authorized gate/task; exact migration/schema diff reviewed; old migrations hashes unchanged; full history catalog/check/RLS/partial unique/FK tests collected/executed; no prod DB/backfill/PII/source endpoint changes; compatibility/rollback matrix recorded; all appropriate checks with actual evidence. **Does not** complete2C.2/3A/3B/C/D or activation/GO.

## 10. Gates and scoped-gate proposal

Current **APPROVED WITH OPEN BLOCKERS / NOT COMPLETE**. SELF_ONLY/3 copies/content version OWNER APPROVED; CONSENT-01 server capture/binding/reconfirmation/revocation, notice/actual publication/purpose/basis still pending. THIRD_PARTY deferred/not required. PRIVACY-01 legal/storage/legacy/case/backup execution và SUPPORT-01 channel/operator/capacity pending; CONTRACT-01 dependent SELF DTO/private/lifecycle/lock/access/legacy mapping pending. No90d purge/backup expiry/SLA assumption. Core C1 COMPLETE theo DR-T06; no new scoped activation gate.

Core schema-only exception đã được owner giao **DR-T06**, PR-2C.1 COMPLETE/baseline15. Metadata vẫn personal-linked (buyer/seller/Address/coarse area), không anonymous/privacy-free; no private payload/live writers. Không đề xuất hoặc mở lại exception cho C1; không tự cấp scope cho C2/3A/private runtime từ DR-A12. Full1B prerequisites/activation gates giữ, current task docs-only, no schema/client/migration/DB operations.

## 11. Contact handover API/UI contract — APPROVED UX, PROPOSED API

### 11.1. Source/consumer verification và boundary

**Đã xác minh source:** BE common/auth.ts:21–43 verifies JWT/current Session/User/suspension, CurrentUser actor; role ADMIN không chứng minh ownership. UsersController Addresses routes + UsersService:23–70 filter owned/not-deleted address, User FOR UPDATE trước Address mutation. Existing AddressDto/Address required street data không được dùng để fake home Address cho meeting; backend choose private delivery ref hoặc explicit meeting choice, not account phone. Header/table scopes này là target, chưa endpoints mới.

BE common/serializers.ts:34–50 currently rộng addressView/orderView; OrdersService:50–64 owned buyer GET/seller filtered items nhưng seller list còn full addressSnapshot. FE api/marketplace.api.ts:11/44–55 SellerOrder.address required typed ShippingAddress và allPages Orders/MarketplaceProvider preload; OrderTrackingPage:12–21 owned state lookup/AddressCard; Profile/sections/SellerOrders.tsx:19–26 list-expanded AddressCard, **không dedicated Seller Order Detail endpoint/component hiện có**. TransactionContactCard chưa có. ExchangeService list chọn name/ID, accepted flow còn standardPR-2B guards, không new private contact storage.

Target: contact fetch khi mở/expand **một** transaction detail, không list bulk fetch hoặc feed into MarketplaceProvider/global preload. Current seller expanded detail có thể host reusable card sau reviewed endpoint client, không giả existing GET seller/orders/:id đã có. Backend body shape/FE types for nullable address/privacy phải coordinated; keep current legacy data/fulfillment while policy migration reviewed, no source modification ở task này.

### 11.2. Dedicated endpoint proposal và auth sequence

| Proposed path (chưa source) | Điều kiện và fields |
| --- | --- |
| GET /api/orders/:orderId/contact | SALE B committed Order + linked ACCEPTED PurchaseRequest, exact authenticated buyer hoặc single seller; actor derived, no role/userId/sellerId/addressId override từ caller |
| GET /api/exchanges/:requestId/contact | Free selected requester/owner có recorded accepted consent/snapshot, hiện ACCEPTED hoặc COMPLETED trong approved7d window; no SALE Order/link/TTL48h. Cancellation revoke ordinary, case exception riêng; corresponding capture/completion time/storage3C chưa implement |
| GET /api/support-cases/:caseId/contact | Original buyer/seller (free selected requester/owner) chỉ khi explicit necessary active-case entitlement cho actor đó + target/purpose/reason/field allowlist/audit; không all-participant reopening sau cancel/7d |
| GET /api/admin/support-cases/:caseId/contact | Separate necessary case entitlement: current ADMIN assigned, case target/state/purpose+reason, server field allowlist và audit every view; no broad-role bypass qua participant path |

Buyer của multi-seller legacy không được endpoint suy seller mặc định hoặc trả contacts tất cả seller; seller A không nhận seller B/buyer khác data. New B one-item/one-seller can derive uniquely; **legacy origin extension BLOCKED pending privacy/consent/access/time contract**, không backfill fake request/consent/version hoặc fetch User/current Address fallback. Nếu muốn legacy group scope sau review, path/selection phải checked against owned items và dedicated allowlist; chưa proposal activation approved.

OrderStatus hiện không có ACCEPTED: không gate bằng `Order.status==='ACCEPTED'`. SALE dùng linked PurchaseRequest ACCEPTED + actual committed Order tuple, rồi Order fulfillment/cancel/window rules. FREE COMPLETED không cần current status ACCEPTED lần nữa nhưng phải có original accepted provenance/selected requester/consent/completion time; không tạo lại request hoặc coi mọi historical COMPLETED fixture là proof capture. Missing proof fail closed, no synthetic consent/time backfill.

Sau commit, contact eligibility không reuse publicListingWhere/current stock/current price: Listing SOLD/hidden/category hide/material edits không tự vô hiệu quyền handover của committed Order. Read original accepted snapshot/participants + actor session/lifecycle/privacy-case policy, không live Listing để chọn contact khác. FREE contact read grant dựa original accepted provenance/window riêng; không nới standard ExchangeService COMPLETE/type guards củaPR-2B hoặc viết stock/status khi GET. Malformed transaction links/snapshots fail UNAVAILABLE, không auto-repair/restore.

Sequence backend future:
1. Set Cache-Control: no-store cho success **và denied/error** path (middleware/filter before auth nếu cần); JWT/session/suspension current check. No token/phone/query/user-supplied actor logs.
2. Query minimal transaction ownership/link/state only. Foreign/nonexistent404 indistinguishable; admin không participant cũng404, no ordinary role bypass. Missing/invalid session401. Không load private User/Address/payload trước authorization.
3. SALE verify request ACCEPTED + existing unique committed Order.id/link + buyer/seller/item consistency, latest accepted consent/revision snapshot present; own pending request metadata chỉ LOCKED, không ephemeral Order/phone. Rollback/no Order means no contact access, retry/reconciliation phải read actual committed resource, not frontend success.
4. Check ordinary lifecycle/window using authoritative completion/cancellation event, consent/current access exceptions. During fulfillment participant access; completed≤7d; canceled ordinary REVOKED. Return/support case exception **separate path/entitlement** đúng actor/fields, not “case exists⇒all participants”; only original participant with individually granted necessary purpose hoặc assigned admin theo separate admin path. Case-target mismatch/closed/revoked entitlement denies, audit before PII return. Suspended account không bypass guard; external support channel handles access verification.
5. Project allowlist role-specific data from transaction-bound consented snapshot; never serialize full User/Address, current mutable address/profile, counterpart IDs not needed or contact of other requests. If proof/snapshot missing/inconsistent, return safe UNAVAILABLE and support only when real channel exists, no PII fallback/repair-write/stock action.
6. Admin case read audits caseId/transaction target/actor/purpose/reason/time/allowed fields metadata, **not values** before response; audit failure fail closed. No impersonation/payment verification. Ordinary participant read audit scope/minimal metadata under reviewed privacy contract, không body logging.

### 11.3. Response/HTTP/state contract proposal

AVAILABLE payload: transactionId, viewerContext BUYER/SELLER (derived), counterpart {name,phone,instructions?}, deliveryAddress? **seller only + requiresDeliveryAddress=true**, meetingPoint? (agreed point/area, no coordinates), ordinaryAccessExpiresAt? (server-authoritative time when completed). Buyer receives seller handover contact/instructions; seller recipient contact/instructions/destination required for delivery; own saved address stays in owned API. No email/User/Address entity/id/placeId/lat/lng/actor tokens/consent text dumps.

State DTO **API-only union, không new lifecycle enum**: AVAILABLE contains allowed contact; LOCKED/EXPIRED/REVOKED/UNAVAILABLE metadata-only, **no counterpart object or hidden cached phone**. Owned contact-disabled resource can return200+state; foreign/nonexistent404/session401; case auth403/404 sanitised; transient dependency500/503 generic and no payload. Exact status/error code names cần API sign-off, không source contract hiện có. `contactState=EXPIRED` không PurchaseRequestStatus.EXPIRED; closed read access không Order state transition/stock release.

During own PENDING query include coarse area/quote/status/confirmationRequired/contactState LOCKED only, no contact/ref payload; no Order exists to fetch contact. Denied guard response headers no-store applied. `Vary: Authorization` nếu relevant reverse-proxy caching review, không coi vary thay no-store. Frontend request cache:'no-store' + backend header, no CDNs/service workers cache private endpoint. IDs-only paths; no phone in query or telemetry; no full contact in order/quote/notification emails.

Server new completion timestamp/event must be immutable actual handover completion. Existing Order.createdAt/item.updatedAt không proof7d completion; legacy missing provenance gets no invented timestamp/new-window extension. Cancel/contact GET race evaluated against committed authorized read snapshot; any GET authorized after cancellation commit denies ordinary contact. Already fetched/copied number cannot be remotely erased; noStore doesn't claim that guarantee.

### 11.4. TransactionContactCard — approved behaviour, deferred component

Proposed FE components/common/TransactionContactCard.tsx + api contact facade/types/query; no source added. Props are explicit server-derived union state and role projection, not full Order/Address or self-computed accepted permission. Data fetch outside presentational card, exact user/transaction key; service authorization remains authoritative.

- Ready: name/phone, optional agreed instructions/destination/point; buyer tel/copy approved, same safe actions reusable seller when allowed. tel: fixed scheme + validated phone, never caller href/free-form injected protocol; phone visible only in protected detail, not public Listing CTA. No Zalo/Messenger/WhatsApp/buttons or map SDK.
- Clipboard: direct user gesture, await navigator.clipboard.writeText; toast “Đã sao chép số điện thoại.” **only after resolve**; rejected/unsupported context toast “Không thể sao chép. Bạn có thể chọn số và sao chép thủ công.”, no fake success or unrelated fallback integrations. Toast/accessibility label không chứa phone/address; redact telemetry even errors.
- State loading skeleton/aria-busy;401/auth need login recovery; foreign/unauthorized generic message/no existence hints; LOCKED text “Thông tin liên hệ chỉ hiển thị sau khi giao dịch được chấp nhận.”; EXPIRED “Quyền xem thông tin liên hệ thông thường đã hết.”; REVOKED canceled display/no phone/actions; UNAVAILABLE retry safe and actual support link only configured. Never render previous contact while loading another transaction/user.
- Responsive wrap phone/text/button labels, keyboard/focus/tel links accessible, copy button accessible name, status announced; React plain text escaped instructions/no raw HTML. UI body/labels/ordinary card heading Be Vietnam Pro, page/brand heading Baloo Bhaijaan2; primary accent#F17899/soft pink#FBD8E0, existing approved CTA primary-dark#C7446B/hover#B8325B per AGENTS; no typography/palette swap.
- No localStorage/sessionStorage/URL/state persistence of **counterpart contact**. In-memory query only while detail open; immediate remove private cache on close/logout/account switch/observed cancel-revocation/expiry, response cancellation/session-generation check prevents old-user response reuse; exclude persistence plugin/analytics/crash snapshots. Local expiry display is UX, backend time remains source of truth. No bulk prefetch/allRows phone data hoặc claim realtime remote erasure/Chat push đã có.

Legacy own buyer AddressCard và protected necessary seller contact compatibility reviewed trước changes, not blindly deleted; new B ordinary/seller lists must not expose private data bypassing dedicated contact endpoint or7d/cancel gate. Coordinated serializer/types consumers gate before activation, not UI-only hiding.

### 11.5. Storage/capture and core vs dependent sign-off

| Scope | Static review / dependency | Gate |
| --- | --- | --- |
| Core table/enums/key/partial pending index/qty/time/quote/CHECK/FK/RLS, nullable Order link/address | **COMPLETE C1 working tree/sandbox** theo DR-T06, migration15/validate/generate/33 schema tests baseline15; no raw private payload | No rerun/change task này; full1B/C2/3A activation still BLOCKED |
| Core fields storage limits | productName/image/coarse province/ward/opaque address ref only; fields selection internal, no pending seller addressId; fingerprints over private version/ref only | Scope independent technically, no auto scoped gate/owner approval inferred |
| Contact/consent private storage/case tables/encryption | **BLOCKED** capture/provenance/publication/PRIVACY-01/SUPPORT-01/key/retention/legacy/case contract; SELF/copy/v1 content choices already approved | Deferred3C/3D reviewed additive schema, no PII cron/purge/backfill or THIRD_PARTY prerequisite |
| Final accept exposure/normal7d/case exceptions | Concept/API projection reviewed; dynamic link/state/consent/window/ownership/snapshot consistency require service/test implementation | **BLOCKED activation**, no accepted writers until private snapshots+capture+authorized handover/support ready |
| Legacy nullable address/reader/cancel/return | Existing required typed address/global snapshots/REJECT/RECEIVE_RETURN don't satisfy B privacy/evidence by default | Origin-aware contract + legacy regression/no financial rewrite required; no claimed compliance |

Approved SELF_ONLY/3 exact copies/v1 content ở open-decisions3; NOT LIVE. SELF_DECLARED authenticated actor/own selection/version không identity/phone verification; THIRD_PARTY ngoài MVP, không extra recipient approval prerequisite. Private snapshot + consent material bindings commit **with** request/order allocation; no private save aftercommit repair. SQL proves shape/at-most-one link, not exactly-one item/latest consent/identity/auth/physically returned/CAS. Service authorization/capture tests deferred; backend-owner RLS bypass không actor/case access proof.

### 11.6. Required tests trước contact/new transaction activation — NOT RUN

1. PostgreSQL full history + new schema/service: read-before-commit blocked/no visible Order/phone, failed commit all writes rollback, stock1 competing accepts one winner, accepted replay one Order/item/PREPARING/no duplicate stock; pending cancel/expiry/quote/contact change races and current PR-2A/2B regressions.
2. HTTP auth:401, owned buyer/seller AVAILABLE projection, buyer A/B IDOR404, seller A/B/other group deny, ADMIN-without-case/assignment/no ordinary bypass, legitimate admin participant only own transaction. Free accepted owner/requester independent; no stock/Order mutation through contact GET.
3. Consent: approved exact3 copies/content identifier + verified active/published policy, unchecked controls; SELF kind+affirmative declaration/actor/server time/request/revision/own selection/provenance. THIRD_PARTY/unsupported recipient fields/missing kind/false/stale/foreign address/unknown policy/forged metadata fail closed without writes. Own Address/name match không identity proof, no auto consent/OTP_VERIFIED; contact/material edits reconfirm, unchanged no duplicate confirmation; no seller accept using revoked consent.
4. Privacy: exact allowed keys, no full User/Address/email/coordinates/other phone beforeaccept or in lists/public serializers; no-store headers on200/401/404/state/error, no contact in logs/analytics/traces/email/localStorage/sessionStorage/query; owned Address fields not accidentally treated as counterpart verified identity.
5. Window/cases: authoritative completion+7d boundary/device-clock spoof/no restart/reset extension; cancelled ordinary revoked, necessary active case access only approved actor+reason/audit; closed/unassigned case denies; audit failure no contact; expiry state no old cache/phone DOM/tel link. Missing legacy consent/completion proof not fabricated or replaced by current Address.
6. Browser: buyer detail and selected seller detail/card no bulkphone fetch, tel scheme validation, Clipboard resolve/reject/unsupported/error not fake success, loading/unauthorized/unavailable/expired/revoked, mobile/keyboard/typography; logout/account-switch/late response/cancel/close clear contact cache. Use synthetic sandbox private fixtures, no real email/provider/counterpart contact trace uploads.
7. Financial/legacy safety: nullable meeting Address compatibility, old multi-seller/history/discount/cancel/return once preserved; case/retention read access does not purge snapshots/history or arbitrarily restock; no Chat/Coupon/third method/payments/phone inference or quantity reduction.

**Current sign-off after DR-T06/DR-A12:** PR-2C.1 core COMPLETE working tree/sandbox,33 schema tests có evidence baseline15, không rerun. SELF/copy/content version closed; **CONTRACT-01 activation BLOCKED** bởi capture/reconfirmation/private consent/notice/publication/basis, PRIVACY-01/SUPPORT-01/dependent services/access/lifecycle tests. THIRD_PARTY not MVP blocker. **Full1B NOT COMPLETE; PR-2C.2/3A BLOCKED; Production NO-GO**. API/UI/contact test matrix11.6 + SELF contract12 vẫn NOT RUN; docs-only no new gate.

## 12. SELF_ONLY technical review — docs contract, NOT IMPLEMENTED

DR-A12/CONSENT-01 section3 của open decisions là exact copy/version authority, không reuse archived third-party assertion. **Core schema already suitable cho C1 scope**: buyer/seller/Listing/owned Address refs + quote/revisions/key/48h/link/nullable legacy guard. No physical recipient-kind/provenance/private snapshot fields were approved in C1; `recipientKind: SELF` ở future DTO/declaration không cần core enum/column/migration trong task này. RLS/33 SQL tests không prove real recipient/phone identity, consent, authorization hoặc active policy.

| Contract | Review recommendation / deferred owner |
| --- | --- |
| Buyer create DTO | Explicit SELF + own affirmative consent + known policy ID/own selection-version/input; authenticated CurrentUser, server-generated request/event references. Reject missing/THIRD_PARTY/unknown modes and unsupported fields, not strip/coerce. Prepare ID inside create transaction to bind request+event, never fake preexisting Order |
| Identity distinction | Self-declaration only; owned Address permits use, not proof identity. Name different from profile must not trigger invented identity validation; no account phone scalar/OTP inferred. Existing saved/historical recipient not auto consented/relabelled |
| Confirmation DTO | Expected quote/row/private-selection versions are CAS preconditions, not authoritative provenance. Server recomputes known terms and binds affirmative quote event to current valid consent; price/qty/method/fee/collector/total + own recipient/contact preview. No raw counterpart phone required to confirm quote; seller choice bound internally |
| Policy and capture | Approved3 exact copies/v1 content digest; NOT LIVE until explicit publication/active-policy config + legal/privacy review. Authenticated actor/server time/digest/event IDs derived backend; boolean frontend insufficient, no caller actor/time/Order/digest override |
| Revision/revocation | Material terms/own or seller contact selection changes invalidate latest confirmation; fresh own consent when own selection changes, seller consent when seller selection changes/withdrawn. Reuse valid unchanged own-consent reference with new commercial quote event, no extra unchanged confirmation/TTL renewal. Revoked seller event cannot accept |
| Accept/private access | Same atomic allocation/request ACCEPTED/PREPARING Order+item/snapshot/provenance references commit; latest eligible consent rechecked after locks; no aftercommit contact-save repair. Participant allowlist/no-store,7d completion/canceled revoke/necessary audited actor-case exception perDR-A11; no generic payload/PII logs/hash/email |
| Nullable Address/legacy | Core nullable expansion unchanged; own Address full-address mode required, meeting no home Address but still valid own name/phone consent. Preserve legacy snapshots/discount/multi-seller and null request link, no fake SELF consent/time. At later cutover current legacy creator cannot remain a bypass for new SELF/capture policy |
| Physical schema/task boundary | Reviewed **PR-3C** minimal consent events/private snapshots/current access/completion/key handling; **PR-3D** narrow support-case entitlements/audit/actions. Coordinate storage/capture before writers2C.2/3A activation; no generic recipient accounts/group transaction/CQRS/queue or C1 rewrite |
| Legal/ops/publication | PRIVACY-01 SELF basis/retention/legacy/keys/backups/cases + SUPPORT-01 actual channel/operator/hours/capacity still PENDING; exact notice draft separate, only verified actual policy link. No90d purge/hard-delete or legal/SLA claim |

**Required later test matrix — NOT RUN:** strict SELF DTO positive/negative/unknown fields; no auto consent or identity claim from name/Address; unknown/unpublished policy/version rejection; actor/time/digest/reference forgery denial; unchecked UI; raw PII excluded from pending/public/email/audit/terms hash. Own contact/seller consent/quote-update vs confirm/accept/revoke/cancel/expiry races; unchanged confirmations/idempotent replay don't forge fresh events or extendTTL. Full spec11.6 access matrix (buyer A/B, seller A/B, case-only admin, no-store errors, exact completion7d/cancel/case access/audit failure, nullable meeting/legacy/free context/caches/call-copy) before activation. Service snapshots/order/items/stock tested explicitly, not inferred from core SQL pass.

**CONTRACT-01 verdict:** SELF_ONLY model/content reviewed and current proposal aligned; capture/private/access/legacy/lifecycle physical contracts/execution **BLOCKED** pending named privacy/publication/support inputs and backend/security/QA validation. No source changes/tests/schema generation/migration task này. Full1B NOT COMPLETE, C2/3A BLOCKED; no scoped gate.

## 12. CONTRACT-01 — Model B implementation contract (closure sprint13/10/2026)

**REVIEW PACKET / PROPOSED TECHNICAL DESIGN, NOT IMPLEMENTED; activation BLOCKED.** Current supersession cho future writers/privacy dependencies; không sửa lịch sử core proposal§1–11 hoặc15 migrations. [D-PV01–04 choices/evidence](PRIVACY_01_OWNER_DECISIONS.md) cần owner/reviewer trả lời, không coi contract này là approval cho code. Full1B NOT COMPLETE, C2/3A BLOCKED. Phân biệt approved business invariant với proposed physical fields/routes/lock implementation dưới đây.

### 12.1 Current source và gaps cần đúng PR phụ trách

| Verified current working tree | Consequence / chưa có |
| --- | --- |
| `prisma/schema.prisma:318–398`; migration202610110001_purchase_request_core | Request per Listing + direct quantity, five statuses, two delivery enums, DB48h defaults, quote/confirmation/key metadata; nullable unique Order link/nullable Address đã có. No request writer/API/private selection/consent/binding/case models. Không PurchaseRequestItem. |
| migration15 partial unique/checks/RLS; baseline15/18 | Buyer+Listing PENDING uniqueness, buyer+requestKey, FK/CHECK/no-public-RLS đã verified sandbox. Không proof exactly-one item, stock/service ownership, private acceptance authorization. |
| ListingsService PR-2A stock/expectedStock/Serializable guards | Listing.stock là available stock sau legacy checkout allocation. Không redefine total inventory. Existing active Order/free guards giữ; pending SALE request không cam kết nên unavailable/type edit vẫn phải revalidate lúc accept. |
| OrdersService lockedOrder/releaseStock; order-lifecycle.ts | Legacy transitions lock Order rồi update Listings, release sorted product IDs và preserve hidden/moderation. New linked B không reuse generic legacy transitions thiếu binding/completion/case proof. |
| CartItem compound PK + quantity, không revision | Quantity equality không chống ABA remove/recreate. Cart integration phụ thuộc additive revision/writer CAS trước UI activation, không pretend current schema đủ. |
| Privacy-L1/L2 baseline17/18 | Origin-specific legacy projections/no-store/on-demand contact và auth-generation isolation implemented. Không7-day Model B clocks/consent/contact/case runtime. |

### 12.2 Private/consent foundation — PR-3C.1 sandbox implementation

**Current revalidation13/10/2026:** AUTH-TRIAGE-02 đã sửa verified password-change navigation race; [baseline20](BASELINE_TEST_REPORT.md) ghi2 consecutive full actual browser12 PASS và required regression PASS. **PR-3C.1 COMPLETE authorized working tree/synthetic sandbox foundation scope**, supersedes browser BLOCKED statements ngay dưới và verdict lịch sử. Physical schema/crypto/consent policy/SQL16 giữ nguyên; fresh login redirect không Model B acceptance/contact activation. Consent capture/publication/private handover/7-day access/key recovery/legal/support requirements chưa hoàn tất; full1B NOT COMPLETE/C2/3A BLOCKED/Production NO-GO.

**Final completion gate:** schema/crypto foundation implemented và guarded PG regression PASS; PR-3C.1 **BLOCKED** vì mandatory actual browser full suite11 PASS/1 FAIL ở password-change redirect, isolated test PASS. Xem baseline19; không sửa Auth trong scope này hoặc dùng schema PASS để mở C2/3A. Implementation specification dưới đây mô tả source đã có, không runtime activation sign-off.

**Supersession 13/10/2026:** owner “Authorized PR-3C.1: Private Contact & Consent Foundation (Sandbox Only)” cho phép một forward migration + internal primitives với synthetic keys/data. Thiết kế thử nghiệm dưới đây đã có source trong working tree; không cấp quyền activation hoặc PR-2C.2/3A. Evidence và phạm vi kiểm chứng ở [baseline§19](BASELINE_TEST_REPORT.md). Các mô tả proposal lịch sử tiếp theo phải đọc cùng physical contract này.

**Physical contract thực tế:** migration `202610130001_private_contact_consent_foundation` thêm đúng 3 bảng, 2 enum; giữ 15 migrations cũ. `PrivateContactSelection` có ownerId/kind/version, ciphertext/keyId/nonce/authTag/formatVersion, server createdAt, nullable boundRequestId/boundAt. Staged version là identity `(id, ownerId, kind, version)`, không sequence global theo owner; unique `(boundRequestId,kind,version)` khi đã claim. Claim CAS chỉ một request, cùng request replay được; muốn thay contact phải tạo ID/version mới. Không supersession/recipient account/support table trong foundation.

`TransactionConsentEvent` có actorId/purchaseRequestId/type/selectionId, policyVersion/contentDigest/recipientKind, quoteRevision/termsFingerprint/server createdAt/predecessorId. SQL append-only; buyer affirmative SELF, 3 exact-copy digests, confirmation tham chiếu BUYER_REQUEST cùng subject, withdrawal không có copy giả và unique một withdrawal cho predecessor. Selection/kind/owner/request, quote và deadline được kiểm tra. Storage primitive không phải actual unchecked-control consent capture: adapter PR-2C.2/3A.1 vẫn phải kiểm affirmative action, live policy, latest contact/terms và server actor.

`TransactionContactBinding` có unique purchaseRequestId và **required unique orderId**: bảng chỉ lưu binding committed, không lưu binding nháp thiếu Order. Buyer/seller selection + buyer/seller consent/confirmation IDs và quoteRevision immutable. Nullable completedAt/cancelledAt/accessRevokedAt/retentionAnchorAt đều **NULL lúc insert**, không fake handover clock; lần ghi đầu vẫn cần future authorized lifecycle proof, SQL chỉ kiểm shape và chống sửa/xóa clock đã có. Không hold/read-grant/case/purge columns. Deferred INSERT trigger kiểm request ACCEPTED, Order link/buyer, evidence cùng subject, latest buyer **và seller** quote, confirmed timestamp và không withdrawn tại commit. FK RESTRICT, 9 indexes (có partial withdrawal uniqueness), 4 CHECKs, RLS không public policies; invoker guards không SECURITY DEFINER.

**Crypto/storage boundary:** AES-256-GCM, random 12-byte nonce, 16-byte tag, 32-byte injected key; v1 envelope. AAD JSON canonical tuple `[purpose,formatVersion,id,ownerId,kind,version,keyId]`, không chứa mutable request binding/time. Không key/env fallback/module/controller registered. `PrivateContactStore` chỉ own authenticated principal (USER/ADMIN không bypass), checks suspended actor; narrow methods create/read-own/claim/record-event/validate committed binding. Explicit response refs không ciphertext/raw entities. `privateContactTransaction` dùng Serializable và sanitize cả lỗi COMMIT; serialization conflict trả safe409, future writer phải bounded retry/revalidate theo contract, không retry blind. Direct raw SQL/privileged DB access không phải authorization service.

**SQL vs service vs deferred runtime:** SQL bảo vệ immutability/shape/FK/uniqueness/RLS và relational binding lúc insert; service kiểm own actor, payload allowlist, linked financial/item shape. SQL không chứng minh stock allocation, exactly-one OrderItem toàn lifecycle, seller authentication hoặc consent capture thật. Binding trigger không tự revalidate sau mọi privileged parent-row edit; future create/quote/accept/lifecycle phải khóa + CAS + Serializable/immutability đúng §12.5. Selection claim concurrency đã test; accept/quote/expiry/contact-window/case concurrency chưa implement. Payload bytes immutable kể cả keyId: re-encryption helper chỉ tạo **candidate** không ghi đè row; operational rotation/redaction cần separately reviewed maintenance contract, không phá guards để purge.

**Rollback:** rollback application về compatible readers, giữ additive tables/migration và old key readers; không DROP tables, sửa checksum, xóa keys hoặc khôi phục broad PII responses. Synthetic sandbox có thể down/up theo runner; production restore/key escrow/rotation/retention vẫn chưa được phép hoặc verified. C2 còn cần scoped authorization + approved capture adapter/data policy; activation cần consent/public notice/support/provider/legal/keys/backup/access evidence.

Small additive design, **names/constraints phải reviewer finalize trước authorization/migration**:

- `PrivateContactSelection`: actor-owned immutable selection ID/version/kind (BUYER_DELIVERY hoặc SELLER_HANDOVER là transaction capability, **không platform role**), encrypted minimum payload + keyId/nonce/tag/formatVersion/createdAt/supersession metadata. Own input frozen từ owned Address hoặc reviewed SELF input, không live Address lookup tại accept. Không public/PENDING-counterpart reads. Một new selection version khi material private input đổi, không mutate payload dưới cùng version. Owned staging selection có thể tồn tại trước request để stable opaque ID phục vụ idempotency; abandoned selection retention vẫn D-PV01 review, không auto purge. Proposed nullable boundRequestId được claim CAS **một lần** staged→owned request; không dùng chung selection giữa hai request/Order, tránh redaction của terminal Order làm mất payload của giao dịch active khác. Unique request/kind/version và reviewed binding FK/service checks bảo đảm same-request provenance; replay same intent không rebind vào request khác.
- `TransactionConsentEvent`: request FK/authenticated actor/event type/policyVersion/exact copy digest/server time/recipient SELF declaration khi buyer/selection reference/quote revision/terms fingerprint. Append affirmative/reconfirmation/withdrawal events; no phone/address/free-text audit payload. Known-copy digest thuộc affirmative events, withdrawal không fabricate approved copy. Current valid consent determined từ events và revision binding, không bool FE hoặc enum VERIFIED.
- `TransactionContactBinding`: unique request + unique committed Order references, buyer/seller immutable selection IDs + valid consent/confirmation event IDs + committed quote revision; trusted completion/final cancellation/access revocation events và retention classification/anchor metadata. Raw payload vẫn selection storage riêng, không Order.addressSnapshot. ACCEPTED binding chỉ tạo trong acceptance transaction. Storage/legal hold không tự grant read; exact case/hold schema thuộc PR-3D.

AAD binds selection owner/kind/id/version/purpose/schema version; acceptance binding kiểm hai selection thực sự thuộc buyer/seller và same request provenance. No phone/street/consent-text/support-case trong core. FK RESTRICT/unique positive versions/backend-only RLS/no public policies; DB role/grants verified test riêng. Consent references event→request; binding→Order/request; không redundant OrderID trên core request hoặc generic shared entity dump. Encryption design theo D-PV03 chosen option; plaintext fallback không silently accepted. New metadata vẫn personal linkage.

Implementation dependency: **private/consent tables và repository primitives trước create/confirm/accept writers**. PR-3C.1 có thể schema-only foundation nếu owner giao scope đó; không mount API, generate dummy historical consent/backfill, activate retention hoặc tạo case module. Owner-scoped selection capture adapter/API nếu cần nằm trong separately authorized writer PR; logical proposal `POST /transaction-contact-selections` + own-only read, không existing endpoint và không counterpart handover API. Trước request replay, frontend phải giữ immutable selection reference/key cho cùng intent; retry không regenerate selection ID hoặc timestamp consent vô ích.

### 12.3 PurchaseRequest create/replay/expiry contract

**Approved:** one Listing/request, many buyers stock1, no reservation/Order on PENDING, no seller partial quantity, backend authority,48h server TTL, five states. Draft API namespace (chưa tồn tại): buyer `POST/GET /purchase-requests`, own detail/cancel; seller owned-list/reject/propose-quote; buyer confirm; seller final accept. DTO/state/action exact names finalized theo scope từng PR, không generic PATCH status.

- Buyer authenticated, seller derived Listing; validate SALE/public eligibility/account/category/deleted/allowCod/quantity1–99, not self. Creation kiểm available requested quantity tại intent; nhiều buyers vẫn gửi được vì không decrement. Existing active allocated Order cho cùng buyer+Listing ⇒ conflict. Nếu listing sau đó unavailable/stock thiếu/hidden, keep PENDING tới deadline; accept denied, không auto reject/restock/order. FREE_EXCHANGE độc lập, không reuse ExchangeRequest hoặc SALE48h.
- Canonical create body: listingId/quantity/stable owned selection ID+version/SELF declaration/policy ID/optional cart intent reference nếu supported. Không trust caller sellerId/price/total/discount/actor/time/expiry; reject couponCode cả null/rỗng/unsupported fields. Fingerprint server SHA256 canonical **non-PII refs**, không raw/dictionary-reversible phone/street hash. Different private data cần new immutable selection version trước intent, không cùng ref sửa body ngầm.
- Same buyer+key/same canonical body ⇒ original request/current state, kể cả terminal/replay lúc listing đổi; không new consent events/Order/TTL renewal. Same key/different body ⇒409. Different key/existing PENDING buyer+Listing ⇒409 + **owned** reference. No alias table, no foreign reference leak. Deliberate new intent sau terminal chỉ nếu eligible và không active allocated Order; stale stored PENDING được transition EXPIRED trong bounded transaction trước slot reuse, giữ history/key.
- Use paired DB server timestamps cho createdAt/expiresAt,48h exact CHECK; no client clock/refresh extension. Runtime expiry là explicit CAS PENDING→EXPIRED, resolvedAt fresh DB clock khi hết hạn, không physical row delete/stock increment. ACCEPTED/legacy Order không TTL48h. Processor bounded index(status,expiresAt,id), startup catch-up + periodic batch trong single Nest process; không Redis/worker cluster. API mutation/read phải effective deny overdue PENDING dù background chưa catch-up.
- State authority: buyer own PENDING cancel, seller own PENDING reject, server expire; ACCEPTED chỉ final Order commit. Terminal no reopen. Pending seller chỉ bounded product/qty/coarse area/quote/confirmation/status allowlist; no phone/street/Address/internal selection reference/entity dump. List max page size/current bounded conventions, sorted server createdAt/id; buyer clock không priority selection.

### 12.4 Quote, SELF_ONLY, consent và money

Delivery enums **đã có trong core source** SELLER_DELIVERY/MANUAL_CARRIER. Technical meeting mapping SELLER_DELIVERY + requiresDeliveryAddress=false, no third enum/home Address; MANUAL_CARRIER requires true. Full-address mode requires buyer-owned permitted Address + frozen selection, ownership≠identity. Address references không expose seller PENDING. Contact name/phone SELF declaration, không profile-name equality/account-phone/OTP verified inference; reject THIRD_PARTY/unknown modes và unsupported recipient fields, không silently strip/coerce.

Seller structured quote: expected version/revision, method/address mode, negotiated nonnegative integer fee, own handover selection/consent. collectionTerms đúng existing SQL4-key allowlist: collector SELLER hoặc CARRIER, sellerAdvancesShipping=true, buyerPaysConfirmedTotal=true, carrierCodSupportedDeclared đúng reviewed carrier declaration. Seller organizes/advances fee/collects or arranges actual supported COD; no carrierAPI/paid proof inferred.

Backend computes `subtotal=unitPrice*quantity`, `discountAmount=0`, `total=subtotal+shippingFee`; bounded bigint calculation trước persisted Int overflow, no default30k/seller/coupon. Qty immutable trong intent; seller không reduce/partial accept. Price/listing material terms đổi ⇒ quote revision/confirmation stale, buyer phải reconfirm; không chốt bằng old consent hoặc tự create new payment commitment.

Quote fingerprint binds server price/qty/method/address mode/fee/collector/coarse handover terms và opaque own/seller selection+consent revisions. CAS quote update vs confirm; server-time confirmation event và buyerConfirmedRevision/confirmedAt commit cùng latest fingerprint. Own delivery change tạo selection mới, bump material revision và fresh own consent; seller change/withdraw tạo fresh seller consent/binding, invalidate old buyer confirmation. Không material change ⇒ same confirmation/replay, không mandatory double check/TTL extension.

**Ba exact copies giữ nguyên tại registry§2c/open decisions§3.1; policy `mamihub-transaction-contact-v1` OWNER APPROVED, NOT LIVE.** Không duplicate/sửa text ở contract này. Unchecked affirmative control; server chooses known exact content digest (UTF-8 không labels/quotes/newlines), actor/time/reference/revision/provenance generated server. Caller actorId/consentedAt/OrderID/digest/text override rejected. Buyer request consent không phải confirm quote phí chưa có; seller handover consent required trước accept; buyer confirmation bind latest own terms/contact selection. Withdraw preaccept invalidates active evidence or buyer cancels; aftercommit order/support lifecycle, không destroy Order/rewrite snapshot/release stock do withdraw.

Capture adapter có approved policy-version allowlist và active-policy configuration: sandbox synthetic tests được cấu hình isolated candidate content theo scope authorization; không tuyên bố policy đã LIVE. Activation phải exact notice/policy publication/basis reviewed, no fabricated legacy consent.

### 12.5 Final acceptance, lock/CAS và legacy

Replays owned ACCEPTED request load existing unique linked Order/current state; **không** stock decrement/create again. Inconsistent accepted/missing Order ⇒ controlled integrity error/support path, không silent repair tạo Order thứ2.

Proposed transaction order để review/test tương thích source: **Listing row → existing PurchaseRequest row/version → private selection/consent rows theo deterministic IDs → insert new Order/item/binding**. Request create/dedup-expiry/quote/confirm/cancel/expire dùng cùng Listing→request order, không inverse. Lock qua schema-safe Prisma atomic no-op increment0 hoặc reviewed parameterized schema-qualified lock, **không assign stock từ stale read**. Listing lock có thể serialize requests cùng món nhưng bounded tx phù hợp2GB. Ownership preliminary lookup không authorize until rechecked sau lock.

Existing Order lifecycle giữ Order→Listings sorted order; không introduce Listing→existing Order mutation lock từ accept/replay. Listing edit chỉ read active Order guards không write Order. New B cancellation/support must use existing Order-first protocol; PurchaseRequest vẫn ACCEPTED khi Order cancelled, không đổi thành CANCELLED request hoặc expiry. Consent/quote pending actions không chạm existing Order. Reviewer phải test actual PG deadlock/serialization mapping, không coi mô tả lock là proof.

Trong Serializable transaction sau waits lấy fresh DB time (clock_timestamp UTC/millisecond, không transaction-start now cho deadline check); revalidate buyer/seller/auth state, listing type/status/moderation/category/allowCod/available stock, request PENDING/deadline/version, latest quote/Listing price/quantity, active own/seller consent and confirmed selection revisions, Address ownership. Conditional allocation stock>=quantity + latest relevant Listing values, retain PR-2A expectedStock/CAS; failure count0⇒409/rollback. Create exactly one **PREPARING Order và PREPARING OrderItem**, same buyer/seller/listing/qty, authoritative financial/image/name/shipping/collection commitment snapshot. Zero coupons; Order.addressSnapshot required Json nhưng **new linked B chỉ non-PII summary**, nullable addressId allowed meeting; full private frozen selections linked in same commit. Set request ACCEPTED/resolvedAt và binding atomically. No postcommit private-save recovery hack.

P2034 bounded retries theo existing convention (max3), stable key, reread/revalidate fresh time/consents mỗi attempt. Không retry validation/ownership/out-of-stock blindly; map known unique conflicts409/owned replay và raw DB errors sanitized. Two buyers stock1⇒one winner; same request double accept⇒one Order/item/decrement; cancel/expiry/quote/contact withdraw vs accept⇒one legal transition, no partial data. Hide/delete/suspension concurrent action được serializable linearization và invariant tests; committed Order không auto cancelled/restocked sau moderation. New notifications aftercommit, provider failure không undo transaction/PII email payload. No accounting/outbox framework.

Legacy multi-seller/discount/addressSnapshot/fulfillment history giữ; no backfill/purchase-request conversion/global default change. New linked Order mutation routes phải origin-aware deny unsupported legacy shortcuts trước new writes; PR-3D adds named cancel request/approve/reject/failure/verified return actions, actor/reason/time/audit và restock allocated once. SHIPPING refusal/lost/damaged chưa verified resellable không restock; delivered return giữ historical fulfillment và reviewed resolution. Generic status PATCH/ADMIN bypass/raw SQL ordinary support không hợp lệ. Payment collection declaration riêng khỏi fulfillment; DELIVERED không PAID.

### 12.6 Contact/access clocks và cases

Private participant API/UI **chưa có**; proposed GET `/orders/:id/contact` không dùng buyer generic Order response để truyền counterpart PII. Authenticated actor + actual buyer/sole seller/consistent request ACCEPTED + unique committed Order/binding + valid policy/provenance required. No full User/Address entities, querystring phone, public Listing/email payload; no-store success/denial, browser RAM only/on demand/Privacy-L2 generation checks. Own stored profile/history quyền khác counterpart contact grant.

Buyer allowlist seller handover name/phone/necessary instructions; seller buyer SELF name/phone và full address **chỉ requiresDeliveryAddress=true**; meeting agreed information không home address/precise coordinate public. DR-A11 tel/copy UX reusable TransactionContactCard, no Chat/social messaging integration.

Trusted completion/final cancellation clocks nằm new binding/lifecycle event, updated only authenticated verified action/case resolution **cùng Order transition transaction**; không use Order.createdAt/updatedAt or PurchaseRequest ACCEPTED resolvedAt làm completion. Each read DB clock: completed ordinary deny tại exact7d deadline; cancelled counterpart deny ngay commit; financial/history vẫn readable đúng origin/actor. Case exception separate assigned actor/fields/purpose/reason/review/expiry/audit; role ADMIN hay storage hold/case exists không mở access. Audit failure⇒fail closed. PR-3D chưa có thì exception **denied**, không fake assignment từ Gmail thread. Runtime completion vs access-read race phải linearizable; bytes đã disclose/copy ngoài Mamihub không thể thu hồi.

D-PV01 candidate30d storage≠approved7d access; no retention purge/backup expiry thực thi trước legal/owner/ops sign-off và task riêng. Legacy thiếu clock không fake timestamps, L1 legacy-only restrictions giữ. Storage/key/hold/restore design theo packet; restrictions replay trước traffic, không restore revoked/cancelled contact permission từ old backup.

### 12.7 PR dependency diagram và acceptance matrix — tests NOT RUN trong sprint này

```text
Owner design choices + security/privacy technical review + explicit scoped task
  -> PR-3C.1 private/consent schema + storage primitives (no public endpoints)
       -> PR-2C.2 buyer selection/create/list/cancel/replay + explicit expiry guard
            -> PR-3A.1 seller reject/structured quote + buyer confirm/withdraw
                 -> PR-3A.2 atomic accept + PREPARING Order/item/private binding
                      -> PR-3C.2 participant contact API/UI + access clocks
PR-3A.3 expiry restart/batch/reconciliation follows C2, must finish before activation
PR-3A.4 cart revision/ABA backend migration+writes BEFORE cart-submit frontend
PR-3D narrow assigned cases/cancel/return/audit -> case exceptions/support activation
All above + legal/notice/provider/support/key/backup evidence -> PR-6 release checks
```

Không gộp quote/confirm vào C2 chỉ vì requirement gọi chung: C2 owns buyer create/read/cancel,3A.1 owns seller quote/buyer confirm; dependency foundation giống nhau. Có thể đề nghị split storage primitives khỏi schema trong3C.1 nếu task hẹp cần, không tự thêm gate exception. **C2/3A hiện BLOCKED**, diagram không authorization.

| PR | Expected files/migration boundary | Acceptance/tests/rollback requirement |
| --- | --- | --- |
| 3C.1 | Forward schema/migration + verifier/private-schema PG tests; reviewed private storage service/crypto helpers trong scope riêng. No C1/history edits | Full15+new history, FK/unique/RLS/grants, encrypted payload/AAD/tamper/key versions, no financial/core PII; nullable legacy/history hashes unchanged; no mounted endpoints. Additive schema retained on rollback, no data drop/key destruction. |
| 2C.2 | New buyer module/strict DTO/owned selectors/serializers/tests; own selection capture adapter. Core create fields đủ, consent/selection FKs cần3C.1 | SELF/unsupported/coupon rejection, stable key/body replay/lost response/dedup/active Order guard/expiry, zero stock/Order writes, no PENDING counterpart PII, concurrent create/edit; current guards/sandbox collect suite. Disable new writers, preserve rows/replay. |
| 3A.1 | Quote/confirm/withdraw controller/service/events; no Order creation | Revision/contact change vs confirm/withdraw; no stale approval/TTL extension/no seller partial qty; bounded authoritative amounts/COD declaration; no counterpart contact reveal. Keep events on rollback. |
| 3A.2 | Acceptance writer/origin gates/order snapshot/binding/notification tests | stock1 two buyers; same/different retries; accept vs listing edit/hide/delete/suspend/cancel/expiry/quote/withdraw; exactly-one item/Order and before-after stock rollback; PREPARING explicit; no precommit disclosure; legacy lifecycle preserved. Freeze B writes rather than old creator bypass. |
| 3A.3/4 | Bounded startup expiry process; cart additive revision migration/writer + frontend per-item submit | Restart overdue catch-up/no stock release, clocks after waits; partial cart success/failure/reconcile and remove/recreate ABA guarded. No seller-group/all-seller lockstep. |
| 3C.2 | Private endpoint/serializer/TransactionContactCard/route state | BuyerA/B,sellerA/B,ADMIN denied without case; accepted commit/no-store/error tests, exact7d/cancel/trusted clocks, no PII persistent storage/log/email/cache, tel/copy states; L1/L2 regressions. Disable contact UI/access on rollback, no broadened API. |
| 3D | Reviewed forward narrow case/grant/audit/resolution fields + named actions | Specific assignment/audit/field scope/expiry/revocation; support when suspended; cancel vs ship, actual resellable return vs duplicate/restock once, free recovery independent; privacy hold≠read grant. No generic status override/accounting/ticket cluster. |
| 6 | Coordinated release/cutover/restore/runbook/smoke artifacts | Reviewed public notice/real inbox/provider/keys/backup/SLA capability/legal obligations, concurrency/privacy tests, rollback compatible with linked B writes. No legacy POST/orders policy bypass. Owner release authorization separate. |

### 12.8 Proposed implementation gate vs activation gate

**Implementation gate proposal để owner review:** approved policy cho scope PR; backend/security/QA-reviewed concrete fields/routes/invariants; guarded synthetic sandbox; additive/backward compatibility/rollback; no external exposure; explicit authorization từng PR. Legal/ops chưa verified thì scope chỉ design/synthetic foundation theo exception được owner giao, không live personal-data capture. Đây **không thay registry full1B rule** hoặc cấp exception ở sprint này.

**Activation gate:** working capture/consent/quote/private access/lifecycle/security/concurrency tests; reviewed actual notice URL/policy and legal basis; verified support inbox/operator/coverage/SOP/rights and incident deadlines; reviewed provider/region/contract/filings obligations, runtime key recovery/rotation/TLS/grants/backups/restore restrictions; production deployment/release approval. Manual operation chưa có capability evidence không tính COMPLETE. Contract review là specification, không implementation/test/legal sign-off.

**Verdict sau AUTH-TRIAGE-02 13/10/2026:** physical private foundation DR-T07 giữ nguyên, §12.2 ghi boundaries; **PR-3C.1 COMPLETE sandbox scope** sau targeted/full×2 browser/security/PG/unit/E2E/release/build evidence ở baseline20. Actual keys/case/retention/support/privacy inputs vẫn cần D-PV01–04/named sign-off; CONTRACT-01 activation BLOCKED, Gate1B NOT COMPLETE, PR-2C.2/3A BLOCKED, Production NO-GO. Không tự giao writer/capture/contact PR tiếp theo. Approved1B/DR-A11–13 và COMPLETE1A/2A/2B/2C.1/Privacy-L1/L2 giữ nguyên; baseline19 failure history không rewrite.

### 12.9 PR-2C.2 — authorized buyer sandbox contract (13/10/2026)

**DR-T08 scoped exception**, không activation/full1B closure. Source `src/modules/purchase-requests/` có service/controller/DTO; module registration và synthetic policy factory **chỉ ở test/sandbox-purchase-requests.module.ts**. Production AppModule không import, không generic env flag bypass; real JWT/session guard và no-store middleware trong isolated app. [API contract](../mamihub_back-end/docs/API.md) ghi methods/DTO/status/response; [baseline21](BASELINE_TEST_REPORT.md) là authority cho kết quả thực chạy.

- Create: validate strict SELF declaration/affirmative consent/version, quantity1–99, SALE/ACTIVE/notdeleted/category visible/active participants/allowCod/stock/Int money bound. Derive seller/product/price/image từ locked Listing; reject own Listing, active allocated OrderItem cho cùng buyer+Listing. PENDING không reserve/decrement, đổi Listing state, clear cart, tạo Order/Item hoặc gửi notification.
- Staging: `stageBuyerSelection` là **internal own-only adapter, không HTTP endpoint**. Name/phone tự khai báo hoặc snapshot từ owned/notdeleted Address; home delivery yêu cầu owned Address, meeting không fake home Address. Ownership/name equality giữa frozen selection và Address là integrity check, không identity/verified-phone proof. Caller giữ selection reference/version ổn định trước retry; create không ngầm staging lại. Create revalidates frozen address/contact khớp current owned Address; material change cần new selection. Current meeting request chưa có coarse area scalar; không đưa free-text meeting information vào generic response. Structured meeting-area/quote flow thuộc PR-3A.1.
- Atomic transaction: create Request → claim selection một lần → append BUYER_REQUEST SELF event qua existing store; cùng commit hoặc rollback toàn bộ. Không sửa crypto/envelope/SQL16/exact copies. Actor/time/digest do server và existing SQL trigger xác định; request consent không phải commercial quote confirmation. Policy mặc định unpublished fail closed503; synthetic factory xác minh target/marker qua `verifyTestDatabase`, không exported production activation config.
- Fingerprint canonical versioned tuple `mamihub-purchase-intent-v1`, listing/qty/opaque selection ID+version/SELF assertions/policy/optional owned Address reference. Không phone/street/hash riêng tư; requestKey không nằm trong fingerprint. Same owned key + same valid intent trả original/effective state201 dù Listing đã đổi hoặc Request terminal; no new evidence/TTL/state/quote. Different valid intent409. Different key/live pending pair409 với own `requestId`; foreign reference không lộ. Terminal deliberate intent cần key và selection mới + eligibility/allocated-order checks.
- Locks: Users FOR SHARE sorted ID → Category FOR SHARE → Listing FOR UPDATE → pending Request CAS → private claim/evidence. Schema-qualified allowlisted adapter schema, parameterized IDs; re-read eligibility sau waits. Read allocated Order predicate, không lock/mutate existing Order. Address APIs hiện khóa User FOR UPDATE trước Address mutation nên participant lock serialize với writer đó. Cancel chỉ User SHARE → own Request UPDATE, **không Request→Listing**. Concurrent hidden/category/suspension/edit tests chứng minh actual blocker PID; không suy từ Promise.all.
- Serializable tối đa3 attempts: P2034, hoặc **P2010 đúng PostgreSQL40001** (Prisma7 raw query `meta.driverAdapterError.cause.originalCode` hoặc `meta.code`). Không retry P2002/FK/CHECK/semantic conflict/cipher failures. Existing private-store wrapper vẫn sanitize race409; losing cross-listing claim rollback toàn transaction, caller dùng same intent/key để retry. Static sanitized409 khi khác lỗi; no secrets/logs/network/provider call trong transaction.
- Fresh UTC DB `clock_timestamp()` milliseconds sau waits, paired createdAt/expiresAt exact48h. Create fresh key CAS EXPIRED stale pending trước slot reuse. Own read/replay là effective-expiry projection, không mutate hay renew; cancel overdue commit EXPIRED với fresh resolvedAt. Cancel valid PENDING→CANCELLED; repeated CANCELLED/EXPIRED trả current state200, ACCEPTED/REJECTED409. Foreign/missing404, no ADMIN bypass; no stock release. Failed new-create rollback có thể để stored overdue row còn PENDING nhưng reads vẫn EXPIRED; startup/periodic catch-up deferred PR-3A.3.
- Read allowlist và bounded pagination giữ internal Address/selection/envelope/consent/User ngoài response; only own rows. No private contact endpoint, no seller action/quote/accept/confirmation, no Order/contact binding/7-day/case/purge. Historical/financial/legacy source không thay. Buyer capture đã test trên synthetic policy **không LIVE**, CONSENT-01 publication/basis và activation contract vẫn pending.

**Rollback/compatibility:** không migration/schema changes/backfill; ngừng mount isolated test module là ngừng API. Production app/checkout và legacy readers không đổi. Giữ append-only synthetic evidence đúng foundation; sandbox cleanup chỉ owned fixture schema qua guard, không row rewrite/drop production. Future production mounting/cutover cần separate authorization/review/test contract; tại baseline21 PR-3A chưa được giao, được supersede chỉ scope3A.1 dưới đây.

## 12.10 PR-3A.1 actual quote/confirmation contract — sandbox only, 13/10/2026

Owner DR-T09 cấp scope riêng; không mở full1B/activation. API routes/DTO/status tại [backend API](../mamihub_back-end/docs/API.md); evidence/failed attempts và completion tại [baseline22](BASELINE_TEST_REPORT.md). Production AppModule không import; isolated test module giữ real JWT/session, guarded synthetic policy và no-store trước guard/filter. Không env activation flag.

### Terms, revisions and privacy

- Seller own list/detail/reject/quote; buyer own confirm/delivery-selection; shared withdrawal action chỉ đúng participant rút evidence của mình. Foreign/nonexistent404 indistinguishable; ADMIN không bypass. Suspended actor401. Bounded pagination, strict bodies/query, no coupon/raw contact/server-owned fields.
- Quote dùng creation snapshot unitPrice/quantity, integer-safe Int32 subtotal/total, discount0, fee do seller đề xuất. Current Listing price hoặc productName khác snapshot409 new intent; chưa hỗ trợ repricing. SELLER_DELIVERY+false là meeting; MANUAL_CARRIER+true+collectorCARRIER+declaredCODtrue là carrier. Declaration không PAID proof. No third enum/default30k/partial qty.
- First quote revision1; material terms/references thay đổi tăng revision và clear buyerConfirmedRevision/confirmedAt. Fingerprint canonical non-PII `mamihub-quote-v1`: request, price, qty, method/mode/fee/allowlisted collection, coarse area, opaque Address/selection versions, buyer and reserved seller consent IDs, policy. Không hash phone/street. Internal reserved seller event ID được bind trong same transaction, không REST-authoritative event ID.
- Unchanged valid quote replay không ghi event/revision mới, không clear valid confirmation. Buyer replay cùng latest revision/fingerprint/selection và current valid confirmation không tạo duplicate event. TTL never renew. Missing/unpublished policy fails closed cho new affirmative grants; withdrawal không phải grant mới.
- Selection staging là internal own-only adapter: immutable encrypted next version; không public capture/decrypt route. Buyer replacement requires SELF declaration/exact buyer consent; clear confirmation, advance complete quote revision, old seller consent stale nên seller phải quote/consent lại. After complete quote, buyer không tự đổi delivery mode; cần seller proposal trước. Full Address chỉ lấy owned/notdeleted, frozen values revalidated; ownership/equality không identity verification.
- Consent events giữ exact v1/digest server-owned: BUYER_REQUEST, SELLER_HANDOVER, BUYER_CONFIRMATION (predecessor=current buyer event), WITHDRAWAL (predecessor=current own event). confirmedAt dùng exact server event time. Current buyer event chọn highest selection version, không fallback old withdrawn evidence. Withdrawal append-only+clear confirmation, không cancel/delete/restock; repeated replay unchanged. Existing SQL16 chỉ cho consent writes trên unexpired PENDING; terminal/post-expiry privacy handling deferred support contract, không mở policy mới.
- Generic views chỉ commercial allowlist; no raw User/Address, opaque selection IDs, consent records hoặc envelope/key metadata. No counterpart contact, even confirmed. Buyer list giữ compact C2 shape; detail/seller list có revision/quote/confirmation metadata. Action hints không authorization proof.

### Ordered transaction and proven concurrency

Sorted Users SHARE → Category SHARE → Listing UPDATE → Request UPDATE → sorted owned Address SHARE → input own selection UPDATE → append-only evidence/claim. Request lookup trước locks chỉ discover references; revalidate category/owner/current eligibility sau locks. Cancel C2 chỉ User→Request, không reverse Listing lock. No provider/network inside transaction. Shared bounded Serializable retry tối đa3 chỉ P2034 hoặc P2010 underlying40001; semantic/FK/CHECK/unique errors không blanket retry, responses sanitized.

**Verified freshness correction:** User SHARE serialize với AddressService writer nhưng không tự refresh Address snapshot trong Serializable. Explicit owned Address FOR SHARE trong C2 stage/create và quote staging/confirmation phát hiện concurrent Address row change và buộc40001 retry; sau retry frozen selection/current Address mismatch409. PG test chứng minh writer blocker PID và actual Address.phone update, không dựa vào Promise.all. Fresh UTC DB clock sau input locks, trước write; deadline signal commit CAS EXPIRED rồi trả409, không rollback expiry mất đi. SQL trigger là defense bổ sung; không sử dụng transaction-start time cho deadline.

New PG32 cases include quote/quote, quote/confirm/cancel/reject, confirmation/withdraw/replacement, rollback/replay, six actual blocker-PID waits (price edit, hide, type conversion, seller suspension, Address update, expiry). Full final state/evidence counts/inventory/Order/Binding checked. No final acceptance concurrency claimed: stock1 allocation/two accept/exactly-one Order/Item thuộc PR-3A.2.

### Future acceptance dependency and rollback

Read-only `confirmationEvidence(tx,row)` checks latest active parents/revision/fingerprint and current nonwithdrawn confirmation at exact stored server time. **Không** seller authorization, complete eligibility, current Address integrity, stock allocation or private access capability. Future PR-3A.2 phải gọi dưới ordered locks và revalidate toàn bộ actor/Listing/Address/clock/consent; atomic Order+Item+stock+ACCEPTED+private binding, response-loss replay cần tests riêng. Chưa được giao PR này.

No schema/migration/crypto/exact copy changes;16 historical SQL giữ nguyên. Shared helper extraction/Address locking và optional reserved server event ID là narrow compatibility changes. Rollback bỏ test-only registrations/code layer, giữ existing evidence/schema; không restore/drop production rows. Chưa live policy/capture/contact/7-day/support/retention/key operations; CONSENT-01 activation/publication PENDING, PRIVACY-01/SUPPORT-01 PENDING, CONTRACT-01 activation BLOCKED, full1B NOT COMPLETE, Production NO-GO.


## 12.11 PR-3A.2 atomic acceptance contract ? scoped sandbox authorization, 13/10/2026

Owner task ?MAMIHUB CODEX BACKEND PARALLEL SPRINT / PR-3A.2? supersedes earlier unassigned/BLOCKED statements only for local working tree and guarded PostgreSQL implementation. Exactly3 agents: read-only Transaction Architect, read-only Consent & Privacy Reviewer, new-test-file-only PostgreSQL QA. Main owns writer/integration/docs/runner and every sandbox execution. No production permission or migration expansion.

Actual API/service contract: [backend API](../mamihub_back-end/docs/API.md), `PurchaseAcceptanceService.accept(actor,id,SellerAcceptDto)`. ?12.5 invariants apply: explicit PREPARING Order/item, authoritative original commitment plus buyer-confirmed shipping, zero discount, stock CAS and ACCEPTED/resolvedAt plus mandatory private binding in one Serializable transaction. No default legacy30k, fake meeting Address, payment inference or postcommit binding operation. Supported event writers atomically invalidate confirmation/increment request version under Listing?Request locking. No existing Order update lock from acceptance/replay; linked Model B mutation is denied at legacy OrdersService.lockedOrder before writes.

Latest evidence helper is supplemented with exact digest/SELF/selection provenance, both encrypted frozen payload validation, current Address SHARE/ownership/contents/coarse-area validation and database clock after waits. Replay requires authorized seller and exactly-one compatible financial Order/item/binding; stale preconditions/Listing availability/deadline never allocate again. SQL/client/history16 unchanged; no schema blocker identified. Actual results and retained failures are recorded in [baseline23](BASELINE_TEST_REPORT.md).

The scoped implementation does not activate contact reads/UI, scheduler, cart revision, case/return/support, purge, real keys or production. Gate1B NOT COMPLETE; CONSENT-01 publication PENDING; PRIVACY-01 PENDING; SUPPORT-01 verification PENDING; CONTRACT-01 activation BLOCKED; Production NO-GO.
