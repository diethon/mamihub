# Mamihub: Chat, địa chỉ Việt Nam và các gap tài khoản

Hoàn thành 03/10/2026. Giữ kiến trúc React → NestJS modular monolith → Prisma 7 →
PostgreSQL/Supabase, USER/ADMIN, thiết kế Stitch, Baloo Bhaijaan 2, Be Vietnam Pro
và palette Mamihub. Không chạy lại audit toàn bộ.

## Chat

- DB: `Conversation`, `ConversationParticipant`, `ChatMessage` (TEXT/IMAGE).
  Unique pair + product key chống conversation trùng; unique sender/clientId hỗ
  trợ retry idempotent. Index conversation/latest và message/conversation/time.
- REST `/chat/conversations`, `/:id`, `/:id/messages`, `/:id/read`, `/chat/unread`.
  Cursor pagination cho list/history. Product context chỉ reference Listing.
- Nest Socket.IO namespace `/chat`; events `message.new`, `conversation.read`,
  `typing`, `session.invalid`. Tin nhắn được commit trước khi emit.
- JWT + live-session verification chung với HTTP. Kiểm tra membership cho mọi
  thao tác, self-chat bị từ chối, sender luôn từ JWT. Kiểm tra phiên trước mỗi
  delivery, mỗi typing event; phiên hết hạn/revoked/user khóa bị disconnect.
- TEXT trim, giới hạn 4000 ký tự, React render text an toàn. IMAGE dùng owned
  Cloudinary Upload, byte validation JPG/PNG/WebP, giới hạn 5MB. FK bảo vệ upload
  đang được listing/chat/avatar dùng. Rate limit gửi 30/phút, typing throttle.
- Routes `/messages`, `/messages/:id`; danh sách/avatar/tin cuối/thời gian/unread,
  panel có product/price/status, lịch sử phân trang, ảnh, typing, trạng thái kết
  nối, sending/failed/retry. Product CTA hoạt động cho SALE và FREE_EXCHANGE của
  người khác. Header có badge unread. Mở conversation cập nhật read watermark.
- Realtime invalidates TanStack Query; reconnect lấy lại dữ liệu REST. Người mua
  vẫn mua qua Cart/Checkout và nhận đồ qua ExchangeRequest.

## Address

- Province Open API **v2** sau sáp nhập 07/2025 qua Nest Locations module. Codes
  trả dạng string zero-padded (tỉnh 2, phường/xã 5 ký tự). Load tỉnh, sau đó chỉ
  load phường/xã tỉnh được chọn depth=2; không tải cây depth=3 liên tục.
- Cache administrative 24h, deduplicate request, stale cache khi provider lỗi,
  timeout 5 giây. Backend xác minh tỉnh/phường cùng nhau và lấy tên canonical.
- Theo yêu cầu mới của người dùng, **Photon/OpenStreetMap miễn phí thay Google
  Places**, không cần API key/billing. Proxy backend giới hạn VN, cache bounded,
  timeout, debounce 400ms/≥3 ký tự và keyboard selection. UUID phiên chỉ dùng
  liên kết gợi ý đã chọn, không phải Google billing session. Nhập tay/lưu/checkout
  vẫn hoạt động khi autocomplete lỗi. Attribution hiển thị ở danh sách gợi ý.
- CRUD địa chỉ đã lưu tại `/addresses`; soft delete; default bằng transaction và
  partial unique index (tối đa một live default/user). Phone Việt Nam normalized.
- Checkout chọn saved address hoặc thêm ngay, không dead-end. Order giữ snapshot
  độc lập, vẫn nguyên địa chỉ sau khi address bị sửa/xóa.
- Profile, Create/Edit Listing, Marketplace province filter dùng cùng location
  source. Public profile/listing chỉ có khu vực tỉnh/phường; không chứa saved
  address, số nhà hay phone nhận hàng. Legacy rows vẫn đọc được; không đoán ward.
- 12 listing mẫu đã được bổ sung province code từ provider v2, giữ nguyên giá,
  tồn kho và trạng thái. Filter local hiện trả 5 ACTIVE Hà Nội + 5 ACTIVE TP.HCM.
  Script development-only: `mamihub_back-end/prisma/backfill-demo-locations.mjs`.

## Authentication và Admin

- `PATCH /auth/change-password`: verify current password, hash mới, transaction
  thu hồi tất cả sessions và reset tokens; UI yêu cầu confirm rồi đăng nhập lại.
- Admin User Search theo name/email, case-insensitive, pagination PostgreSQL.
- Avatar editing dùng Cloudinary owned upload, thêm FK chống xóa ảnh đang dùng.

## Database và contract

Đã review/apply migration additive **004–007**, không reset/xóa dữ liệu mẫu:

1. Chat tables, structured address/listing fields, default backfill/partial unique
   index, chat indexes/unique constraints/FKs và RLS.
2. Owned-avatar FK.
3. Restrict deletion của upload đã gắn listing/chat (bao gồm race).
4. Public User province/ward fields, riêng với private Address.

Schema validate/generate thành công Prisma 7.10. Runtime OpenAPI được bổ sung
response schemas/auth metadata; [API contract](../../mamihub_back-end/docs/API.md)
ghi methods, DTOs, queries, responses, errors, events và provider configuration.
Frontend API modules: `chat.api.ts`, `locations.api.ts`, `addresses.api.ts`,
`auth.api.ts`, `marketplace.api.ts`, `management.api.ts`; socket service
`services/chatSocket.ts`, ChatProvider và TanStack Query giữ lifecycle/cache.

## Validation thực tế

Tất cả CLI chạy bằng Node **22.22.3**. Các command dưới được gọi trực tiếp bằng
Node executable và entrypoint tương ứng (không dùng Node 20 của hệ thống).

| Kiểm tra | Command entrypoint đã chạy | Kết quả |
| --- | --- | --- |
| Frontend lint | `node node_modules/eslint/bin/eslint.js .` | 0 errors, 0 warnings |
| Frontend typecheck | `node node_modules/typescript/bin/tsc -b` | pass |
| Frontend build | `node node_modules/vite/bin/vite.js build` (runner) | pass; warning chunk >500KB |
| Backend build/typecheck | `node node_modules/@nestjs/cli/bin/nest.js build` | pass |
| Backend lint | `node node_modules/oxlint/bin/oxlint --type-aware src/ test/` | 0 errors; 7 existing warnings |
| Backend unit | `node node_modules/vitest/vitest.mjs run` | 31/31 pass |
| Backend HTTP/database e2e | `node node_modules/vitest/vitest.mjs run --config vitest.config.e2e.ts` | 14/14 pass |
| Playwright real application journeys | `node scripts/test-api.mjs` (frontend) | 11/11 pass |
| Prisma | `node node_modules/prisma/build/index.js validate`, `generate`, `migrate deploy` | pass |

Backend tests bao gồm foreign conversation/read/send, spoofed sender, self-chat,
concurrent duplicate create, persistence/idempotency/cursor/latest/unread/read,
JWT socket denial, realtime delivery sau persist, suspended-user disconnect,
owned images/avatar, address ownership/default concurrency, change password and
session revocation. Provider unit tests bao gồm v2 mapping/code validation,
cache/stale/timeout, Photon VN filtering/session selection/cache/manual fallback.

Playwright giữ Buyer/Seller/Admin/FREE cũ, thêm hai tài khoản Chat realtime,
ảnh, failed/retry, reload persistence/read/unread và checkout address/select/default/
snapshot/delete/manual fallback. Ảnh Chat, Checkout, Discovery tại **390px** đã
được xem; không tràn ngang. CI dùng adapter admin/Photon/mail/upload xác định;
**không khẳng định CI đã gọi Google/Cloudinary thật**.

**Real provider smoke riêng** qua services thật: Province v2 trả **34 tỉnh/thành**,
Hà Nội **126 phường/xã**, canonical `01/00004` = Thành phố Hà Nội/Phường Ba Đình;
Photon trả **3 gợi ý Việt Nam** cho Nguyễn Huệ và detail có lat/lon. Google Places
không được gọi vì người dùng chọn phương án miễn phí. Backend local đã restart
và xác nhận `/locations/provinces` 200, OpenAPI có Chat và authenticated change
password. Dữ liệu mẫu/tài khoản demo được giữ.

## Remaining

- Barter sản phẩm A ↔ B chỉ được đánh giá, chưa triển khai. Đây là feature
  optional, cần model/request/state riêng; không đổi nghĩa FREE_EXCHANGE 0đ hay
  coupling Chat với exchange.
- Photon public demo có dữ liệu phụ thuộc OpenStreetMap và không cam kết uptime.
  Nếu lưu lượng tăng, cấu hình host Photon khác; manual fallback đã hoạt động.
- Chưa chạy smoke upload Cloudinary thật cho Chat; app integration dùng upload
  adapter, còn byte/size/ownership validation đã có tests.
