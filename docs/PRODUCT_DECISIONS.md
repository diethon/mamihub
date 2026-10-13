# Mamihub — Product & Architecture Decision Records

**13/10/2026 ? PR-3A.2 scoped authorization (DR-T10):** Owner direct ?MAMIHUB CODEX BACKEND PARALLEL SPRINT / PR-3A.2? grants local working tree + guarded PostgreSQL atomic seller acceptance, exactly3 subagents, no production deployment. [Spec12.11](PR_2C1_IMPLEMENTATION_SPEC.md) / [baseline23](BASELINE_TEST_REPORT.md) record actual contract/results; prior unassigned/BLOCKED3A.2 statements remain historical. No new migration, frontend activation/contact API/UI, scheduler/cart/support/retention/key operations or next PR. Full Gate1B NOT COMPLETE; CONSENT-01 publication/PRIVACY-01/SUPPORT-01 verification PENDING; CONTRACT-01 activation BLOCKED; Production NO-GO.

**DR-T09 — PR-3A.1 APPROVED scoped implementation, 13/10/2026.** Nguồn: chỉ dẫn trực tiếp chủ dự án “Authorized PR-3A.1: Seller Quote, Buyer Confirmation & Consent Revision (Sandbox Only)”. Scope: seller own list/detail/reject/structured quote, immutable own handover selection + exact consent, buyer latest quote confirmation/own selection replacement/own withdrawal, transactions/tests/docs trong working tree + guarded sandbox. Chỉ isolated test module, không production mounting/flag, seller accept, Order/Item/stock allocation/contact binding hoặc counterpart contact. Kết quả và giới hạn tại [baseline22](BASELINE_TEST_REPORT.md), [spec12.10](PR_2C1_IMPLEMENTATION_SPEC.md). Các dòng PR-3A BLOCKED phía dưới là lịch sử full-gate; exception này chỉ supersede PR-3A.1 sandbox. PR-3A.2–.4 chưa được giao, activation BLOCKED; Gate1B NOT COMPLETE; Production NO-GO. Không thay đổi DR-A11/A12/A13, 11 business approvals, exact consent v1 hoặc D-PV01–04/legal/support/publication status.

**Current scope 13/10/2026 — DR-T08 APPROVED limited PR-2C.2 exception.** Nguồn: chỉ dẫn trực tiếp chủ dự án “Authorized PR-2C.2: Buyer PurchaseRequest API (Sandbox Only)”. Cho phép create/read-own/cancel/replay/lazy expiry, internal SELF buyer selection/capture và synthetic consent policy trong working tree + guarded PostgreSQL sandbox. Controller chỉ mount trong isolated test application; AppModule production không import, không env flag kích hoạt. Đây không phải live consent/publication/privacy approval. Full Gate1B **NOT COMPLETE**, PR-3A **BLOCKED**, Production **NO-GO**. Các câu “C2 BLOCKED” trong review trước là lịch sử full-gate; scoped implementation này được cấp riêng, activation vẫn BLOCKED. PR-3C.1/AUTH-TRIAGE-02/Privacy-L1/L2 và các business approvals giữ nguyên. Kết quả implementation/regression: [baseline mục21](BASELINE_TEST_REPORT.md).

**PRIVACY-01 review12/10/2026 — chưa có approval mới.** [Source review/data inventory/access/retention/legal mapping](PRIVACY_01_REVIEW.md), [4 owner/legal/operations decisions](PRIVACY_01_OWNER_DECISIONS.md), [privacy notice DRAFT/NOT LIVE](MAMIHUB_PRIVACY_NOTICE_DRAFT.md). Các retention candidates30d contact/14d backup và encryption/key design đều PROPOSED, không supersede approved7-day access/cancel rules hoặc cho phép purge. PRIVACY-01 PENDING; CONSENT-01 capture/publication/basis PENDING; SUPPORT-01 approachAPPROVED/verificationPENDING; CONTRACT-01 activationBLOCKED. Full1B NOT COMPLETE/C2/3A BLOCKED/Production NO-GO, PR-1A/2A/2B/2C.1 COMPLETE giữ nguyên. Không scoped unlock/source/database/deploy hoặc sửa baseline history trong review này.

**Email/support update12/10/2026 — DR-A13 APPROVED OPERATING APPROACH.** Owner direct “Refactor Email Configuration for Gmail Now, Custom Domain Later”, mục1/3/8: một Gmail riêng hiện tại cho SMTP sender và support inbox, admin phản hồi thủ công; tương lai có thể tách authorized domain noreply/support bằng config/provider/DNS. No ticket system/Gmail API/IMAP/inbound polling/relay/Chat. Registry approval không verification SMTP send/receive, public actual email/operator/hours/SOP/SLA. **SUPPORT-01 operating approach APPROVED, operational verification PENDING**, không COMPLETE. DR-A11/DR-A12/3 exact v1 copies NOT LIVE, PR-1A/2A/2B/2C.1 COMPLETE và full1B NOT COMPLETE/C2/3A BLOCKED/Production NO-GO giữ nguyên.

**Current supersession — 11/10/2026, DR-A12 SELF_ONLY RECIPIENT APPROVED.** Owner direct “Finalize CONSENT-01 for SELF_ONLY MVP”, mục2–4/6: recipient SELF_ONLY và3 exact Vietnamese copies + `mamihub-transaction-contact-v1` content identifier OWNER APPROVED, **NOT LIVE/NOT IMPLEMENTED**. THIRD_PARTY DEFERRED/OUT OF MVP, không còn required blocker cho SELF_ONLY. Record mục2c và [CONSENT-01 split contract](1B_OPEN_DECISIONS.md) bên dưới là current authority; các review cũ về copy/version/third-party approval được supersede riêng, không xóa lịch sử. Capture/publication/legal/privacy/support/activation vẫn chưa verified. PR-1A/2A/2B/2C.1 COMPLETE; migration15/33 schema tests không rerun hoặc sửa. **Gate1B NOT COMPLETE, PR-2C.2/3A BLOCKED, Production NO-GO.**

**Current supersession — 11/10/2026, DR-T06 APPROVED: PR-2C.1 CORE SCHEMA ONLY.** Nguồn: chủ dự án trực tiếp “Authorized PR-2C.1 Core Schema Only”, mục 2–7. Ngoại lệ chỉ working tree và PostgreSQL sandbox: PurchaseRequest per Listing, 2 enums, metadata/relations/quote/key/48h, nullable unique Order link và nullable Address với legacy guard, additive SQL CHECK/index/FK/RLS, generated client và schema/legacy regression tests. Không request API/writer/frontend/contact/consent storage/support/retention implementation, production DB hoặc deploy. Đây là ngoại lệ cho **PR-2C.1 duy nhất**, không thay 11 business approvals hoặc DR-A11.

**Gate 1B vẫn NOT COMPLETE; PR-2C.2/3A BLOCKED; Production NO-GO.** Core schema được triển khai trong lượt riêng này; không còn coi source chưa có PurchaseRequest schema. API/runtime Model B vẫn chưa có. Những câu “docs-only/no scoped unlock/PR-2C.1 BLOCKED” trong review trước bên dưới là lịch sử trước DR-T06; không áp lại cho core scope đã được chủ dự án giao. Evidence/status cuối xem [baseline mục 15](BASELINE_TEST_REPORT.md#15-pr-2c1--purchase-request-core-schema-only-11102026) và [roadmap PR-2C.1](PRODUCTION_FIX_PLAN.md).

DR-T06 không phê duyệt exact consent/live policy/third-party capture, retention 90 ngày/purge, storage encryption hoặc support operations. Metadata vẫn personal-linked, RLS backend-only; schema không chứng minh actor authorization, replay semantics, stock allocation hay exactly-one OrderItem. Mọi activation tiếp tục full Gate 1B và task được giao riêng.

Cập nhật **10/10/2026**, theo chỉ dẫn chủ dự án **“Finalize 1B & Implement Model B Safely”** trong phiên này. Nguồn chính thức cho thiết kế đích; đọc cùng [fix plan](PRODUCTION_FIX_PLAN.md), [overview](PROJECT_OVERVIEW.md), [runbook](DEPLOYMENT_RUNBOOK.md), [baseline](BASELINE_TEST_REPORT.md) và [audit lịch sử](PRODUCTION_READINESS_AUDIT.md). Chỉ dẫn mới của chủ dự án ưu tiên hơn proposal/source cũ. Không suy approval từ tests pass.

**Supersession 11/10/2026 — Gate 1B Approval Registry, Technical Review & PR-2C.1 Preparation:** owner direct instruction mục2 phê duyệt **11/11 business records 1B-01–11**, kèm adjustments, date/source/scope tại mục2a. [1B_OPEN_DECISIONS.md](1B_OPEN_DECISIONS.md) nay giữ approved contracts + open subblockers/consent draft/SOP; [PR_2C1_IMPLEMENTATION_SPEC.md](PR_2C1_IMPLEMENTATION_SPEC.md) là schema/concurrency spec **chưa implement**. Full1B **APPROVED WITH OPEN BLOCKERS / NOT COMPLETE**, không code/database/deploy hoặc scoped unlock. PR-2A/2B COMPLETE working tree giữ nguyên; scope ngày10 là lịch sử.

**Target: Model B, per-product PurchaseRequest, TTL 48 giờ, negotiated shipping, không Chat/Coupon. Source hiện tại vẫn legacy checkout tạo Order/phân bổ kho trước seller accept; chưa có PurchaseRequest schema/API/module/frontend.** Lượt hiện tại approval registry/static review/schema spec only; no code/migration/deploy. PR-1A/2A/2B là working-tree evidence trước lượt này.

**Historical pre-DR-A12 Contact Handover UX — APPROVED11/10/2026**, owner direct “Finalize Contact Handover, Resolve Gate1B Blockers & Prepare PR-2C.1”, mục3/4/9. Record DR-A11 dưới đây; không đổi approval1B-01–11, không approve exact consent text/live version/third-party assertion mechanism/legal retention/support operations. [Contact API/UI spec](PR_2C1_IMPLEMENTATION_SPEC.md#11-contact-handover-apiui-contract--approved-ux-proposed-api) và [final consent draft](1B_OPEN_DECISIONS.md) chỉ documentation, không component/API runtime. Full1B NOT COMPLETE/PR2C.1 BLOCKED giữ.

## 1. Trạng thái và gate 1B

**DR-T07 — PR-3C.1 FOUNDATION SANDBOX ONLY, APPROVED13/10/2026.** Nguồn: chủ dự án trực tiếp “Authorized PR-3C.1: Private Contact & Consent Foundation (Sandbox Only)”, mục1–6/12. Cho phép working tree + guarded PostgreSQL sandbox: 3 private selection/consent/binding tables, một additive migration sau core C1, AES-256-GCM với injected synthetic keys, narrow internal primitives và tests/docs. Không HTTP endpoints/runtime module, dữ liệu thật, contact UI, capture LIVE, retention/backup cleanup hoặc cấp quyền C2/3A. Đây là lựa chọn kiến trúc **thử nghiệm**, không blanket approval D-PV01–04/legal/security/key operations. [Spec12.2](PR_2C1_IMPLEMENTATION_SPEC.md)/[baseline19](BASELINE_TEST_REPORT.md) ghi physical implementation và giới hạn bằng chứng. Full Gate1B NOT COMPLETE; C2/3A BLOCKED; Production NO-GO. Approvals11/DR-A01–13, completed PR1A/2A/2B/C1/L1/L2 và 3 exact copies giữ nguyên.

**Closure sprint13/10/2026 — proposals only:** [D-PV01–04 packet](PRIVACY_01_OWNER_DECISIONS.md) có4 câu owner approval đề nghị, actual operator/provider table, legal/security/ops evidence và retention/access clocks. [CONTRACT-01§12](PR_2C1_IMPLEMENTATION_SPEC.md) là concentrated future implementation contract/dependency matrix, không code hoặc review sign-off hoàn tất. Privacy-L1/L2 COMPLETE giữ; D-PV01 scoped street choice APPROVED riêng, retention/broader D-PV01–04 vẫn PENDING. Hai gate implementation/activation chỉ **đề xuất**; registry full1B prerequisite và DR-T06 core-only exception không đổi. Next candidate xin riêng3C.1 sau reviewed choices, **chưa được authorization**; C2/3A BLOCKED/NO-GO.

| Trạng thái | Ý nghĩa |
| --- | --- |
| APPROVED | Chủ dự án đã phê duyệt đúng nội dung/phạm vi ghi trong record |
| PROPOSED | Thiết kế/chi tiết vận hành được đề xuất, chưa được phê duyệt |
| PENDING | Cần chủ dự án quyết định; chưa được chọn mặc định |
| REJECTED | Loại khỏi thiết kế đích; không cấp quyền xóa source/schema/history |

**1B: APPROVED WITH OPEN BLOCKERS / NOT COMPLETE.** Product approval đủ11 + DR-A11/DR-A12; không hỏi lại A/B/grouping/TTL/ship/SELF_ONLY/3 exact copies. CONSENT-01 capture/binding/reconfirmation và privacy notice/publication/legal basis, PRIVACY-01 legal/operational retention/legacy/active cases/backups, SUPPORT-01 actual channel/staff/capacity/case/public policy và dependent CONTRACT-01 verification còn PENDING/BLOCKED. THIRD_PARTY ngoài MVP, không prerequisite. **Full1B vẫn bắt buộc trước PR-2C.2/3A**, chỉ PR-2C.1 core được DR-T06 scoped exception và đã COMPLETE. Approval không runtime/operational proof; không scoped gate mới ở task này.

PR-1A/2A/2B đã có implementation/evidence trong working tree; baseline13–14 supersede trạng thái “chưa làm” lịch sử. **Docs-only hiện tại không mở PR-2C/3A/3B recovery/3C/3D.** Các câu hỏi mới dẫn chiếu records cha, không biến proposals cũ thành approval. Pure technical recommendations ở open-decisions mục3 được reviewer review sau policy approval, không cần hỏi owner chọn tên field/index/lock.

## 2. Registry

| ID | Quyết định | Status / phạm vi |
| --- | --- | --- |
| DR-A01 | Không Chat/Socket.IO/WebSocket chat, không inbox/email relay thay thế | APPROVED; giữ legacy source/tables/migrations |
| DR-A02 | React/TypeScript → NestJS/TypeScript → Prisma → PostgreSQL/Supabase; USER/ADMIN | APPROVED; USER vừa mua vừa bán, backend authority |
| DR-A03 | VPS ban đầu 2GB RAM | APPROVED; limits/load phải đo |
| DR-A04 | Docker Compose + Caddy hiện có | APPROVED; không deploy trong lượt này |
| DR-A05 | Không Redis/microservices/message broker khi chưa chứng minh nhu cầu | APPROVED |
| DR-A06 | Paid AI/search chỉ sau quota/concurrency/budget/fallback tests | APPROVED gate; values/enablement PENDING |
| DR-A07 | Giữ email giao dịch và FREE_EXCHANGE độc lập SALE | APPROVED |
| DR-A08 | Không online payment/escrow/carrier API/automatic refund | APPROVED phạm vi MVP |
| DR-A09 | Private contact sau final acceptance, participant-only; admin case authorization/audit | APPROVED principles/fields qua1B-03/04 và DR-A11; exact copy/storage/retention/case execution PENDING |
| DR-A10 | Không Coupon/Voucher mới; zero discount; giữ history | APPROVED; source đã thực thi ở PR trước |
| DR-A11 | Contact Handover UX: accepted committed participants xem contact trong transaction detail, call/copy; delivery-address conditional, no Chat | **APPROVED11/10/2026**, owner direct mục3/4/9; exact storage/API/copy/retention/support execution chưa approve/verified |
| DR-P01 | Model B: pending không stock/Order, accept atomic allocate + create Order | APPROVED |
| DR-P02 | Seller chọn request của mình, buyer quản lý own requests; no oversell/duplicate | APPROVED nguyên tắc; không buyer clock priority |
| DR-P03 | SALE PurchaseRequest PENDING hết hạn sau 48 giờ server time, restart catch-up | APPROVED **10/10/2026**, approval mục 1 của user hiện tại |
| DR-P04 | Seller tự giao hoặc carrier do các bên thỏa thuận; không carrier API | APPROVED **10/10/2026**, approval mục 1; operating proof/lost-damage details chưa chốt |
| DR-P05 | Ship fee thỏa thuận, buyer confirm trước Order, immutable fee snapshot; total authoritative | APPROVED **10/10/2026**, approval mục 1 |
| DR-P05-O | COD seller responsibility/collector, declarations/evidence/no auto fee/refund | APPROVED business qua1B-01/02/09,11/10; operating evidence/support verification chưa xong |
| DR-P06 | Contact conditional address/consent/privacy/access | APPROVED fields/principles qua1B-03/04/10/DR-A11; SELF_ONLY/3 copies/content version OWNER APPROVED DR-A12, NOT LIVE; capture/notice/basis/90d/legal/case/backup execution **PENDING**, không purge permission |
| DR-A12 | SELF_ONLY RECIPIENT +3 exact Vietnamese copies/version | **APPROVED 11/10/2026**, owner direct “Finalize CONSENT-01 for SELF_ONLY MVP”, mục2–4/6; THIRD_PARTY deferred, no OTP/SMS/recipient accounts, declaration≠verification. Record2c; live/capture/privacy execution excluded |
| DR-A13 | Gmail now/custom domain later, manual platform support | **APPROVED 12/10/2026 operating approach**, owner direct email-config task mục1/3/8; SMTP auth/From/Reply-To/support identities separate; actual send/receive/operator/public email/SOP/SLA verification PENDING, no ticket/relay/paid signup/deploy |
| DR-P07 | Cancellation/return/accepted-free recovery/admin support | APPROVED business qua1B-08–11; actions/schema/case/support actual implementation/verification chưa xong |
| DR-T01 | 5 request states, unavailable/pending/terminal/dedup policies | APPROVED business qua1B-05/06; exact SQL/API/CAS code là reviewed technical proposal, chưa source |
| DR-T02 | Một request/buyer/Listing, independent item acceptance, dedup buyer+Listing | APPROVED **10/10/2026**, approval mục 1; không seller-group |
| DR-T03 | Material reconfirmation/replay/dedup contract | APPROVED business qua1B-06/07; exact revision/fingerprint/DTO/locking mechanics technical spec, chưa implement |
| DR-T04 | Expand/cutover/rollback/legacy migration strategy | PROPOSED; không execution authorization |
| DR-T05 | One Order/item/PREPARING và exact Prisma/API/private schema | Mapping/initial state APPROVED1B-07; exact fields/constraints/client/private storage review spec, chưa schema/source; dependent privacy blockers giữ |
| DR-T06 | PR-2C.1 CORE SCHEMA ONLY, working tree/PostgreSQL sandbox exception | **APPROVED 11/10/2026**, owner direct “Authorized PR-2C.1 Core Schema Only”, mục2–7; additive core schema/client/tests/nullable compatibility only. Full1B NOT COMPLETE; no API/writer/contact activation/production |
| DR-R01 | Model A cho giao dịch SALE mới của target release | REJECTED; current legacy traffic/source chưa cutover |
| DR-R02 | Seller-group PurchaseRequest/items, buyer+seller active dedup | REJECTED bởi per-product approval mới; proposal cũ chưa từng APPROVED |
| DR-R03 | Default ship 30.000đ/seller cho Model B | REJECTED; source legacy fee vẫn giữ |

Không cộng records vào audit findings hoặc sửa counts lịch sử. Không đổi legacy coupon skips thành PASS.

### 2a. Approval records — 11/10/2026, owner direct instruction

| ID | Approved scope / amendments, record cha | Status / date / source |
| --- | --- | --- |
| 1B-01 | DR-P05-O: seller tổ chức/ứng phí/collector hoặc carrier thực hỗ trợ COD; buyer đúng total; seller theo dõi remit; no extra post-Order fee/accounting engine | **APPROVED 11/10/2026**; owner mục2/1B-01 |
| 1B-02 | DR-P05-O/P07: logistics≠cash proof, actor/time/declaration/reference thực, buyer received; fail no restock/debt/fees/refund; DELIVERED≠PAID | **APPROVED 11/10/2026**; owner mục2/1B-02 |
| 1B-03 | DR-P06: recipient/handover names/phones; full address khi giao tận nơi, meeting không home address; pending coarse area, accepted participant PII, no account-phone verification inference | **APPROVED amended 11/10/2026**; owner mục2/1B-03;2-method meeting mapping technical review, no third delivery enum |
| 1B-04 | DR-P06: explicit owner/version/actor/time/transaction terms; ordinary post-completion contact view≤7d; canceled active-return/support necessary access actor/case/reason/auth/audit | **APPROVED principles 11/10/2026**; owner mục2/1B-04;90d retention/legal/purge/backup/legacy/copy/live version **PENDING**, không blanket approval |
| 1B-05 | DR-T01: own pending cancel/reject;48h; unavailable/stock thiếu giữ pending/accept blocked, restore revalidate; no auto reject/restock/quantity/Order/terminal reopen | **APPROVED 11/10/2026**; owner mục2/1B-05 |
| 1B-06 | DR-T01/T03: same key/body original current resource, diff body409, diff key+pending409 owned ref; no alias/renewal; active allocated buyer+Listing Order blocks repeat; terminal new intent eligible; accept once/no leak | **APPROVED 11/10/2026**; owner mục2/1B-06 |
| 1B-07 | DR-T03/T05: one accepted request/Order/item, explicit PREPARING; legacy multiseller unchanged; material terms invalidate/unchanged no reconfirm; independent requests/cart clear only success+matching qty/version; no parent/partial reduction | **APPROVED 11/10/2026**; owner mục2/1B-07 |
| 1B-08 | DR-P07: buyer cancel request/seller agree-refuse reason or cannot-fulfill reviewed cancel; support for silence, no auto cancel/restock; final release once/atomic SHIP race | **APPROVED amended 11/10/2026**; owner mục2/1B-08 |
| 1B-09 | DR-P07/P05-O: actual returned verified resellable allocated qty once, no new partial return; shipping/lost/damaged/unverified no restock; post-delivery history preserved, relist moderation/no autoACTIVE/refund/fees | **APPROVED 11/10/2026**; owner mục2/1B-09; exact resolution schema/actions technical review trước code |
| 1B-10 | DR-P06/P07:72h **recommended, no hard cutoff**; late review;2-day acknowledgement **target, no unconditional SLA**; publish only proven staff/channel/capacity; assigned case/audit; no genericPATCH/impersonate/paid claim | **APPROVED amended 11/10/2026**; owner mục2/1B-10; actual channel/owner/SLA/case policy **PENDING**; old7-day resolution target chưa approval execution |
| 1B-11 | DR-P07/FREE: no accepted timeout/no-show abandonment inference; verified handover complete/no-handover cancel; consensus hoặc assigned admin evidence; separate reopen/reselect eligibility/moderation, no autorestock/recipient/rejected resurrection/free48h | **APPROVED 11/10/2026**; owner mục2/1B-11; PR-2B hide/type/stock guards giữ, recovery chưa implement |

**Scope cả11:** official Production MVP business contracts, source title ở update đầu trang; không authorization code/migration/deploy trong task này. APPROVED amendments supersede old draft tương ứng, không retroactively approve retention90d/purge/support channel/7-day resolution promise. [Open review](1B_OPEN_DECISIONS.md) giữ CONSENT-01/PRIVACY-01/SUPPORT-01/CONTRACT-01 PENDING/BLOCKED và consent/SOP drafts. Full1B chưa COMPLETE; no automatic implementation.

### 2b. DR-A11 — Contact Handover UX Decision Record

**Status APPROVED; date11/10/2026; source** owner direct instruction title ở update trên, mục3/4/9. **Scope:** Model B SALE participant handover sau atomic final ACCEPTED+Order commit; cùng private participant principles cho FREE flow riêng, không tạo SALE Order cho free. Không implementation authorization ở lượt này.

- Trước accepted: seller product/quantity/non-sensitive area/proposed method/confirmation state, no recipient phone/street/buyers khác; buyer no seller private phone. Structured quote → latest buyer confirm → seller final accept, không Chat.
- Sau commit: buyer seller handoverName/phone + agreed instructions; seller recipientName/deliveryPhone/instructions + full address chỉ khi giao tận nơi. Meeting chỉ agreed point/area, no mandatory home address/exact coordinates public; mapping SELLER_DELIVERY+requiresDeliveryAddress=false vẫn technical review, no third method enum.
- Detail UI contract APPROVED: reusable proposed TransactionContactCard, tel: “Gọi ngay”, Clipboard “Sao chép số”, real success/failure toast, loading/unauthorized/expired/unavailable, responsive; Mamihub typography/palette. No messenger platform integration, socket, public Listing telephone CTA. Component name/file là proposal, chưa source.
- Backend-gated authenticated participants, accepted/committed linked Order, explicit consent/snapshot binding; allowlists/no full User/Address, no-store, no phone/address logs/analytics/traces/query/localStorage/email. ADMIN role không bypass participant endpoint; assigned support actor phải case/reason/permission/audit riêng.
- Ordinary access trong giao nhận và tối đa7 ngày sau completed; cancel revoke ordinary counterpart access, preserve necessary narrowly authorized active return/support actor exception; case existence không reopen cho mọi participant.
- **Approval exclusions:** exact Vietnamese copy/candidate live policy version, third-party recipient provenance/capture enablement, encryption/key/storage/retention/purge/backups/legacy privacy mapping và actual support channel/person/SLA vẫn PENDING.90d chưa destructive permission. Acceptance tests và technical/API design trong spec, chưa chạy/implement.

Exclusions trên ghi đúng scope của **DR-A11 tại lúc approval**; DR-A12 sau đó đóng SELF_ONLY/3 exact copies/content identifier, không live publication hoặc privacy/support execution. THIRD_PARTY deferred, không remaining SELF_ONLY prerequisite. Không đổi DR-A11 rights/access/UX hoặc11 business approvals.

### 2c. DR-A12 — SELF_ONLY RECIPIENT APPROVED 11/10/2026

**Status/source:** APPROVED bởi chủ dự án trực tiếp “Finalize CONSENT-01 for SELF_ONLY MVP”, mục2–4/6, ngày11/10/2026. **Scope:** Mamihub Model B MVP business/UI copy và recipient policy, documentation contract; NOT LIVE/NOT IMPLEMENTED. 11 business approvals/DR-A11/PR-1A/2A/2B/2C.1 COMPLETE giữ nguyên, không sửa schema/migration/test/code hoặc mở PR-2C.2/3A.

**Approved recipient rule:** buyer chỉ khai báo/chọn thông tin giao nhận của chính mình và affirmative declare `recipientKind=SELF`. Backend future kiểm CurrentUser, supported kind, owned permitted data/selection version và server evidence; THIRD_PARTY/unsupported inputs fail closed, không cast thành SELF. Address ownership/name equality/account association không chứng minh danh tính/phone verified; không auto-check declaration, không tự gắn SELF cho legacy records. Không third-party form, OTP/SMS/recipient accounts. THIRD_PARTY **DEFERRED/OUT OF MVP**, historical proposals/data giữ; future approval riêng, không mandatory gate cho SELF_ONLY.

**Approved content identifier:** `mamihub-transaction-contact-v1` — OWNER APPROVED về nội dung, **NOT LIVE**. Exact3 copies (không gồm dấu blockquote/nhãn/newline):

Buyer request:

> Tôi xác nhận tên, số điện thoại và thông tin giao nhận đã cung cấp là của chính tôi. Tôi đồng ý để Mamihub sử dụng những thông tin này cho giao dịch và chỉ chia sẻ phần cần thiết với người bán sau khi yêu cầu được chấp nhận và đơn hàng được tạo thành công.

Buyer quote confirmation:

> Tôi đã kiểm tra và đồng ý với sản phẩm, số lượng, giá, phương thức giao nhận, phí giao nhận, người thu tiền và tổng tiền phải trả. Tôi xác nhận tiếp tục giao dịch theo các điều kiện đang hiển thị.

Seller handover consent:

> Tôi đồng ý chia sẻ tên và số điện thoại bàn giao mà tôi đã chọn với người mua của giao dịch này, chỉ sau khi tôi chấp nhận yêu cầu và đơn hàng được tạo thành công, nhằm phục vụ việc liên hệ và bàn giao sản phẩm.

Không sửa exact copy âm thầm; legal/privacy change cần revision/version mới + owner approval. Per-copy immutable UTF-8 digest/capture mechanics là technical contract ở [open decisions mục3](1B_OPEN_DECISIONS.md), chưa runtime. Notice riêng là draft PROPOSED/PENDING REVIEW; actual privacy URL/publication/purpose/legal basis chưa được phê duyệt hoặc chứng minh đã live.

**CONSENT-01 split:** SELF_ONLY product choice APPROVED;3 copies OWNER APPROVED;content version OWNER APPROVED/NOT LIVE;server capture/binding/reconfirmation/revocation TECHNICAL CONTRACT TO VERIFY/NOT IMPLEMENTED;privacy notice/publication/basis PENDING REVIEW;THIRD_PARTY DEFERRED/not blocker. **Overall CONSENT-01 NOT COMPLETE**. Caller không tạo actor/time/Order/provenance giả; no raw phone/address audit/hash/logs; future private/consent tables reviewedPR-3C, case tablesPR-3D. Core migration15 đủ cho core scope, không cần đổi để ghi policy này.

**Exclusions/gates:** PRIVACY-01 retention90d/legacy/address/key/encryption/active cases/backups/redaction và SUPPORT-01 real inbox/operator/hours/SLA/case authorization vẫn PENDING. Không approve legal compliance, purge hoặc publication bằng exact copy. **Gate1B NOT COMPLETE, PR-2C.2/3A BLOCKED, Production NO-GO**. Technical/API/services/private consent/contact vẫn NOT IMPLEMENTED; full privacy/access tests chưa chạy ở task này. DR-A11 aftercommit participant contact/tel/copy/no-store/7d/case exceptions/no Chat giữ nguyên.


## 2d. DR-A13 — Gmail hiện tại, custom domain sau này

**APPROVED OPERATING APPROACH — 12/10/2026.** Nguồn: chỉ dẫn trực tiếp của chủ dự án “Refactor Email Configuration for Gmail Now, Custom Domain Later”, mục1/3/8. Scope: email tự động và hỗ trợ của nền tảng, không phải liên lạc buyer–seller.

- SMTP authentication dùng `MAIL_HOST/PORT/SECURE/USER/PASSWORD`; sender identity dùng `MAIL_FROM_NAME/MAIL_FROM_EMAIL`; `MAIL_REPLY_TO` và `SUPPORT_EMAIL` optional, được kiểm tra mailbox hợp lệ. Support không thay đổi recipient của OTP/reset/order notification.
- MVP dùng Gmail riêng hiện tại, admin trả lời thủ công. Chuyển sang domain đã xác minh bằng cấu hình SMTP/provider, From, Reply-To, support mailbox và DNS tương ứng; không thay nghiệp vụ/template. Không mặc định Gmail cho phép gửi bằng domain chỉ vì đổi From.
- Public Help/Footer chỉ hiển thị email hỗ trợ hợp lệ qua `VITE_SUPPORT_EMAIL`; biến public build-time này phải được vận hành đồng bộ với `SUPPORT_EMAIL`. Không có email giả, Chat, relay, inbox reader hoặc ticket system.
- **Verification PENDING:** mailbox thực tế/nhận thư, SMTP deliverability, public live contact, admin phụ trách, giờ làm việc, SOP và năng lực trước khi công bố SLA. Automated tests dùng mock transporter, không xác minh inbox thật. Không gửi thư thật hoặc thay credentials/DNS/deploy trong task này.

SUPPORT-01 không COMPLETE. DR-A11/DR-A12, exact consent v1 NOT LIVE, PR-1A/2A/2B/2C.1 COMPLETE và Gate1B NOT COMPLETE/C2/3A BLOCKED/Production NO-GO giữ nguyên. Evidence kỹ thuật và failures trung gian ở [baseline mục16](BASELINE_TEST_REPORT.md); checklist chuyển provider/domain ở [runbook mục3a](DEPLOYMENT_RUNBOOK.md).

## 3. Architecture và scope đã chốt

**Nguồn DR-A01–08:** Các chỉ dẫn trước của chủ dự án trong phiên; được tái xác nhận ở chỉ dẫn Model B/1B. Ngày tổng hợp record 10/10/2026, không bịa thời điểm approval trước đó.

- Backend quyết định auth/role/ownership/price/quantity/stock/fees/transactions; frontend không tự tạo commitment hoặc protected Supabase writes. Không thêm BUYER/SELLER roles.
- Một NestJS process + Caddy trên VPS 2GB, Supabase PostgreSQL bên ngoài; test dùng Compose PostgreSQL local riêng. Ưu tiên bounded PostgreSQL queries/transactions/timer/cron, không worker cluster/queue broker hoặc refactor rộng.
- Paid external search/AI phải có quota, concurrency limit, budget cap và fallback đã test trước enablement. Baseline pricing và save Listing độc lập provider; không paid calls trong tests.
- Giữ transaction email sau commit; email không DM relay. Không ChatModule/ChatProvider/ChatPage activation, unread polling hoặc socket proxy. Không xóa Chat migrations/dependencies/data trong cleanup UI.
- FREE_EXCHANGE → ExchangeRequest riêng; không cart/SALE checkout/PurchaseRequest hoặc tự áp TTL SALE lên free requests. Request note/message hiện có không phải Chat thread.
- DR-A10 (approval loại coupon trước lượt này): new subtotal = Σ(unitPrice×quantity), discountAmount=0, total=subtotal+shippingFee. Body/query couponCode kể cả null/rỗng bị reject; giữ Coupon/CouponRedemption/discount receipts/audit/history. Không nới CHECK để re-enable coupon. Source removal/baseline ở report mục 10; BASE-001 retained/out-of-release, chưa fixed.

## 4. Model B và grouping — APPROVED

**DR-P01/P02 authority:** Chủ dự án chọn Model B ở lượt trước, tiếp tục xác nhận trong chỉ dẫn này. Pending requests không reserve/decrement stock hoặc tạo COD Order. Nhiều buyers request cùng listing stock1; chỉ seller accept hợp lệ phân bổ hàng và tạo Order cùng transaction. No partial mutation/oversell, accepted retry không tạo/decrement lần hai. Backend authorization: buyer own requests, seller own listing/request; admin chỉ approved case actions + audit. Server createdAt/id sorting chỉ để hiển thị, không auto buyer priority.

**DR-T02 authority/date/scope:** User “Những quyết định mới đã APPROVED”, 10/10/2026; **SALE PurchaseRequest per product**:

1. Một request thuộc một buyer và đúng một Listing, có quantity của listing đó. Buyer có thể request nhiều Listing cùng seller; không unique buyer+seller.
2. Cart nhiều Listing tạo nhiều requests độc lập, mỗi item có kết quả riêng. Seller A không chờ B; seller có thể accept A và reject B dù cùng seller/cart.
3. Dedup active request theo **buyer+Listing**. Exact partial index/retry/body-conflict mechanics là DR-T01/T03/T05 proposal; không thu hẹp nhiều buyers cho cùng Listing.
4. Không tự giảm quantity hoặc accept một phần khi thiếu stock; partial quantity feature riêng chưa được phê duyệt. Proposal MVP quantity immutable trong request, deliberate cancel/new request nếu buyer muốn đổi.
5. **APPROVED1B-07 ngày11/10:** một accepted request tạo một Order + một OrderItem quantity=N, explicit PREPARING cho cả2; exact SQL/storage technical spec. Giữ multi-seller Orders cũ, không convert/backfill/release allocated stock.

**DR-R01/R02/R03:** Không implementation mới Model A, seller-group request hoặc fee mặc định 30k cho Model B. Legacy current checkout/Orders vẫn được phục vụ cho đến cutover được duyệt; không đổi semantics trong docs/PR-1A.

## 5. TTL và giao nhận — approval mới

### DR-P03 — TTL 48 giờ

**APPROVED 10/10/2026; nguồn:** user mục 1; chỉ SALE PurchaseRequest PENDING.

- expiresAt = server createdAt + **48 giờ**, không caller timestamp. Persist EXPIRED bằng backend, recovery quá hạn sau restart.
- Expiry không tăng/giảm stock, không Order/redemption, vì pending chưa allocated. Không expire accepted Orders, legacy PROCESSING hoặc FREE_EXCHANGE theo rule này.
- Không tự gia hạn khi refresh, retry, confirm hoặc requote. Same logical create key phải replay original resource dù đã expired; không tạo vòng TTL mới.
- Cadence/batch/time implementation còn technical proposal; mutations phải kiểm deadline kể cả job chậm. Không cho operator đổi 48 giờ tùy tiện; thay policy cần approval/version rõ.

### DR-P04 — Delivery methods

**APPROVED 10/10/2026; nguồn:** user mục 1. Seller tự giao hoặc các bên thỏa thuận carrier bên ngoài; không carrier API, fake tracking, escrow hoặc suy ra đã thu COD từ trạng thái shipped/delivered. Exact enum tên `SELLER_DELIVERY` / `MANUAL_CARRIER` là **PROPOSED**, chưa có schema.

Các business handoff/cash/return/free recovery rules đã APPROVED1B-01/02/08–11; operating evidence/contact/case details chưa verified. Technical mapping direct meeting trong SELLER_DELIVERY + address-required flag ở spec, chỉ2 methods. Không inbox/SMS/email relay hoặc method/carrier API thứ ba.

### DR-P05 — Shipping fee và tiền

**APPROVED 10/10/2026; nguồn:** user mục 1. Ship fee do các bên thỏa thuận và buyer confirm **trước** official Order. Không default 30k/seller cho Model B; null/unset fee không đồng nghĩa 0 hoặc miễn phí. Fee=0 phải được chọn/thỏa thuận rõ và buyer confirm.

Backend stores immutable confirmed shippingFee snapshot; subtotal=unitPrice×quantity, discountAmount=0, total=subtotal+shippingFee. Recheck backend integer bounds/prices/quantity; không trust FE totals. Listing edits không đổi Order fee/price/history. Method/fee/important terms đổi phải reconfirm latest quote. Exact quote revision mechanism là DR-T03 PROPOSED; yêu cầu consent mới đã APPROVED.

**DR-P05-O business APPROVED1B-01/02/09:** seller tổ chức/ứng ship/collector hoặc carrier thu hộ khi có thật, seller theo dõi remit; no extra post-Order fees/auto refund/paid assumption. Evidence declarations và logistics tách. Operational proof/support contract vẫn PENDING; không accounting/payment module.

## 6. Contact và hậu giao dịch — business approved, execution còn blocker

### DR-A09 — Visibility/authorization

**APPROVED 10/10/2026, nguồn:** user mục 1 và 4; áp cho target Model B, có thể áp principles tương đương cho FREE_EXCHANGE sau review độc lập.

Public Listing không phone/street address. PENDING seller chỉ product/quantity/needed coarse delivery area, không full contact; buyer xem quote/fee/method/confirmation state. Chỉ **final ACCEPTED transaction đã commit Order** mới cho buyer/seller xem cần thiết theo participant authorization. Owner cung cấp/consent contact; không contact từ account khác, không derive verified User phone từ Address.phone. ADMIN chỉ khi có support permission phù hợp **và audit**, không mặc định full contact vì role ADMIN.

Đoạn Order commitment trên áp SALE Model B; FREE_EXCHANGE dùng accepted ExchangeRequest transaction riêng theo1B-11, không tạo Order để expose contact.1B-04 ordinary contact completed≤7d và necessary active-case access exceptions áp đúng actor/case, không global reopen.

**DR-P06 split:**1B-03 fields approved: recipient/handover name/phone, full address khi giao tận nơi, meeting không home address; pending coarse area; no full User/Address/coordinates/placeId.1B-04 consent/access principles approved: version/actor/time/transaction/revision, ordinary completed≤7d; cancelled active return/support exception đúng actor/case/reason/auth/audit. **Exact copy/live version/recipient-owner capture, legal/private/case/legacy/backup retention execution PENDING**,90d proposal chưa purge permission. Chưa implement payload/storage/actions này.

Current legacy source seller PROCESSING view vẫn trả addressSnapshot đầy đủ; buyer thiếu seller logistics contact. Đây là source gap cần PR-3C policy/serializer review, không được trình bày là private-handover đã hoàn thiện.

### DR-P07 — APPROVED business; operational/technical verification còn BLOCKED

Nguồn proposal ngày10 là user mục3 lúc đó chưa approval; **nay owner direct11/10 mục2,1B-08–11 APPROVED amended**, contracts mục2a/open review supersede các ghi chú proposal lịch sử dưới đây.72h là recommendation/no hard rejection;2-day acknowledgement target/no unconditional SLA; support channel/staff/public policy chưa verified. Không approval retention90d hoặc auto-refund.

- Trước acceptance: own buyer cancel, seller reject, expiry bởi server; không stock effects. Server expiry đã APPROVED DR-P03; exact cancel/state CAS contract cần DR-T01 review.
- Accepted/unshipped: buyer **yêu cầu** hủy; seller chấp nhận/từ chối theo thực tế. Seller có thể hủy khi chưa bàn giao và không thực hiện được. Chỉ successful cancellation release allocated quantity đúng một lần; không automatic refund.
- SHIPPING: không restock vì nút cancel; buyer báo từ chối/vấn đề. Chỉ actual returned + verified resellable được restock. Lost/damaged không mặc định available.
- DELIVERED: không reopen/restock tự động; reviewed physical-return resolution giữ history.72h recommended report/no hard cutoff, late review; manual fees/refund không platform collection. Exact operational proof/support execution PENDING.
- Admin: named authorized case action; actor/reason/timestamp/audit, transactional idempotent inventory adjustments; không generic PATCH status/raw SQL routine/helpdesk module lớn.

Business cancel/return/free recovery và SELF_ONLY/3 exact consent copies đã approved; consent capture/publication/retention/case/storage/named actions/actual support verification còn thiếu. Existing PROCESSING buyer cancel/PREPARING seller reject/RECEIVE_RETURN không tự đủ new reason/resellable proof contract. Không bật acceptance mới khi thiếu approved policy execution/privileged support paths.

## 7. Technical proposals và migration

- **DR-T01 business APPROVED1B-05/06:**5 states/pending cancel/reject/expiry/unavailable/replay/dedup/active allocated Order gate. SQL partial pending index/CAS/time/authorization implementation là technical spec, chưa source. Accepted request không revert do Order cancellation; pending unavailable không bulk reject, terminal không reopen.
- **DR-T03 PROPOSED:** quoteRevision + buyerConfirmedRevision/confirmedAt, no extra REQUOTE enum. Initial request chưa có negotiated shipping → unconfirmed quote; seller propose method/fee tạo revision, buyer confirm exact revision, seller final accept. Confirmation nguyên vẹn không bắt confirm lần hai. Price/quantity/address/method/fee/material terms đổi làm invalid consent; no deadline extension, no stock allocation tại proposal/confirmation. Direct API per request + buyer-scoped requestKey/fingerprint và unique Order link; không generic idempotency framework.
- **DR-T05 split:** direct Listing/quantity/no parent + one Order/item/PREPARING business APPROVED1B-07; nullable unique link/address expansion/private storage, fields/checks/RLS/runtime contracts theo [schema spec](PR_2C1_IMPLEMENTATION_SPEC.md), technical proposal/NOT IMPLEMENTED. Existing default PROCESSING/legacy multi-seller preserved; new writer explicit both Order/item PREPARING, no second ACCEPT.
- **DR-T04 PROPOSED:** additive forward migrations, no history rewrites/legacy conversion; compatible readers trước writers; source legacy checkout freeze/drain tại cutover, không silently đổi Order response thành request. Rollback compatible images/writes closed, không bật lại coupon/Model A creators. Test full history/SQL-only constraints/RLS/legacy/restore trên sandbox trước staging được phép.

## 8. Gate và lịch sử supersession

| Phần | Gate hiện tại |
| --- | --- |
| Model B/per-product/TTL/delivery/confirmed fee/no Chat/no coupon | Product APPROVED; không cần hỏi lại |
| 1B tài liệu approvals mới | Đã đồng bộ; **1B tổng thể chưa COMPLETE** |
| PR-1A | Có working-tree implementation/evidence, baseline11–12; không chạy lại ở lượt docs-only này |
| PR-2A/2B | **COMPLETE trong working tree**, baseline13–14; invariants giữ, không GitHub merge/deploy claim |
| PR-2C.1 | **COMPLETE working tree/sandbox**, DR-T06 exception, migration202610110001_purchase_request_core/33 schema tests; no API/runtime activation |
| PR-3C.1 | **COMPLETE working tree/sandbox foundation**, DR-T07 scope + AUTH-TRIAGE-02 baseline20:verified narrow password-change navigation fix,2 consecutive full browser PASS/all mandatory regression PASS; baseline19 failures preserved. No live capture/contact/key recovery or activation; business approvals unchanged |
| PR-2C.2 | **COMPLETE scoped working tree/guarded sandbox**, DR-T08 và baseline21. Buyer API chỉ test-module mounted, synthetic SELF capture; activation/full1B BLOCKED. No production route/feature flag, allocation/Order/contact UI/API |
| PR-3A.1 | **COMPLETE authorized working tree/sandbox DR-T09**, baseline22; structured quote/confirmation/own withdrawal, no Order/stock/contact or production activation |
| PR-3A.2–.4 | **BLOCKED full1B, chưa authorized**; final acceptance/expiry processor/frontend cutover chưa implement; publication/basis/PRIVACY-01/SUPPORT-01/dependent CONTRACT-01 execution chưa xong |
| PR-3B | Accepted-free business1B-11 APPROVED; implementation chưa giao, case/privacy/support contract vẫn blocker; PR-2B COMPLETE giữ |
| PR-3C/3D | BLOCKED consent capture/publication/legal retention/actual support/case contract; approved copy không auto PII access |
| PR-4/5 | Independent security/resource/mail/baseline AI work có thể giao; paid enablement vẫn gate |
| PR-6 | BLOCKED toàn bộ release acceptance, legacy cutover/privacy/restore/load; không deploy authorization |

| Mốc trong phiên | Thay đổi |
| --- | --- |
| Audit/no-Chat | P1-001/002 Chat ngoài release; source/tables/history giữ |
| Model B approval | DR-P01/P02 APPROVED; Model A target REJECTED; seller-group/48h/fee còn proposal lúc đó |
| 0A/0B | Sandbox/full migrations/baseline, coupon CHECK failures thực tế; xem report lịch sử |
| Coupon removal | DR-A10 APPROVED, guard/UI removal đã implement; BASE-001 chưa fixed, archival skips rõ |
| **10/10/2026 Finalize 1B** | DR-P03/P04/P05/DR-T02/DR-A09 được owner approve mới; seller-group/buyer+seller dedup/default30k superseded; return/support/privacy details còn unresolved |
| **11/10/2026 PR-2A/2B + Finish Gate1B docs** | Existing invariants implementation/tests COMPLETE;11 pending owner questions + technical recommendations đã cụ thể hóa. **Không approval mới/không1B unlock** |
| **11/10/2026 Gate1B Approval Registry review** | Owner approve11 records với contact/retention/SLA amendments; business APPROVED, consent/retention/support execution còn blockers. Static technical/schema spec prepared, **Gate NOT COMPLETE / PR-2C.1 BLOCKED** |
| **11/10/2026 Contact Handover review** | DR-A11 UX/private contact/call-copy APPROVED theo owner; consent draft/provenance/API/storage/case/legacy review refined, no source/SQL. **Full1B NOT COMPLETE**, no scoped unlock |
| **11/10/2026 Core schema exception** | DR-T06 approved working tree/sandbox only; PR-2C.1 COMPLETE/migration15/33 schema tests theo baseline15; full1B NOT COMPLETE, no activation |
| **11/10/2026 SELF_ONLY consent approval** | DR-A12 SELF_ONLY +3 exact copies/v1 content APPROVED, NOT LIVE; THIRD_PARTY deferred/not SELF_ONLY blocker; capture/privacy/support/activation still blocked, docs-only |

Quyết định thiếu approval phải giữ PROPOSED/PENDING; exact technical review không được agent tự đánh dấu hoàn tất hoặc scoped unlock. Không source Model B/schema/deploy ở lượt này.
