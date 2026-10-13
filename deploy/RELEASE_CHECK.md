# Kiểm tra trước deploy — 09/10/2026

## Đã sửa

- Đồng bộ backend lockfile: `npm ci` trên Linux trước đó dừng vì thiếu peer
  TypeScript 5.9.3. Giữ TypeScript chính và các dependency theo package hiện có.
- Sửa script/Playwright và liên kết tài liệu đang trỏ nhầm `mevebe_back-end`.
- Thêm `TRUST_PROXY_HOPS`, mặc định 0; Compose đặt 1 vì chỉ một Caddy ở trước
  backend và không publish port backend. Có test IP giả mạo và IP qua proxy.
- Prisma CLI hỗ trợ `DIRECT_URL`, ứng dụng vẫn dùng `DATABASE_URL`.
- Sửa fixture E2E cũ: mô tả bắt buộc, lý do khóa tài khoản, mã lỗi chưa xác minh,
  admin routes/bảng/menu hiện tại và trạng thái SOLD. Không nới validation.
- Sửa lifecycle fixture/rate-limit trong test harness: giữ dữ liệu qua worker
  restart, cleanup cuối suite/shutdown, reset cửa sổ throttle giữa các test.
  Guard production vẫn giữ nguyên; test HTTP kiểm chứng lần login thứ 7 bị 429.
- Docker build riêng FE/BE/migration, backend chạy non-root; runtime bỏ dev và
  optional CLI dependencies. Caddy phục vụ SPA, HTTPS, `/api`, upload và pricing
  streaming; chặn Swagger/test ingress, cache asset hash và healthcheck/log rotation.

## Kết quả thực tế

| Kiểm tra | Kết quả |
| --- | --- |
| Backend Vitest với PostgreSQL tạm (unit + integration, gồm concurrency/cache) | 499 passed, không skip |
| Backend HTTP E2E với PostgreSQL tạm | 15 passed |
| Playwright release (pricing/auth/admin/orders, mock providers) | 62 passed |
| Playwright browser → NestJS → PostgreSQL | 10 passed |
| Frontend build/typecheck/lint; backend build/typecheck/lint | Qua; cảnh báo có sẵn được ghi bên dưới |
| Docker clean builds FE, BE runtime và migrate | Qua |
| Compose `config --quiet` / stack `up --wait` với env/cổng test riêng | Qua; FE/BE healthy |
| Migrate deploy trên PostgreSQL tạm, chạy lại lần 2 | 14 migrations thành công; lần 2 không có pending migration |
| Migrate diff DB sau migration → Prisma schema | Empty migration, exit 0 |
| HTTPS cục bộ qua Caddy | `/api` và SPA deep link 200; docs/test/missing asset 404 |
| Runtime dependencies ở bước Docker `npm prune --omit=dev --omit=optional` | npm audit 0 vulnerabilities; không có Prisma CLI trong runtime |
| Runtime backend | Node 22.22.3, UID 1000; không publish cổng 3000 |

Database dùng cho lượt kiểm tra này là PostgreSQL Docker riêng tại loopback
55439, không phải database Supabase hiện có. Mail/uploads/provider trả phí được
mock trong tests; không gọi OpenRouter trả phí hoặc gửi mail người dùng.
HTTPS localhost dùng chứng chỉ nội bộ, không xác nhận issuance/gia hạn chứng chỉ
công khai hoặc cấu hình DNS/domain/VPS thật.

## Còn cần kiểm chứng / giới hạn

- Chưa có tên miền, cấu hình VPS hoặc SSH; chưa deploy lên VPS thật. Cần điền env
  và kiểm tra SMTP, Google consent, Cloudinary, DNS/HTTPS thật theo README.
- Build/development/migration tooling còn advisory npm trong Prisma CLI
  (`deepmerge-ts`, `mysql2`), Nest deployment tooling và Tailwind 3 reference.
  Chúng không nằm trong backend runtime đã prune hoặc frontend Caddy static.
  Không ép downgrade Prisma 7, cài bản RC hoặc thay thế dependency tham chiếu để
  làm sạch số audit. Chạy migration với config tin cậy và theo dõi bản vá tương thích.
- Backend lint còn các warning có sẵn ở spread DTO/test sort/optional chaining;
  frontend có cảnh báo bundle trên 500 kB; pg 8 cảnh báo truy vấn song song trong
  một số test. Đây không phải lỗi build nhưng cần theo dõi khi nâng dependency.
- Healthcheck API hiện là liveness; cần giám sát DB và lỗi mail theo vận hành.
  Email đơn hàng hiện chưa có durable retry queue (xem tài liệu Mail).
- Deployment rebuild container không đảm bảo zero downtime; rollback code
  không tự rollback schema/data. Backup và kế hoạch restore là bước bắt buộc
  khi vận hành dữ liệu thật.
