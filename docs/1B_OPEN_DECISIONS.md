# Mamihub — Gate 1B approval review và open blockers

**13/10/2026 ? PR-3A.2 scoped authorization (DR-T10):** Owner direct ?MAMIHUB CODEX BACKEND PARALLEL SPRINT / PR-3A.2? grants local working tree + guarded PostgreSQL atomic seller acceptance, exactly3 subagents, no production deployment. [Spec12.11](PR_2C1_IMPLEMENTATION_SPEC.md) / [baseline23](BASELINE_TEST_REPORT.md) record actual contract/results; prior unassigned/BLOCKED3A.2 statements remain historical. No new migration, frontend activation/contact API/UI, scheduler/cart/support/retention/key operations or next PR. Full Gate1B NOT COMPLETE; CONSENT-01 publication/PRIVACY-01/SUPPORT-01 verification PENDING; CONTRACT-01 activation BLOCKED; Production NO-GO.

**13/10/2026 — PR-3A.1 sandbox exception:** [DR-T09](PRODUCT_DECISIONS.md) cho phép quote/confirmation/own withdrawal layer; actual contract [spec12.10](PR_2C1_IMPLEMENTATION_SPEC.md), evidence [baseline22](BASELINE_TEST_REPORT.md). Synthetic seller consent/buyer confirmation được kiểm thử, không LIVE/công bố/privacy sign-off. PR-3A.2 chưa được giao và BLOCKED; các câu full PR-3A blocked cũ không phủ nhận exception chỉ cho 3A.1. CONSENT-01 activation/publication PENDING, PRIVACY-01 PENDING, SUPPORT-01 verification PENDING, CONTRACT-01 activation BLOCKED; D-PV01–04 giữ trạng thái cũ, full1B NOT COMPLETE, Production NO-GO. Chưa có final acceptance/contact endpoint/7-day runtime/support grants/key recovery hoặc retention.

**13/10/2026 — PR-2C.2 scoped authorization, không full1B closure:** [DR-T08](PRODUCT_DECISIONS.md) cho phép buyer writer/read/cancel/replay và synthetic SELF capture trong guarded sandbox/test application. Consent event capture đã có thể kiểm thử ở scope này, **không LIVE**, không publication/basis sign-off; ordinary contact access/7-day/case/key operations chưa implement. D-PV01–04 PENDING ngoài scoped street decision; CONSENT-01 publication/basis PENDING, PRIVACY-01 PENDING, SUPPORT-01 verification PENDING, CONTRACT-01 activation BLOCKED. Full1B NOT COMPLETE, PR-3A BLOCKED, Production NO-GO. Các blockers C2 lịch sử chỉ được supersede trong scope riêng được owner giao; không mở seller/contact gates. Evidence: [baseline21](BASELINE_TEST_REPORT.md).

**Current AUTH-TRIAGE-02 evidence13/10/2026:** verified password-change SPA/old-guard navigation race đã sửa riêng tại success handler bằng fresh same-origin login document sau session/cache revocation. [Baseline20](BASELINE_TEST_REPORT.md):2 consecutive full browser12 PASS, release74 PASS/5 archived SKIP và all required sandbox regression PASS. **PR-3C.1 COMPLETE foundation working tree/sandbox**, supersedes completion blocker của baseline19; không đổi 11/DR-A approvals. Live consent capture/publication, PRIVACY-01/D-PV01–04, real keys/backup/support operations vẫn PENDING/BLOCKED; full1B NOT COMPLETE, C2/3A BLOCKED, Production NO-GO. Không tự giao writer/contact PR tiếp theo.

**Final PR-3C.1 evidence13/10/2026:** foundation đã implement và SQL/crypto regression PASS; PR completion **BLOCKED** bởi full browser actual API password-change URL mismatch11 PASS/1 FAIL (2 full runs), dù isolated1 PASS. [Baseline19](BASELINE_TEST_REPORT.md) không coi scoped schema/evidence storage là live consent, full1B sign-off hoặc baseline xanh. Cần separately authorized browser/auth triage; privacy/legal/ops blockers không được đóng hoặc mở writer gates.

**PR-3C.1 scoped update13/10/2026:** owner cho phép private contact/consent foundation trong working tree + guarded sandbox, không full1B unlock. Source có 3 private tables, authenticated encryption với injected synthetic keys và internal own-only primitives; [spec§12.2](PR_2C1_IMPLEMENTATION_SPEC.md)/[baseline§19](BASELINE_TEST_REPORT.md) phân biệt SQL/storage tests với capture/contact runtime chưa LIVE. Không HTTP controller/module mounted, không private field vào Order JSON. CONSENT-01 capture/publication, PRIVACY-01, SUPPORT-01 verification vẫn PENDING; CONTRACT-01 activation BLOCKED. D-PV01–04 không được blanket approved, retention/backup candidates không thực thi. Gate1B NOT COMPLETE, C2/3A BLOCKED, Production NO-GO; mọi approvals/completed PRs trước giữ nguyên.

**Privacy-L2 COMPLETE scoped working tree/sandbox — baseline18:**12 session/cache,547 backend unit,110 PG,19 HTTP,12 actual browser,73 release PASS;5 archived skips giữ đúng classification và115 unit opt-in/archived skips; lint/type/build/safety PASS. Role-change/late-response/private-state/browser-street tests đã chạy, không thêm approval cho legal retention/provider/keys/support/publication. Auth hardening không làm CONSENT-01/PRIVACY-01/SUPPORT-01/CONTRACT-01 COMPLETE. Gate1B NOT COMPLETE, C2/3A BLOCKED/NO-GO. Không PR tiếp theo tự mở khóa.

**Privacy-L2 scoped evidence12/10/2026:** owner cho phép auth/session/private cache/browser street hardening riêng, không Model B hoặc full1B exception. Runtime projection chỉ persist JWT token fields; private cache isolation theo generation + old-response guards, auth boundary dọn cache/state; browser street cleanup chỉ exact Mamihub listing-address prefix, coarse province/ward có thể giữ. Xem [baseline§18](BASELINE_TEST_REPORT.md) cho kết quả thực chạy. D-PV01 street-persistence subchoice APPROVED đúng task này, không blanket retention/legacy database deletion. D-PV02–04 và CONSENT capture/publication/PRIVACY/SUPPORT verification/dependent CONTRACT activation vẫn PENDING/BLOCKED. Gate1B NOT COMPLETE, PR-2C.2/3A BLOCKED, Production NO-GO; exact consent copy/version/SELF_ONLY/DR-A11 và completed PRs không thay.

**Privacy-L1 final evidence12/10/2026 — COMPLETE working tree/sandbox:** baseline17 ghi unit547 PASS/115 SKIP, PostgreSQL110 PASS/5 archived SKIP, HTTP19 PASS, actual browser11 PASS, release68 PASS/5 archived SKIP, FE/BE lint/type/build PASS và no-schema preservation. Scope chỉ legacy read projections/detail/consumers. PRIV-001 và Order subset PRIV-002 được xử lý, không đóng PRIV-003/overall PRIVACY-01 hoặc broader admin User/report/privacy risks. Không mở full1B/C2/3A, không duyệt D-PV01–04 retention/keys/legal/operations, no deploy/Privacy-L2 continuation.

**Privacy-L1 scoped implementation12/10/2026:** owner cho phép legacy Order read minimization trong working tree/sandbox, không yêu cầu blanket D-PV01 approval cho phạm vi đã giao. Seller summary bỏ contact; narrow seller detail chỉ uniform PREPARING/SHIPPING legacy group + authenticated ownership, terminal/invalid/mixed/linked Model B fail closed; admin Order responses không address hoặc buyer email, chưa có sensitive case read. Đây không7-day Model B enforcement, consent/live notice hoặc support/legal verification. Baseline17 giữ final evidence khi hoàn tất. D-PV01–04 cho retention/keys/operations/broader policy vẫn PENDING, full1B NOT COMPLETE; C2/3A BLOCKED/NO-GO, PR-1A/2A/2B/2C.1 COMPLETE giữ.

**PRIVACY-01 packet12/10/2026:** [source risks/inventory/retention/access/technical PRs/tests](PRIVACY_01_REVIEW.md), [4 quyết định cần owner/legal/operations duyệt](PRIVACY_01_OWNER_DECISIONS.md), [notice tiếng Việt DRAFT](MAMIHUB_PRIVACY_NOTICE_DRAFT.md). Review xác minh legacy seller/admin snapshot exposure và persistent own street storage; không xác minh production data leak. Retention30d/backup14d là candidates,90d/30d cũ vẫn không approved; không purge permission. NĐ356 Điều5 rights-request deadlines cần SOP riêng, **khác** business support acknowledgement target1B-10; không tự thay approval cũ. Legal applicability/provider regions/keys/restore/publication/support còn thiếu. PRIVACY-01 vẫn PENDING/NEEDS LEGAL REVIEW, Gate1B NOT COMPLETE/C2/3A BLOCKED/NO-GO; không approval hoặc scoped exception mới.

**Support operating update12/10/2026 — DR-A13 APPROVED APPROACH:** dedicated existing Gmail SMTP sender/support inbox, admin manual replies; future authorized domain sender/support split via config/provider/DNS. Source email-config implementation adds optional MAIL_REPLY_TO/SUPPORT_EMAIL and public VITE_SUPPORT_EMAIL CTA; not an inbound service/ticket/Chat/buyer-seller email relay. **SUPPORT-01 verification PENDING**, no actual credentials/mailbox value, send/receive/public-live email/operator/hours/case-SOP/capacity proof from task. No mail sent/inbox read. Previous “channel process not approved” chỉ proposals trước DR-A13; exact operating approach closed, evidence/case execution pending. SELF/3 exact copies/DR-A11/core COMPLETE và full1B/C2/3A gates giữ.

**Current supersession 11/10/2026 — DR-A12 SELF_ONLY RECIPIENT APPROVED.** Owner direct “Finalize CONSENT-01 for SELF_ONLY MVP”, mục2–4/6, đã duyệt SELF_ONLY +3 exact copies và `mamihub-transaction-contact-v1` content identifier, **NOT LIVE/NOT IMPLEMENTED**. Current split statuses/DTO/capture contract ở mục3; third-party proposal cũ ở mục7 chỉ lịch sử **DEFERRED/OUT OF MVP**, không bắt buộc resolve cho SELF_ONLY. Các observations về chưa approve copy trước đây được supersede, không sửa approval11 records/DR-A11. PR-1A/2A/2B/2C.1 COMPLETE giữ; migration15/33 tests không touched. Full1B NOT COMPLETE, PR-2C.2/3A BLOCKED, Production NO-GO.

**Supersession 11/10/2026 — DR-T06:** chủ dự án đã giao ngoại lệ **PR-2C.1 CORE SCHEMA ONLY**, working tree/sandbox. Các review “PR-2C.1 BLOCKED/no scoped unlock” dưới đây là lịch sử trước authorization này. Core implementation/tests không đóng CONSENT-01, PRIVACY-01, SUPPORT-01 hoặc CONTRACT-01 activation. **Gate 1B NOT COMPLETE; PR-2C.2/3A BLOCKED; Production NO-GO.** 11 approvals và DR-A11 giữ nguyên. [Registry](PRODUCT_DECISIONS.md), [baseline mục 15](BASELINE_TEST_REPORT.md) và [schema spec](PR_2C1_IMPLEMENTATION_SPEC.md) ghi scope/evidence.

Review **11/10/2026**. Authority: chỉ dẫn trực tiếp của chủ dự án **“Gate 1B Approval Registry, Technical Review & PR-2C.1 Preparation”**, mục2, ngày11/10/2026. [PRODUCT_DECISIONS.md](PRODUCT_DECISIONS.md) là registry chính thức; [schema/review spec](PR_2C1_IMPLEMENTATION_SPEC.md) và [roadmap](PRODUCTION_FIX_PLAN.md) giữ technical gates.

**11/11 records APPROVED trong đúng business scope dưới đây. Gate: APPROVED WITH OPEN BLOCKERS / NOT COMPLETE.** Approval không chứng minh support inbox/staff/SLA/consent policy đã tồn tại, không cấp phép retention purge hoặc migration. Quyết định10/10 về Model B/per-Listing/48h/no Chat/no Coupon/atomic whole-quantity allocation giữ nguyên. PR-2A/2B COMPLETE working tree, không thay source/test/history.

**Update Contact Handover UX11/10/2026:** DR-A11 APPROVED theo owner direct “Finalize Contact Handover, Resolve Gate1B Blockers & Prepare PR-2C.1”, mục3/4/9: details contact sau final accepted commit, call/copy, delivery-address conditional, participant backend gate/consent,7d ordinary access/case exception/no Chat. Exact consent/candidate live version/third-party recipient mechanism/privacy execution/support operations **không được approve bằng UX decision này**. Mục3/4/5 cập nhật draft và verification packet; spec mục11 giữ API/UI/activation tests.

## 1. Approved Decision Records

Mỗi record có date **11/10/2026**, source **owner direct instruction mục2, heading tương ứng 1B-ID**, scope **Production MVP business contract, chưa implementation**. Phạm vi loại trừ và các subdecision PENDING ghi rõ trong từng dòng; không approve toàn bộ old proposal nguyên văn.

| ID | Status, approved scope và amendments | Điều chưa được coi đã xong / acceptance sau implementation |
| --- | --- | --- |
| 1B-01 | APPROVED: seller tổ chức/ứng ship/thu tiền hoặc carrier thực hỗ trợ COD thu hộ; seller theo dõi remit theo thỏa thuận; buyer trả đúng total đã confirm, no extra charge sau Order, no wallet/escrow/accounting integration | Snapshot collector/fee/confirmed terms; capability chỉ seller declaration, không carrier verification giả. Self/meeting seller thu; carrier không hỗ trợ không cho quote COD carrier. Tests no double ship charge |
| 1B-02 | APPROVED: logistics và cash declarations tách; DELIVERED≠PAID; actor/time/reference thực nếu có; buyer confirm received; giao fail không restock/debt/refund/extra fee | Không thêm payment enum/verified-balance engine; label claim khác confirmed receipt, không suy remit từ delivered. Tests failed delivery no inventory release |
| 1B-03 | APPROVED amended: buyer recipient name/phone, seller handover name/phone; full address chỉ giao tận địa chỉ; direct meeting không bắt home address; pending coarse area, private final accepted participants; no account-phone verification inference/public unnecessary PII | Mapping direct meeting→SELLER_DELIVERY + address requirement flag reviewed trong spec, chỉ2 methods, không third enum. Exact consent copy/process vẫn CONSENT-01 |
| 1B-04 | APPROVED principles: owner consent version/actor/time/transaction/revision; ordinary post-completion contact view tối đa7 ngày; cancel không cắt quyền cần thiết của active return/support actor; exception case-specific reason/auth/audit, không mở contact cho tất cả | **90d private retention chưa approve**; no hard-delete/purge/backup expiry/legacy rewrite. Legal/case/history/backup execution và exact wording/live policy version PENDING. Cancel ordinary visibility revoke, required case-authorized access giữ theo contract riêng |
| 1B-05 | APPROVED: own buyer cancel pending/own seller reject;48h server expiry; unavailable/stock thiếu/hidden giữ pending đến deadline, accept blocked; không auto reject/restock/quantity edit/Order; restore eligibility trong48h revalidate quote; terminal không reopen | Backend deadline sau waits + CAS; expiry commit không mất vì API conflict rollback. No SALE48h rule cho FREE/legacy Orders |
| 1B-06 | APPROVED: active buyer+Listing dedup; same key/body original current resource, different body409; different key+pending409 owned reference; no alias/no renewal; active allocated Order cùng buyer+Listing chặn duplicate; terminal deliberate new intent nếu eligible; accept retry no double stock/Order/leak | Partial pending pair index + active Order service predicate, stable key retained;200/201 replay envelope là technical contract recommendation, không source existing. Same-key lookup trước eligibility |
| 1B-07 | APPROVED: one accepted request→one Order/item, explicit PREPARING reviewed; legacy multiseller preserved; seller method/fee + buyer latest confirmation; material price/qty/delivery/contact/collection invalidates, unchanged no extra confirmation; per-Listing independence, no group/partial reduction; cart clear successful/reconciled matching qty/version only | Existing CartItem không revision; new Order/item phải cả2 PREPARING. Fields/indexes/nullable address/PII storage theo spec; tests per-item failures/ABA/requotes/legacy compatibility |
| 1B-08 | APPROVED amended: buyer yêu cầu cancel accepted-unshipped; seller agree/refuse reason hoặc cannot-fulfill cancel reviewed; support nếu im lặng, **không auto cancel/restock do silence**; final cancellation allocated release once, atomic vs SHIP | No new accepted deadline. New named reason/audit commands phải distinguish origin; không reuse legacy seller REJECT thiếu reason như contract B đã xong |
| 1B-09 | APPROVED: shipping/refusal không restock; actual returned+verified resellable, allocated qty once; no new partial returns; lost/damaged/unverified no restock; no auto refund/fees; post-delivery support resolution giữ fulfillment history; relist moderation/no autoACTIVE | Exact outcome/resolution/release marker schema/actions technical review trước3D; not generic status rewrite. Legacy received-return source không tự có proof policy mới |
| 1B-10 | APPROVED amended:72h recommended reporting, **không hard cutoff**, late review;2 business days acknowledgement target, **không unconditional promise**; SLA chỉ publish khi channel/staff/capacity có thật; assigned admin/case audit, no arbitrary PATCH/impersonation/payment confirmation | SUPPORT-01 actual email/URL/person/capacity/public policy và case access/retention PENDING; old7-day resolution target chỉ proposal, chưa operational promise |
| 1B-11 | APPROVED: free accepted no timeout/no-show không abandonment proof; consensus no-handover cancel workflow, missing consensus assigned admin evidence; verified handover complete/no-handover cancel; hide no auto reject PR-2B; deliberate reopen/reselect eligibility/moderation, no auto restock/reassignment/rejected resurrection/SALE TTL | Separate recovery actions sau3B/case contract, giữ standard free type/eligibility guards; no Order/Cart/PurchaseRequest overload hoặc hidden→ACTIVE side effect. Tests privacy exceptions/cancel/complete races |

Approved principles không phải code đã có. Physical storage/enums/endpoints trong spec vẫn technical proposal/NOT IMPLEMENTED, không source feature. Counterpart private contact trước accepted vẫn bị cấm; ordinary access sau canceled khác authorized necessary return/support exception.

## 2. Open subdecisions / blockers

**Closure sprint13/10/2026:** reuse existing D-PV01–04/CONSENT-01/SUPPORT-01/CONTRACT-01, không thêm blocker IDs hoặc hỏi lại approvals. [Packet§1–5](PRIVACY_01_OWNER_DECISIONS.md) tách4 owner design choices khỏi named legal/security/operations evidence; [spec§12](PR_2C1_IMPLEMENTATION_SPEC.md) chỉ ra private/consent foundation→request/quote/confirm→accept→contact/cases→release và cart ABA dependency. CONTRACT-01 technical packet prepared, **activation BLOCKED**, consent capture/publication và support verification PENDING. Stage mới chỉ đề nghị, full1B NOT COMPLETE, C2/3A BLOCKED/Production NO-GO; không tự thêm scoped exception hoặc claim legal verification.

| ID | Status / bằng chứng | Cần hoàn tất / phạm vi bị chặn |
| --- | --- | --- |
| CONSENT-01 | SELF_ONLY/3 copies/content identifier OWNER APPROVED DR-A12; overall NOT COMPLETE, capture/reconfirmation NOT IMPLEMENTED và notice/publication/basis PENDING | Review/authenticated server evidence + own selection/quote binding/revocation; reviewed actual notice URL/live policy configuration và tests. THIRD_PARTY deferred/out of MVP, không requirement để mở SELF_ONLY. Blocks full1B/acceptance/private activation |
| PRIVACY-01 | PENDING legal/operational review:90d retention/30d backup chỉ old proposals; legal review chưa thực hiện, jurisdiction/basis chưa xác nhận; legacy Order.addressSnapshot chứa wide Address fields | Chốt data inventory/purpose/legal retention/active case holds/legacy/backup restore/redaction + approval execution. Không purge/hard-delete/cron hoặc deadline mặc định. Blocks3C/3D/activation/full1B |
| SUPPORT-01 | APPROVED operating approach DR-A13: one existing Gmail for sender/support, admin manual reply; future config domain split. Verification PENDING: actual inbox receipt/public email/operator/hours/capacity unverified | Owner/admin configure actual SUPPORT_EMAIL/MAIL_REPLY_TO/VITE_SUPPORT_EMAIL, prove send/receive and public CTA manually when authorized; named operator/hours/suspended-user/cancel/failure/return/dispute SOP + case auth/audit/capacity. No fake inbox, no SMTP sender inference or unconditional SLA. Blocks3D/recovery/activation/full1B |
| CONTRACT-01 | Core PR-2C.1 COMPLETE theo DR-T06/baseline15; SELF_ONLY capture/DTO/private row/case/reconfirmation/cart/named actions vẫn REVIEWED STATIC/BLOCKED activation | Technical review spec + publication/private/support inputs và runtime tests trước separately authorized implementation. Core SQL uniqueness/nullability không proof identity/authorization/consent/allocation. Full1B giữ, no new scoped unlock |

### 2a. Người xác nhận và evidence còn thiếu — không hỏi lại11 business approvals

| Blocker | Ai xác nhận | Evidence để đóng |
| --- | --- | --- |
| CONSENT-01 | Owner/privacy/legal reviewer + publishing operator + backend/security/QA | Copy/version/SELF choices đã closed; còn reviewed notice/legal basis + actual public URL/configuration và validated server capture/binding/reconfirmation/revocation. Không hỏi lại copy hoặc third-party mechanism cho SELF_ONLY; future tests/actual provenance, không boolean FE đơn độc |
| PRIVACY-01 | Legal/privacy reviewer + operator backup/keys + owner | Purpose/basis/inventory/active-case hold/legacy and personal redaction rules, retention/backup restore obligations, reviewed storage/encryption/key recovery/access matrix;90d chỉ proposal |
| SUPPORT-01 | Chủ dự án + người ADMIN vận hành thực | Actual monitored inbox/public URL, assigned identity/coverage/escalation/response evidence, capacity trước publish target, suspended-user receipt SOP, case access/audit/public policy |
| CONTRACT-01 | Backend/security/QA reviewer | Core COMPLETE giữ; final SELF DTO/capture/storage/contact/case/legacy/transaction sign-off + runtime evidence lúc task được giao. No new scoped unlock bởi approved copy/docs |

Không hỏi lại11 business approvals, SELF_ONLY,3 exact copies hoặc content identifier. Owner/privacy/operator input còn cần: notice/publication/basis và retention/case/backup execution; actual support channel/operator/capacity. Engineer/security/QA review capture/DTO/CAS/authorization contract; technical naming/index không cần owner chọn thay engineer. Third-party approval chỉ future separate release, không current blocker.

## 3. CONSENT-01 — SELF_ONLY và exact copy OWNER APPROVED, NOT LIVE

**DR-A12 — SELF_ONLY RECIPIENT APPROVED 11/10/2026.** Nguồn: chủ dự án trực tiếp “Finalize CONSENT-01 for SELF_ONLY MVP”, mục2–4/6. Ba exact business/UI copies và identifier **mamihub-transaction-contact-v1 OWNER APPROVED**, nhưng **NOT LIVE / NOT IMPLEMENTED**. DR-A11 và11 business approvals giữ nguyên. Chủ dự án không phê duyệt OTP/SMS/recipient accounts, privacy legal basis, actual publication hoặc capture runtime bằng quyết định này.

### 3.1. Exact copy — giữ nguyên câu chữ chủ dự án

**BUYER_REQUEST_CONSENT — gửi yêu cầu mua**, unchecked affirmative declaration:

> Tôi xác nhận tên, số điện thoại và thông tin giao nhận đã cung cấp là của chính tôi. Tôi đồng ý để Mamihub sử dụng những thông tin này cho giao dịch và chỉ chia sẻ phần cần thiết với người bán sau khi yêu cầu được chấp nhận và đơn hàng được tạo thành công.

**BUYER_QUOTE_CONFIRMATION — xác nhận latest điều kiện**, unchecked affirmative control:

> Tôi đã kiểm tra và đồng ý với sản phẩm, số lượng, giá, phương thức giao nhận, phí giao nhận, người thu tiền và tổng tiền phải trả. Tôi xác nhận tiếp tục giao dịch theo các điều kiện đang hiển thị.

**SELLER_HANDOVER_CONSENT — contact bàn giao**, unchecked affirmative control:

> Tôi đồng ý chia sẻ tên và số điện thoại bàn giao mà tôi đã chọn với người mua của giao dịch này, chỉ sau khi tôi chấp nhận yêu cầu và đơn hàng được tạo thành công, nhằm phục vụ việc liên hệ và bàn giao sản phẩm.

Các labels trên là event/copy identifiers đề xuất kỹ thuật, không enums/API đã tồn tại. Version được phê duyệt về nội dung: `mamihub-transaction-contact-v1`. Không thêm/bớt từ, đổi dấu câu hoặc gộp notice thành approved consent. Nếu legal/privacy review cần sửa exact copy, tạo revision/version mới để owner duyệt trước sử dụng. Immutable digest đề xuất: SHA-256 của UTF-8 exact string **không gồm dấu quote/Markdown, newline hoặc nhãn**, từng copy riêng; server chọn known copy/version, không nhận digest/text tự khai của caller. Publication/active-policy configuration vẫn PENDING, không coi approval record là deployment.

### 3.2. Privacy notice đi kèm — PROPOSED, PENDING REVIEW/PUBLICATION

> Trước khi yêu cầu được chấp nhận, hai bên không xem được thông tin liên hệ riêng tư của nhau. Chỉ sau khi người bán chấp nhận thành công và đơn hàng được tạo thành công, hai bên mới xem phần thông tin giao nhận cần thiết trong chi tiết giao dịch, gọi điện hoặc sao chép số. Người bán thấy địa chỉ chi tiết khi giao tận nơi; khi hẹn trực tiếp, bạn không bắt buộc cung cấp địa chỉ nhà. Quyền xem thông thường kết thúc khi hủy và tối đa 7 ngày sau hoàn tất. Với hồ sơ trả hàng hoặc hỗ trợ đang xử lý, chỉ người được cấp quyền cho hồ sơ đó mới xem phần thông tin cần thiết; mọi lượt xem có lý do và được ghi nhận. Mamihub không có nhắn tin trực tiếp.

Notice này **không nằm trong3 exact copies đã approved**; privacy/legal reviewer và owner cần duyệt trước live. Chỉ thêm liên kết chính sách quyền riêng tư khi actual public URL/content/version đã được xác minh, công bố và có người chịu trách nhiệm; hiện chưa có evidence URL live trong review packet. Không placeholder domain/email, không tự coi VITE_PRIVACY_URL được cấu hình là proof public policy phù hợp. Không hứa snapshot lưu90 ngày/xóa tự động/backup expiry hoặc compliance. Legal basis/purpose, SELF recipient rights và policy disclosure vẫn PRIVACY-01 PENDING.

### 3.3. SELF_ONLY product scope — APPROVED; THIRD_PARTY DEFERRED

- MVP buyer chỉ dùng **contact/delivery của chính mình**, chọn/khai báo tên/phone/destination thuộc quyền sử dụng và tự xác nhận điều đó. `recipientKind=SELF` là declaration của authenticated buyer, **không identity verification/phone verification**. User hiện chưa có phone scalar theo source review; không tạo trường account/OTP chỉ để đối chiếu.
- Backend future kiểm authenticated actor, explicit SELF kind/declaration, owned permitted selection/input và version. Address.userId đúng buyer chỉ chứng minh access/ownership trong ứng dụng, không chứng minh buyer là người nhận thực tế. Không dùng profile-name==recipient-name, không tự coi account/saved Address phone verified. Không auto-check hoặc tự gắn consent cho saved/legacy Address.
- THIRD_PARTY/unknown recipient kind, missing/false affirmation, unsupported third-party fields/provenance phải bị từ chối có kiểm soát (DTO400 cho invalid/unsupported input;409 cho stale revision theo API contract cần review), sanitized/no PII. Không silently strip/cast THIRD_PARTY thành SELF hoặc dựa hidden frontend state. Own name/phone/address inputs được phép khi theo reviewed SELF contract; không cấm nhầm các fields own delivery cần thiết.
- Không form người nhận khác, recipient account, OTP/SMS, inbox/email relay hoặc identity-document flow. THIRD_PARTY ngoài MVP, **không mandatory blocker để đóng SELF_ONLY scope**; chỉ xem lại sau owner approval riêng với copy/version/private/legal contract phù hợp. Proposal/draft lịch sử ở mục7 được giữ, không xóa historical records hoặc migration.
- Không relabel/backfill legacy recipient/contact hoặc consent thành SELF. SALE exact copy nhắc committed Order nên không tái sử dụng máy móc cho FREE_EXCHANGE; free vẫn request/owner/selected requester flow riêng, không tạo Order/SALE TTL hoặc third-party feature để dùng chung copy. Future free private capture cần reviewed context/copy riêng trongPR-3C, không thay approvals/guards PR-2B.

### 3.4. DTO, capture và provenance — TECHNICAL CONTRACT TO VERIFY, NOT IMPLEMENTED

Logical DTO proposal, **không endpoint/code/schema mới**:
- Buyer create: listingId/quantity/requestKey, own delivery selection/version hoặc reviewed own data input, `recipientKind: SELF`, affirmative buyer consent và policyVersion. Authenticated buyer từ CurrentUser; future server canonicalizes intent/selection references cho idempotency fingerprint, không raw phone/address. Terms revision0 là initial intent, **không** latest seller quote confirmation; không tạo fake Order ID hoặc xác nhận fee chưa có.
- Seller quote/consent: own handover selection/version, affirmative seller consent, policyVersion, expected row/quote revision, delivery method/fee/collector reviewed. Server derives seller từ owned Listing/request, không role/ownerId caller. Không publish contact của seller trong Listing/PENDING hoặc gửi buyer private preview trước accept.
- Buyer confirm: owned request, expected latest quote revision/fingerprint + own selection version, policyVersion và affirmative quote confirmation. Preview authoritative price/quantity/method/fee/collector/subtotal+shippingFee/total cùng **own** contact/delivery lựa chọn. Không cho caller gửi tổng tiền quyết định, actorId/consentedAt/Order ID/policy digest/server event ID. Seller contact version chỉ là opaque material binding nội bộ, buyer không phải xem phone seller trước ACCEPTED.

Minimal server event (names/physical schema deferredPR-3C): eventId, PurchaseRequest/transaction reference, authenticated actor và capability inferred (BUYER/SELLER không platform roles mới), event type/purpose, recipientKind SELF cho buyer declaration, known policyVersion, immutable exact-copy digest, server timestamp, quoteRevision/termsFingerprint, own contactSelectionVersion/private reference và affirmative event. Seller event bind selected own handover contact/actor, không tạo buyer recipient declaration thay buyer. Status provenance phải thể hiện **SELF_DECLARED**, không VERIFIED/OTP_VERIFIED. Không log raw phone/address/Address dump, không đưa PII vào SHA256 fingerprint hoặc audit. Consent event retention/payload redaction chờ PRIVACY-01, không tự purge.

Backend kiểm published/active approved policy và current authentication/ownership/selection trước event append. Client boolean là input của affirmative action, không phải toàn bộ evidence; server phải build metadata/commit bằng state thực, không tự fabricate consent cho request cũ. Controls luôn unchecked khi cần affirmative action mới; không tự check hộ hoặc infer từ page view/button unrelated.

**Revision/reconfirmation:** material price/quantity/method/ship/collector/own delivery/contact/seller handover version thay đổi invalidate old latest confirmation, cần buyer confirm latest quote. Quantity không seller partial edit; theo approved new intent/confirmation workflow. Nếu own contact đã đổi, buyer phải affirm lại exact BUYER_REQUEST_CONSENT cho selection mới ngoài quote confirmation; nếu seller contact đổi, seller cần fresh SELLER_HANDOVER_CONSENT. Unchanged own selection và policy có thể referenced bằng existing valid consent event khi reconfirm changed commercial terms, không duplicate consent capture vô ích. Backend rebind new quote-confirmation event với required valid own/seller consent versions; không FE dirty-flag hoặc selection-ID ownership đơn độc. No material change thì không extra confirmation loop/TTL extension.

**Final accept:** latest consent/confirmation/private selection bindings phải còn hợp lệ khi transaction revalidates sau locks/CAS; expired/revoked/stale/missing phải fail closed. Commit private immutable snapshots + provenance references + ACCEPTED + one PREPARING Order/item + stock allocation cùng transaction hoặc rollback; schema core hiện không chứng minh các invariants này. Chỉ sau commit dedicated participant contact API trả allowlist/no-store; no generic serializers/emails/pending/public Listing PII. Nullable address hỗ trợ meeting, full-address mode vẫn requires owned delivery Address và approved self-declaration; không fake home address.

**Revocation:** buyer PENDING own cancel hoặc invalidate confirmation; seller withdraw trước accept invalidates seller consent/current accept binding, không dùng event cũ để final accept. Sau ACCEPTED, contact changes/cancel/support theo approved order/case workflow; không xóa Order, rewrite immutable snapshots hoặc release stock vì rút consent. Case access actor/reason/audit,7-day completed window và canceled ordinary revocation giữ DR-A11; legal effect/retention/request-handling operational details vẫn PENDING.

### 3.5. CONSENT-01 split status và completion criteria

| Subpart | Current status | Cần hoàn tất |
| --- | --- | --- |
| SELF_ONLY scope | APPROVED/closed product choice — DR-A12 | Không hỏi lại SELF vs THIRD_PARTY |
| Three exact copies | OWNER APPROVED/closed copy choice | Preserve byte-exact text; change needs new reviewed version |
| mamihub-transaction-contact-v1 content identifier | OWNER APPROVED, NOT LIVE | Explicit reviewed publication/active-policy configuration, không auto deployment |
| Authenticated server capture/binding/reconfirmation/revocation | TECHNICAL CONTRACT TO VERIFY, NOT IMPLEMENTED | Review DTO/storage/transaction/event contracts + separately authorized implementation/acceptance tests |
| Privacy notice, public URL, purpose/legal basis | PENDING REVIEW/PUBLICATION | Owner + privacy/legal reviewer approve notice/basis; operator verify actual URL/content/version/published availability |
| THIRD_PARTY | DEFERRED/OUT OF MVP, not a SELF_ONLY release blocker | Separate future owner authorization; no implementation now |

**CONSENT-01 overall NOT COMPLETE**: wording/SELF decisions closed, publication/basis/capture not verified. PRIVACY-01/SUPPORT-01 PENDING, dependent CONTRACT-01 activation BLOCKED. PR-1A/2A/2B/2C.1 COMPLETE working tree giữ; C1 migration15/33 tests không changed/replayed. Gate1B NOT COMPLETE; PR-2C.2/3A BLOCKED; Production NO-GO. No scoped activation gate từ approved copy.

Future tests, **NOT RUN**:
1. Unchecked/self-only UI; no third-party form; forged/unknown THIRD_PARTY/missing kind/false declaration/unsupported recipient fields rejected with zero DB mutations/no PII. Server does not silently coerce or infer SELF from owned Address/profile-name match; no verified-phone badge/claim without independent approved verification.
2. Actor/time/event ID/Order ID/digest tampering; known active published version only; no automatic legacy provenance. SELF declaration+owned selection+version required, but ownership alone not identity proof.
3. Price/fee/collector/method/own contact/seller selection edits invalidate latest confirmation; stale quotes/revoked seller consent/expired selection cannot accept; own contact change requires fresh own consent, unchanged same key/terms no repeated consent or TTL renewal. Idempotent replay points to original events/current state without forging new consent.
4. Confirm vs quote/contact edit/accept/cancel/expiry concurrency, snapshot binding and all-write rollback; accepted replay no second Order/item/stock event. These are service tests, not satisfied by33 SQL tests.
5. Full DR-A11 access matrix: pending/coarse only, accepted committed exact participants, cross-buyer/seller denial, ADMIN case-only,7-day authoritative completion/cancel revocation/necessary active-case exception, audit failure deny, no-store success/error, no PII logs/hash/email/generic serializers/persistent browser storage. Legacy/null Address/free provenance/window independent, no fake consent/identity.

Owner does not need to approve three copies again. To close remaining portions: privacy/legal/operations evidence + architect/security/QA contract sign-off and actual guarded tests after separate implementation authorization. **Tests NOT RUN — docs-only.**


## 4. Support evidence và SOP tối thiểu một admin

**Đã xác minh source/public config:** FE src/components/common/Footer.tsx:27–37 chỉ cho public HTTP(S)/same-origin URL, :45–49 đọc optional VITE_CONTACT_URL/VITE_PRIVACY_URL/VITE_TERMS_URL. FE .env.example:9 và deploy/.env.example:59 CONTACT_URL blank. Selective check public VITE_CONTACT_URL trong local FE .env cũng **blank**; FE .env.local/.env.production và root .env.production không có tại working tree lúc review. Chỉ output presence/nonblank/shape, không output env values/credentials, không nạp dotenv vào runtime hoặc gửi mail. BE SMTP template .env.example:17–23/deploy/.env.example:18–24 không chứng minh inbox receipt. Không kết luận live domain/inbox không tồn tại ngoài repo; chỉ **chưa verified**.

HelpPage mô tả reports Listing/User và legacy COD; Report model(schema.prisma:437) không Order/Exchange case FK. InspectionSummary.tsx:285 có copy “hotline ưu tiên”; text không evidence hotline/staff hoạt động. Future public policy/help/inspection copy cần đúng actual channel và72h recommendation/target response, không sửa frontend ở task này.

SOP **PROPOSED để vận hành**, không đã có:
1. Theo DR-A13 dùng dedicated existing Gmail và ADMIN manual replies; owner vẫn phải cấu hình public email qua VITE_SUPPORT_EMAIL, xác nhận inbox nhận thư và chỉ định ADMIN accountable/giờ thực. MAIL_FROM/MAIL_USER alone không proof inbox/receipt/capacity. Help/Footer mailto public không cần login, locked user vẫn tiếp nhận ngoài app, no suspension guard bypass. No SLA khi coverage chưa chứng minh.
2. Nhận giao dịch ID, người báo và mô tả ngắn; không yêu cầu password/OTP/full contact trong public messages. Xác minh participant bằng owned transaction/case process, không tin caller tự nhận ID.
3. Tạo/assign record case tối thiểu gắn đúng Order XOR ExchangeRequest, reason/status/actor/time; notification acknowledgement target2 business days, late complaint vẫn review. Không tự tạo email giả.
4. Khi cần xem contact: case+assignment+permission+purpose, audit từng access; không tải PII qua admin list/global orderView. Collect evidence/reference tối thiểu privately, không copy thread/PII toàn bộ vào audit.
5. Named authorized actions sau technical review: verified unshipped cancel, physical returned/resellable/no-restock outcome, accepted-free verified handover/no-handover resolution. Không buyer/seller impersonation/quote confirm/admin accept thay seller hoặc paid claim giả. Transaction/idempotency/audit mọi inventory action.
6. Ghi resolution có evidence, thông báo outcome và đóng case; active return/support access hold giới hạn đúng actors. Retention chưa chốt thì không auto erase/restore PII. Theo dõi actual backlog/response capacity trước public SLA; không hứa7-day resolution từ old proposal.

Case/table/endpoint/SOP adoption chưa implement; cần private retention/access contract trước3D. External-email support là tiếp nhận platform support, không buyer-seller relay.

### 4a. Public Help/Support copy — draft có điều kiện, không public config đã tồn tại

> Sau khi giao dịch được chấp nhận thành công, bạn có thể xem contact cần thiết trong chi tiết giao dịch, gọi điện hoặc sao chép số để bàn giao. Mamihub không có nhắn tin trực tiếp. Người bán đề xuất phương thức và phí giao nhận trên form; người mua xác nhận trước khi chốt.
>
> Khi cần hỗ trợ hủy đơn, giao hàng thất bại, không đến nhận hoặc trả hàng, dùng kênh hỗ trợ đã công bố. Cung cấp mã giao dịch và mô tả ngắn; không gửi mật khẩu hoặc mã OTP. Nếu tài khoản bị khóa, bạn vẫn có thể dùng kênh hỗ trợ ngoài ứng dụng.
>
> Bạn nên báo sự cố trong 72 giờ sau khi nhận hàng; sự cố báo muộn vẫn có thể được xem xét. Mamihub không tự thu thêm tiền hoặc hoàn tiền. Hàng đang giao hoặc chưa được xác minh nhận lại không tự cộng vào tồn kho.

Publish đoạn trên **chỉ sau** actual channel/URL/owner được xác minh; phải chèn kênh và giờ thực, không email/domain giả. Câu “Mục tiêu xác nhận tiếp nhận trong2 ngày làm việc” chỉ thêm nếu ADMIN coverage/capacity đã xác nhận và nêu business hours thực; không promise resolution7 ngày. Draft hiện không có hotline target/actual SLA. Public helper/contact route và privacy URL owner cung cấp sau, no copy SMTP sender thành inbox. Update Help/Inspection marketing trong later authorized UI PR, task này không sửa source.

## 5. Retention và cash review

| Dữ liệu | Recommendation để legal/operational reviewer quyết định | Hiện trạng |
| --- | --- | --- |
| Financial/Order/items/allocated history/request keys | Giữ integrity/reconciliation; personal payload lifetime riêng, không cascade delete hoặc rewrite totals/history | Approved integrity; exact statutory/business retention chưa reviewed |
| Phone/full address/instructions/private snapshot | Transaction-scoped, ordinary view7d sau complete; necessary return/case actor exception; later redact only approved fields/time |90d storage vẫn PROPOSED, no destructive execution approval |
| Consent provenance / cash/handover declarations | Minimal policy version/actor/time/terms/evidence reference; SELF declaration≠identity verified; claim≠verified paid/remitted |3 exact copies/content version OWNER APPROVED; capture/publication/retention PENDING; no payment-state engine |
| Active case holds | Không mất data cần thiết khi cancel/return đang xử lý; access riêng actor/case/audit | Case retention/access mapping chưa finalized |
| Legacy addressSnapshot/full readers | Preserve old financial/seller snapshots; assess masking/private extraction/migration separately, no bulk rewrite trong task | source common/serializers.ts:34–50 và OrdersService:62 wide snapshot; privacy remediation trước cutover |
| Backups/restore | Approved retention/hold control, restricted encrypted backups, restore reapply access restrictions/redaction nếu được phê duyệt |30d backup expiry cũ PROPOSED; không config deletion hoặc promise erasure; actual provider backup chưa verified |

**Legal review requirement PENDING:** reviewer có thẩm quyền xác nhận applicable obligations/jurisdiction, purpose/basis và quyền riêng tư của SELF recipient, retention/case hold/legacy/backup obligations và notice/revocation process. Legacy data có thể có thông tin người nhận khác cần review riêng, không relabel hoặc đòi approve new third-party MVP flow. Task không kết luận90d/30d “hợp pháp” hoặc compliance đã hoàn tất; không đưa legal retention deadline giả vào schema.

Collector snapshot tối thiểu: approved method + direct-vs-address requirement, fee, collector SELLER/CARRIER, seller shipping responsibility/advances cost, carrier-COD-supported **seller declaration** khi applicable, buyer confirmed revision/time, server subtotal/discount0/total. Handover received event và collection declaration/reference lưu riêng actor/time; DELIVERED không tự PAID/CASH_CONFIRMED/REMITTED. Case-reviewed evidence không accounting integration hoặc bảo đảm carrier thu/remit.

### 5a. PRIVACY-01 review packet — access deadline khác storage deadline

| Asset / scope | Data tối thiểu và quyền | Phần cần owner/legal/operator xác nhận |
| --- | --- | --- |
| Transaction contact snapshot | Recipient/handover names/phones, destination chỉ full-address mode, consented instructions/meeting point; bind correct accepted Order hoặc free request, never public/list eager response | Physical schema và encryption/key storage/rotation/recovery, access provenance/case scopes; no core phone/street field |
| Financial/items/quote commitment | Immutable authoritative price/qty/fee/collector/revision, buyer/seller identities, allocated/resellable outcomes | Financial record retention basis/time riêng; không delete vì counterpart view hết7d hoặc xóa current Address |
| Consent/assertion provenance | Approved v1/copy digest, authenticated actor/server time/request/quote/contact-selection versions; recipientKind SELF + SELF_DECLARED, not identity/OTP verified | Server capture/revocation/publication/SELF processing basis + provenance retention, no raw phone/address/User dump; THIRD_PARTY outside MVP, not enablement prerequisite |
| Fulfillment/completion clock | New authoritative completedAt/event recorded khi buyer accepted receipt/approved free completion; cancellationAt/case outcome timestamps | Không dùng Order.createdAt hoặc OrderItem.updatedAt làm verified completion time, không reset7d khi return/case/update/retry |
| Canceled transaction | Ordinary counterpart access revoked; necessary active-return/support actor+case+reason+audited subset access | Case entitlement fields/revocation/assignment/close handling; canceled không erase finance hoặc cần-case payload; no automatic participant reopen |
| Completed transaction | Ordinary view tối đa7d từ completion server event, backend expiry; still only exact participants |90d storage PROPOSAL/legal review, not access window hoặc job. Case exception separate privilege, no view tất cả vì case exists |
| Legacy Order.addressSnapshot | Current wide Json/address serializers/seller list; preserve history/fulfillment và FKs | Legacy accepted provenance/time/access basis/masking/migration plan riêng; no fake new consent, no current Address fallback, no bulk legacy rewrite/purge |
| Case evidence | Private minimal declaration/reference, actor/time/purpose; no full email thread/user document/location capture mặc định | Active-hold/review closure/late complaint/redaction policy; support channel/dedicated auth/audit chưa hiện hữu |
| Backups/restore | Existing private JSON có thể retained trong dumps; restricted encrypted backup/key access, snapshot policy/version inventory | Retention/hold/restore reapplication/legal obligations/operator evidence.30d expiry không approved; no purge config hoặc promise erased from backups |

Storage option recommendation **PROPOSED**: separate transaction private payload lifetime khỏi financial snapshot, optional application authenticated encryption được review với key management/restore readiness nếu threat model yêu cầu; DB TLS/at-rest/access controls cũng phải verify, không assumed Supabase plan hay declared compliance. Không chọn ciphertext schema/algorithm/key TTL hoặc đổi env ở task này. Plain hashes không encryption; core quote fingerprint chỉ opaque private version/reference, không SHA256(phone/address) expose được đoán. No shared private snapshot full-JSON vào generic Order serializers.

Redaction plan chỉ mô tả, NOT EXECUTABLE: sau approved storage policy/hold checks, redact personal payload/instructions riêng, giữ permitted provenance/financial/history và pending-case cần thiết; review stale frontend memory, telemetry/error tracking/email copies, logs và backups. Restore cần reapply access revocation/case entitlements/completion windows trước serve traffic; không tự restore expired contact để support đọc. Không có job/hard-delete/retention countdown mặc định.

7-day/cancellation gate chỉ kiểm soát **future API access**; tel/copy có thể đưa contact ra clipboard/phone app do user chủ động, platform không bảo đảm xóa bản đã sao chép. Privacy notice/reviewer cần mô tả đúng; không tự thêm DLP hoặc messenger integrations. Không thay rule7d hoặc case exceptions vì giới hạn này.

**PRIVACY-01 vẫn PENDING:** named legal/privacy reviewer xác nhận obligations/purpose/SELF basis/time/legacy/hold; owner approve execution; operator chứng minh encryption/key/backup/restore capabilities. Historical other-recipient data vẫn review, không tự xóa hoặc convert. Không jurisdiction/legal conclusion/90d legality/production compliance assertion trong packet. Full1B remains blocked.

## 6. Technical review findings và gate

[PR_2C1_IMPLEMENTATION_SPEC.md](PR_2C1_IMPLEMENTATION_SPEC.md) ghi core và dependent contracts. **PR-2C.1 COMPLETE/baseline15**, Prisma validate/generate/migration15/33 schema tests có evidence từ task trước, không rerun. Model B request/quote/accept/consent/private runtime chưa có. SELF policy là future DTO/capture invariant, core không cần thêm RecipientKind column hoặc migration chỉ để ghi quyết định.

Mâu thuẫn đã xử lý trong design:
- Old proposal canceled contact “ẩn ngay” không được cắt necessary case/return actor access; approved exception được case-scoped, không tất cả participants.
-90d/30d là proposals, không purge permission; draft notice không hứa retention đó.
-72h là recommendation,2-day target không unconditional SLA;7-day resolution cũ chưa publish/verified.
- Order.addressId required và Address.full fields không dùng fake home data cho direct meeting:2-method mapping + nullable address expansion/compatible new reader.
- Cart quantity-only không đáp ứng qty/version ABA guarantee; cần future revision field+writer rotate, không claim source đã có.
- Default OrderItem PROCESSING không được lọt vào new PREPARING Order; explicit both states.
- Legacy seller REJECT/RECEIVE_RETURN không tự đáp ứng new reason/resellable/support rules; origin-aware commands giữ legacy behaviour.
- Pure SERIALIZABLE reads không đủ để claim exclusion với ReadCommitted suspension/category writer; ordered share locks/revalidation cần regression. request-first lock recommendation cũ superseded bởi comprehensive spec.
- Admin hide không auto reject; accepted-free recovery distinct actions khi workflow triển khai, không undo PR-2B.

**Gate final: APPROVED WITH OPEN BLOCKERS / NOT COMPLETE.**11 business approvals/DR-A11 và DR-A12 SELF_ONLY/3 exact copies/content version giữ; capture/notice/publication/basis, PRIVACY-01/SUPPORT-01/final dependent contract chưa đủ evidence. PR-1A/2A/2B/2C.1 **COMPLETE working tree**; core đã DR-T06 exception/migration15/33 tests, metadata personal-linked. **PR-2C.2/3A BLOCKED; no new scoped gate/activation/deploy permission.** THIRD_PARTY ngoài MVP, không mandatory blocker SELF_ONLY. Copy approval không runtime/publication hoặc legal sign-off.

**Verification:** tests NOT RUN — docs-only. Document decision/link/encoding/whitespace/scope checks, no database/provider/client generation/build. Baseline mục1–15/code/schema/all15 migration hashes giữ nguyên; C1 evidence không rerun. Không fake privacy/support/publication/verified identity.

## 7. Historical consent/third-party proposals - superseded, not MVP blockers

The following pre-DR-A12 packet was never approved/live. It is preserved as historical PROPOSED material only. DR-A12 SELF_ONLY and section 3 supersede every third-party enablement/approval prerequisite and old v1 copy below for the current MVP. Do not implement it, require its approval for SELF_ONLY, or label its assertion identity verification. Any future THIRD_PARTY release requires separate owner authorization and a newly approved copy/version.

### Archived 3. Final consent specification — DRAFT FOR OWNER REVIEW, NOT LIVE

Candidate stable policy ID **mamihub-transaction-contact-v1 (PROPOSED)**; draft revision **11/10/2026-contact-handover-review** supersedes draft-gate1b-consent-v1. Candidate không config/runtime/live policy hoặc exact-copy approval. Owner/legal reviewer phải approve text, version và privacy disclosure/public URL; khi publish text immutable theo version, sửa text phải new version. DR-A11 UX approval không tự approve packet này.

#### Archived 3.1. Consent copy tiếng Việt cuối đề xuất

**Buyer dùng contact của mình** — unchecked control:
> Tôi đồng ý dùng tên, số điện thoại và thông tin giao nhận tôi đã chọn cho giao dịch này. Chỉ sau khi người bán chấp nhận thành công, Mamihub mới chia sẻ thông tin cần thiết với người bán để bàn giao hàng.

**Buyer cung cấp contact người nhận khác** — unchecked assertion riêng:
> Tôi xác nhận đã thông báo cho người nhận và có quyền cung cấp tên, số điện thoại và thông tin giao nhận của họ cho giao dịch này. Tôi đã được người nhận đồng ý cho chia sẻ thông tin cần thiết với người bán sau khi giao dịch được chấp nhận thành công.

**Seller** — unchecked control:
> Tôi đồng ý dùng tên và số điện thoại bàn giao tôi đã chọn cho giao dịch này. Mamihub chỉ chia sẻ thông tin cần thiết đó với người mua sau khi tôi chấp nhận giao dịch thành công.

**Buyer xác nhận phiên bản điều kiện** — unchecked affirmative confirm:
> Tôi đã kiểm tra sản phẩm, số lượng, giá, phương thức giao nhận, phí giao nhận, người thu tiền và tổng tiền của phiên bản điều kiện này. Tôi đồng ý giao dịch và chia sẻ thông tin giao nhận đã chọn theo các điều kiện đó.

**Notice cạnh controls** — draft:
> Thông tin liên hệ riêng tư không hiển thị trên tin đăng. Sau khi giao dịch được chấp nhận thành công, đúng hai bên được xem thông tin cần thiết trong chi tiết giao dịch để gọi điện hoặc sao chép số. Quyền xem thông thường kết thúc khi hủy và tối đa 7 ngày sau hoàn tất. Khi việc trả hàng hoặc hỗ trợ còn đang xử lý, chỉ người được phân quyền mới được xem phần thông tin cần thiết; lý do và lịch sử truy cập được ghi nhận. Xem chính sách riêng tư đã công bố để biết cách lưu và xử lý dữ liệu.

“Hẹn trực tiếp” copy đề xuất:
> Bạn không cần cung cấp địa chỉ nhà để hẹn nhận trực tiếp. Chỉ điểm hoặc khu vực bàn giao đã đồng ý chia sẻ mới hiển thị cho hai bên sau khi chấp nhận thành công.

Copy không hứa90-day storage/purge, OTP verification, case auto-reopening, hotline/SLA hoặc completion deadline. Link privacy notice chỉ dùng URL đã owner xác nhận, không placeholder live.

#### Archived 3.2. Capture/binding contract đề xuất

1. Server hiện exact consent text+version và authoritative current quote/total/coarse delivery mode; control unchecked, labels rõ fields/recipient/counterpart/purpose. Buyer luôn có own-contact preview; pending seller **không** xem buyer preview/private reference.
2. Authenticated actor từ CurrentUser/session verifier; caller không được set actorId/consentedAt/orderId/policy content. Client gửi affirmative action, expectedQuoteRevision, expected private selection version và candidate policyVersion ID; server kiểm against published accepted policy, ownership/eligibility/current values trước khi ghi event. Boolean đúng chỉ là một input, không sufficient consent evidence.
3. Minimal logical event cho SALE: eventId, purchaseRequestId (pending transaction identity), actorId, roleInTransaction BUYER/SELLER inferred, purpose, immutable policyVersion+content digest, server consentedAt, quoteRevision/termsFingerprint, own contactSelectionVersion/private snapshot reference, recipientKind SELF/THIRD_PARTY, assertion provenance khi applicable. Order chưa tồn tại không tạo fake Order ID; final commit binds events/private snapshots với actual unique Order.purchaseRequestId. FREE event binds ExchangeRequest.id + original owner/selected requester/handover revision riêng, không PurchaseRequest/Order ID, SALE price-confirmation hoặc48h TTL; exact physical schema reviewed3C, no generic parent transaction table.
4. Buyer confirmation binds authoritative unitPrice×quantity/shippingFee/collector/method/meeting-vs-address mode/material listing/contact version. Seller selected own handover contact có separate consent, không buyer giả mạo seller approval. Request quantity immutable; quantity thay đổi là new deliberate intent theo approved workflow, không seller partial accept.
5. Contact/address/method/collection/material price hoặc policy text/version thay đổi → consent/quote material binding cũ invalid, latest confirm/capture needed; unchanged version+terms không yêu cầu duplicate affirmative capture. Separate row version để protect concurrent writer, không trust FE dirty flag.
6. Final accept dùng shared transaction locks/CAS theo spec, rechecks latest consent/quote+both participant choices, capacity+ownership/deadline; creates request ACCEPTED+one PREPARING Order/item+transaction private snapshot links atomically. Private GET chỉ thấy committed tuple; failure rollback no snapshot visibility/order/stock partial.
7. Events append-only provenance, không overwrite “đã đồng ý” history. Current confirmation pointer đổi không sửa event cũ; later personal-payload redaction chỉ sau approved retention action, financial/consent minimal provenance giữ theo policy reviewed. No full DTO/free-text phone/Address dump vào event/audit. Exact tables/keys/storage nằm3C sau PRIVACY-01, không add vào core request.
8. Pending withdraw: own cancel hoặc invalidate current confirmation; seller withdraw handover consent ngăn final accept. After accepted: privacy/contact-change request qua reviewed support process, no silent accepted snapshot rewrite/cancel/restock. Không tự tuyên bố revocation cho phép xóa records cần active return/case; legal operational handling vẫn PENDING.

#### Archived 3.3. Người nhận khác — provenance không giả verified consent

**PROPOSED tối thiểu:** server records recipientKind THIRD_PARTY + assertionKind BUYER_DECLARATION + authenticated declaringBuyerId/server assertionAt/policyVersion/requestId/terms+selected-recipient version; classify **DECLARED, NOT OTP_VERIFIED**. Private snapshot lưu recipient necessary fields riêng; không thêm recipient User, phone verification, raw signature/device/IP tracking hoặc identity documents mặc định. Không kể declaration của buyer là direct authenticated consent event của recipient owner.

Owner/legal reviewer cần confirm authority/basis và evidence/capture đủ cho third-party recipient, recipient withdrawal/support route và public disclosure. Nếu chốt cần thêm proof thì review separately; không xây OTP/SMS/inbox/email relay để lấp gap. **Third-party recipient flow stays BLOCKED/not enabled** cho đến exact mechanism+copy+policy approval. Task này đề xuất provenance, không tự approve hoặc hard-code SELF_ONLY product policy; backend future phải fail closed cho unsupported recipient mode.

#### Archived 3.4. Acceptance/evidence trước khi đóng CONSENT-01

Owner approve exact text+stable live version+published notice; legal/operational reviewer approve third-party representation/capture/revocation/access basis. Tests future: false/missing/unknown policy/stale revision/other Address/actor tampering denied; controls unchecked; same confirmed state no duplicate consent; address/contact edits require fresh latest binding; CAS quote/confirm/accept/cancel/expiry; no PII in rejected API response/trace/logs; accepted snapshot freezes actual committed revision, no provider calls in transaction. **Specification completed; CONSENT-01 vẫn PENDING approval/publication/capture verification, tests NOT RUN.**
