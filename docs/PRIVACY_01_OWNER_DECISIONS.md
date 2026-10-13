# PRIVACY-01 — Gate 1B closure decision packet

**13/10/2026 · D-PV01–04 PENDING / NEEDS REVIEW.** Packet lựa chọn/evidence, không approval/scoped exception/legal sign-off. [Registry](PRODUCT_DECISIONS.md), [open gates](1B_OPEN_DECISIONS.md), [source/privacy review](PRIVACY_01_REVIEW.md), [notice DRAFT](MAMIHUB_PRIVACY_NOTICE_DRAFT.md), [CONTRACT-01 §12](PR_2C1_IMPLEMENTATION_SPEC.md). Thay presentation proposal cũ, không thay approved decisions.

Model B/per-Listing/48h/SELF_ONLY/3 exact copies/7-day contact access/DR-A11/DR-A13 giữ APPROVED, không hỏi lại. Privacy-L1/L2 COMPLETE; **chỉ D-PV01 browser-street removal đã approved riêng và implemented**. Retention/legal/provider/keys/support choices chưa duyệt. Sprint docs-only: application tests NOT RUN, baseline15–18 giữ counts cũ.

## 1. Bốn câu approval owner có thể chốt ngay

**Mẫu để owner trả lời, hiện PENDING**, không phải approval của agent. Design preference không thay legal/operational evidence và không mở full1B/C2/3A.

| ID | Recommended / câu approval đề nghị | Verification không thể thay bằng owner checkbox |
| --- | --- | --- |
| D-PV01 | “Tôi chọn minimize contact, candidate30 ngày từ terminal event đáng tin cậy, hold theo case/fields/reason/review date; giữ historical Order/addressSnapshot. Chỉ duyệt design preference, chưa duyệt legal retention/purge.” | Legal/privacy: purpose/basis/necessity/rights exceptions, financial/consent schedule. Ops: redaction/restore plan. |
| D-PV02 | “Tôi xác nhận operator và chỉ định privacy/legal reviewer cùng provider administrators theo bảng§3; provider register dựa evidence thực tế, thay luồng tùy chọn cần authorization riêng.” | Actual entity/region/subprocessors/terms/DPA/transfer/filings/exemptions applicability và processing start dates. Không suy exemption từ MVP2GB. |
| D-PV03 | “Tôi chọn private table tách core/financial và authenticated field encryption với versioned backend-only keys làm target; activation sau rotation/recovery/restore drill. Backup14d là candidate, không lệnh xóa.” | Security threat model, key custodians/escrow, actual TLS/grants/offsite/RPO/RTO. Fallback plaintext cần explicit risk acceptance riêng. |
| D-PV04 | “Tôi chọn Gmail/manual support đã duyệt, chỉ định admin chính/dự phòng/giờ nhận và duyệt SOP draft; chỉ publish notice/support khi actual channel/capacity và legal/privacy review được xác minh.” | Receiving/public config/coverage/deadline drill, reviewed notice URL/content và legal sign-off. |

## 2. D-PV01 — Exact retention/access proposal

Evidence PRIV-003/006, review§5–6: Order chưa trusted completion clock; **PurchaseRequest ACCEPTED/resolvedAt không kết thúc Order**. L1 đã minimize seller/admin Order responses; L2 bỏ persistent street/profile và isolate cache. Không permission xóa dữ liệu DB.

| Event / nhóm | Clock/access/candidate storage rule | Hold/redaction boundary |
| --- | --- | --- |
| Request PENDING rồi REJECTED/CANCELLED/EXPIRED, chưa Order | Counterpart denied. Anchor=server resolvedAt đã commit; candidate contact30d từ anchor.48h chỉ state expiry, không row/storage TTL | No trusted terminal event ⇒ anomaly review, không fake anchor/purge. |
| Accepted Order đang giao | Participants necessary fields; **không** start30d từ accept hay request expiresAt | Purpose giao nhận/return active; storage hold≠read grant. |
| Final completion | Trusted server Order completion event xác minh nhận hàng; ordinary `now < completedAt + 7 days` | Candidate30d từ anchor. Không updatedAt/client/payment declaration; DELIVERED≠PAID. |
| Final cancellation | Ordinary counterpart revoke tại commit; anchor=final cancellation event, không cancel-request/seller silence | Candidate30d; only explicit valid case grants có necessary access. No automatic refund/restock. |
| Post-delivery return/complaint | Không reset completion hoặc ordinary7d | Separate case need/hold; không restart30d cho mọi payload khi return/case đóng. |
| Hold | caseId/custodian/purpose/reason/necessary field classes/createdAt/reviewDueAt/releasedAt; đề xuất weekly review khi active | Legal hold theo lệnh/need thực tế; overdue review escalate, không tự destroy evidence. Read grant expired/revoked deny dù storage hold còn. |
| Hold release | Giữ original anchor; deadline đã qua ⇒ eligibility cho reviewed redaction subset không còn hold | Không auto gia hạn30d khi case closure; hold khác giữ đúng subset. Execution cần task riêng. |
| Redaction | Remove unneeded private payload/optional delivery fields theo approved plan; preserve financial fields/opaque links/minimal consent proof/access tombstone | Không rewrite price/discount/stock/shipping/history, cascade User/Order hoặc purge cron trong sprint này. Backup/key copies/restore suppression cùng plan. |
| Legacy addressSnapshot | Giữ nguyên storage; L1 view minimization tiếp tục | Không fake missing completion clock/SELF consent. Field inventory/dry-run/hold-aware redaction riêng sau approval. |
| Financial/consent/other metadata | Legal schedule riêng có purpose/start clock/deadline/rights exception; không đoán số năm hoặc dùng contact30d cho consent | Logs/auth/request180d/7d/30d/24h candidates ở review§6 chưa APPROVED. Consent actor linkage vẫn personal data sau payload redact. |

Alternative90d contact chỉ nếu documented support/evidence need + legal necessity review; exposure dài hơn, access7d không đổi. Không coi30d/90d là lawful statutory default. Owner chọn preference; legal/privacy duyệt actual schedule, ops chứng minh khả thi. **D-PV01 PENDING / NEEDS LEGAL REVIEW** ngoại trừ scoped street choice.

## 3. D-PV02 — Điền thông tin thực tế, không credentials

Không password/API keys/connection strings; evidence redacted hoặc contract reference. Không suy live region từ URL/.env.example.

| Record cần điền | Actual value/evidence (hiện thiếu) | Responsible role |
| --- | --- | --- |
| Tên/tư cách cá nhân hoặc đơn vị vận hành, liên hệ hợp lệ | OWNER TO FILL, không invent pháp nhân | Owner |
| Privacy/legal reviewer, escalation responsibility | OWNER TO ASSIGN + scope/date sign-off | Owner + reviewer |
| Supabase administrator/backend DB role | TO VERIFY dashboard/region/TLS/grants | DB operator |
| Supabase/PostgreSQL primary/replicas/backups | TO VERIFY entity/region/subprocessors/processing start | DB operator + reviewer |
| Cloudinary ảnh/avatar/listing | Source exists, live enablement/region/terms/deletion/retention TO VERIFY | Provider admin + reviewer |
| Google OAuth | Source exists, actual client/data/terms/locations TO VERIFY | Auth/provider admin + reviewer |
| Gmail SMTP/support | Approach APPROVED, actual mailbox/custody/capability/terms/location TO VERIFY | Mail operator + reviewer |
| Geocoder/location provider | Source exists, actual provider/input precision/on-off/region TO VERIFY | Backend operator + reviewer |
| OpenRouter/AI/market search | Optional; actual runtime flags/provider/data TO VERIFY. Sandbox disabled≠production disabled | Owner + backend operator + reviewer |
| VPS/offsite backup/log storage | Target2GB/Compose/Caddy approved; actual host/region/access/retention TO VERIFY | VPS/backup operator + reviewer |

Each provider record: purpose/data/recipient legal entity, controller/processor/other role **legal-reviewed**, locations/subprocessors, retention/deletion/access, terms/DPA, processing start, transfer/filing conclusion/receipt/deadline if applicable. OPTIONAL/DISABLED chỉ khi actual runtime evidence xác nhận; packet không tự tắt features hoặc khẳng định provider production nào disabled. Không mua dịch vụ mặc định.

Reuse legal map review§2: [Luật91/2025/QH15 chính thức](https://vanban.chinhphu.vn/?classid=1&docid=214590&pageid=27160), [NĐ356/2025/NĐ-CP chính thức](https://chinhphu.vn/?classid=1&docid=216387&pageid=27160&typegroupid=4). Trang chính thức kiểm lại12/10/2026 ghi hiệu lực01/01/2026; không legal sign-off. Reviewer xác định sharing/transfer/filings/staffing/exemptions thực tế theo mapped provisions Luật20–22/33/37–38, NĐ18–20/41; owner approval không thay applicability conclusion. **D-PV02 PENDING / NEEDS LEGAL REVIEW.**

## 4. D-PV03 — Storage, keys, backup

Recommended PR-3C.1: private table tách Order/PurchaseRequest financial/core; minimize buyer/seller name/phone, address chỉ giao tận nơi, necessary instructions/agreed meeting point. No raw PII core JSON/consent audit/log/query/email; linked metadata cũng private.

Reviewed authenticated encryption primitives/library (ví dụ Node crypto AES-256-GCM), unique random nonce/key, tag, formatVersion/keyId; AAD bind request/actor/capability/selectionVersion/purpose/schemaVersion. KeyId là reference, không key material. Keys backend-only từ restricted secret file/runtime mount ngoài Git/frontend/Prisma/log; key custodian và escrow độc lập backup/dump. No crypto tự chế/paid key service mặc định. RLS/TLS/grants vẫn cần vì encryption không che metadata/runtime compromise.

Rotation: active new-write key, allowlisted old read versions; bounded verified re-encryption trong task riêng. Không destroy old key khi ciphertext/backup/hold còn cần. Recovery drill isolated backend, decrypt synthetic/held snapshot; tamper/wrong/missing key fail closed, no plaintext fallback. Security ký threat model; ops ký recovery/rotation/restore evidence trước activation.

| Option | Threat model / residual risk | Gate |
| --- | --- | --- |
| Recommended field encryption + authorization + encrypted backup/separate escrow | Giảm privileged DB/dump payload disclosure; runtime with keys/metadata/participant copies vẫn risk | Owner design + security review; actual key/TLS/grant/drill evidence activation |
| Fallback provider at-rest + strict backend/DB least privilege, separate private table/encrypted backup, no field encryption | Đơn giản hơn nếu không vận hành key recovery; DB privileged readers/dump vẫn plaintext; **không tương đương** option1 | Explicit owner risk acceptance + security/legal sign-off; hiện chưa selected |
| Chưa đủ hai option | Synthetic sandbox only; deny external private-data activation | Không silently weak/default encrypt |

Rolling backup14d **CANDIDATE** từ backup creation;30d alternative nếu recovery need chứng minh. Actual RPO/RTO/frequency/offsite region/custodian/escrow/holds/expiration cần ops + legal review. No backup/key/row deletion authorization. Restore quarantine, replay post-backup redaction/revocation/expired grants/holds và invalidate restored auth/OTP/reset theo reviewed recovery plan **trước traffic**. Durable restriction journal/access tombstones cần source độc lập old backup; DB-only restore không đủ. **D-PV03 PENDING / NEEDS SECURITY/OPS/LEGAL REVIEW.**

## 5. D-PV04 — Operating checklist thực hiện bằng người phụ trách

Giữ DR-A13 dedicated Gmail/manual reply/future domain config-only, không ticket/inbox polling/Chat/relay. Agent không gửi mail/đọc inbox/mở unpublished URL ở sprint này.

| Action/evidence | Responsible role | Cần xác minh, hiện PENDING |
| --- | --- | --- |
| Confirm actual support mailbox/custody | Owner + mail operator | Public email/ownership/coverage, không credentials |
| Controlled receiving + reply test | Mail operator | Timestamp/message reference + receiving/reply result redacted; SMTP sender≠inbox proof |
| SUPPORT_EMAIL/MAIL_REPLY_TO/VITE_SUPPORT_EMAIL, FE rebuild | Release operator | Actual consistency/valid mailto, public logged-out/suspended reachability |
| Admin chính/dự phòng, giờ kiểm email/escalation | Owner + support admin | Named people/real schedule/capacity; chưa promise SLA |
| Suspended intake | Support admin | Public email không login; reviewed minimal identity check, không xin password/OTP/token |
| Rights request SOP/private register | Privacy lead + legal reviewer + admin | receivedAt/type/minimal identity check/applicable calendar/deadline/extension reason/third-party coordination/action evidence |
| Incident intake/escalation | Security operator + privacy/legal lead | Classification/containment/evidence/provider coordination/required recipients/clock; actual rehearsal/escalation contacts |
| Dispute/cancel/failed delivery/return/free no-show | Support admin | Case reference/assignment/reason/fields/evidence; named authorized actions, no generic status PATCH/refund/restock |
| Deadline/absence coverage drill | Owner + admin + reviewer | Incoming rights request ngày nghỉ/operator absence, applicability/exception escalation table, capability evidence |
| Final notice/publication | Owner + legal/privacy reviewer + publisher | Replace placeholders bằng facts, reviewed content/version/purpose/basis/provider/retention/rights; actual HTTPS URL/accessibility/config + sign-off |

Manual register/Gmail thread **không** backend case permission; PR-3D authorization/audit phải có trước sensitive API exception.1B-10:72h complaint recommendation/late allowed;2 business days business acknowledgement target chỉ khi capacity verified. Privacy rights legal clocks khác SLA: reuse review§2 map NĐ356 Điều5 về thủ tục/phản hồi/thực hiện/gia hạn và [Công báo](https://congbao.chinhphu.vn/van-ban/nghi-dinh-so-356-2025-nd-cp-468371.htm). Reviewer ký applicability/clock/deadline table từng type; operator drill không thay statutory duties. Incident Luật23/NĐ28–29 có phạm vi/điều kiện riêng, không thay bằng72h complaint guideline. **D-PV04 PENDING / NEEDS LEGAL/PRIVACY/OPS REVIEW; SUPPORT-01 verification PENDING.**

Notice/legal review tiếp tục bao gồm classification của actual child/health/location content trong listing/images/reports theo review§2, purpose/minimization/moderation và seller/provider sharing responsibilities. Không bổ sung thu thập DOB/health/ID hoặc coi SELF_ONLY giải quyết mọi dữ liệu recipient legacy; không bỏ yêu cầu đã có trong privacy packet trước đây.

## 6. Shortest path đề nghị — không mở gate

1. Owner trả4 design choices§1 và điền/assign§3/5; reviewers ghi conclusions/evidence theo existing D-PV01–04, không duplicate blockers.
2. Backend/security/QA review CONTRACT-01§12 + D-PV03 option cho **PR-3C.1 private schema/consent foundation**. Resolve policy-affecting fields/key/hold choices trước migration;30d/14d không destructive execution trong foundation.
3. Khi approved scope/contract/sandbox/rollback đủ: **đề nghị owner giao riêng PR-3C.1 scoped sandbox-only**, không agent cấp exception. Sau foundation tests mới đề nghị request/quote/confirm và atomic accept. C2/3A vẫn full1B BLOCKED trừ explicit authorization mới.
4. Activation đợi server capture/private/case/concurrency/access tests, notice/support/provider/legal/key/backup evidence và PR-6 release approval. Không Redis/microservice/broker.

**Giữ:** D-PV01–04 PENDING ngoài approved browser-street subchoice; PRIVACY-01 PENDING, CONSENT-01 capture/publication PENDING, SUPPORT-01 ops verification PENDING, CONTRACT-01 activation BLOCKED, Gate1B NOT COMPLETE, PR-2C.2/3A BLOCKED, Production NO-GO; PR-1A/2A/2B/2C.1 và Privacy-L1/L2 COMPLETE. Application tests NOT RUN/docs-only; không source/migration/DB/deploy/commit/push/merge.
