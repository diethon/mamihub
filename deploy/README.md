# Triển khai Mamihub lên VPS

Stack: frontend build Vite phục vụ bằng Caddy HTTPS; backend NestJS chạy Node 22;
PostgreSQL/Supabase và Cloudinary giữ nguyên. File chính: `compose.production.yml`
ở gốc repository. Không dùng Vite dev server trên VPS, không mở cổng backend
3000 ra Internet, không tự chạy seed hoặc xóa database.

## Chuẩn bị

- VPS Linux với Docker Engine + Docker Compose v2 trở lên; nên có ít nhất 2 GB
  RAM, 2 CPU và đủ dung lượng cho build/cache. Nếu RAM thấp, build image ở máy
  khác hoặc CI rồi đưa image lên VPS.
- Domain trỏ A về IPv4 VPS; chỉ tạo AAAA nếu VPS có IPv6 hoạt động. Cổng 80/tcp,
  443/tcp và tùy chọn 443/udp phải trống và được firewall cho phép. SSH giữ theo
  cấu hình của bạn. Nếu đã có Nginx/Caddy ở các cổng này, cần tích hợp proxy cũ
  trước khi chạy stack này; không tắt dịch vụ cũ tùy tiện.
- Google OAuth: thêm `https://TEN_MIEN` vào Authorized JavaScript origins của
  Web client. Dùng cùng một `GOOGLE_CLIENT_ID` cho frontend và backend.
- SMTP, Cloudinary và database có cấu hình thật. Không đưa các key này vào
  `VITE_*`: biến Vite được công khai trong JavaScript gửi cho trình duyệt.
- Đưa toàn bộ source cần deploy lên VPS, gồm lockfiles và tất cả migrations.
  Các thay đổi chưa commit/push sẽ không xuất hiện khi chỉ clone repository.

Chạy tại gốc repository trên VPS:

```sh
cp deploy/.env.example .env.production
chmod 600 .env.production
# Điền APP_DOMAIN và thay mọi replace/REPLACE trong .env.production.
# Sinh hai JWT secret khác nhau; chạy lệnh hai lần:
openssl rand -hex 32
```

`APP_DOMAIN` chỉ là tên miền, không có `https://` hoặc đường dẫn.
Compose tự đặt `FRONTEND_URL=https://APP_DOMAIN` và build frontend gọi `/api`
cùng origin; không để frontend production gọi localhost.

`DATABASE_URL` dùng cho ứng dụng. `DIRECT_URL` dùng cho Prisma CLI, nên là
direct connection hoặc session pooler Supabase, không phải transaction pooler.
VPS IPv4 có thể cần session pooler thay cho direct host chỉ hỗ trợ IPv6.
URL-encode ký tự đặc biệt trong mật khẩu; dùng TLS theo cấu hình nhà cung cấp.
Giữ `.env.production` ngoài Git và không đăng kết quả `docker compose config`
đầy đủ vì nó chứa secret. `config --quiet` chỉ kiểm tra cấu hình.

## Deploy lần đầu

Backup database hiện có trước migration. Các lệnh dưới đây chỉ chạy trên VPS
do bạn quản lý; kiểm tra URL database đúng môi trường trước khi thực hiện.

```sh
docker compose --env-file .env.production -f compose.production.yml config --quiet
docker compose --env-file .env.production -f compose.production.yml build --pull backend frontend migrate
docker compose --env-file .env.production -f compose.production.yml run --rm migrate
# Chỉ chạy lệnh up nếu migration thành công (exit code 0).
docker compose --env-file .env.production -f compose.production.yml up -d --wait backend frontend
docker compose --env-file .env.production -f compose.production.yml ps
curl --fail https://TEN_MIEN/api
```

Migrate là bước riêng có profile `tools`; `compose up` không âm thầm sửa schema.
Nếu database đã có tables nhưng chưa có lịch sử Prisma, cần baseline theo
trạng thái thực tế. Không dùng `migrate reset`, `db push --force-reset` hoặc
đánh dấu toàn bộ migrations applied để vượt qua lỗi.

Caddy tự cấp/gia hạn chứng chỉ khi domain/DNS và cổng 80/443 hoạt động. Volume
`caddy_data` giữ chứng chỉ qua lần restart. Frontend đợi healthcheck backend;
backend chỉ healthy sau khi khởi động và kết nối database thành công. Endpoint
`/api` là liveness, không thay thế giám sát database trong quá trình vận hành.
Swagger và `__test__` bị chặn tại ingress production. Progress AI pricing được
proxy trực tiếp, không buffer. Ảnh tối đa 8 × 5 MB được phép qua ingress.

Nếu database mới chưa có admin: đăng ký tài khoản quản trị dự định dùng, xác
minh email, rồi dùng SQL editor của database để cấp role cho đúng email:

```sql
UPDATE "User" SET "role" = 'ADMIN'
WHERE "email" = 'EMAIL_QUAN_TRI_DA_XAC_MINH'
  AND "emailVerifiedAt" IS NOT NULL AND "suspendedAt" IS NULL;
```

Kiểm tra đúng một tài khoản được cập nhật, đăng nhập lại, rồi tạo danh mục qua
trang admin. Không chạy development seed để khởi tạo production.

Kiểm tra đăng ký/OTP, Google, đăng nhập mật khẩu, upload ảnh, đăng tin, admin
duyệt tin, giỏ hàng/COD, email người mua/người bán và trao tặng trên domain thật.
OpenRouter thiếu key hoặc lỗi vẫn dùng fallback; không chặn đăng tin. Nếu bật
web search với key thật, thao tác phân tích giá có thể phát sinh phí.

## Cập nhật và rollback

1. Backup DB và ghi lại commit/tag image đang chạy. Với dữ liệu quan trọng,
   kiểm tra restore backup ở môi trường riêng trước khi dựa vào backup đó.
2. Lấy source mới, build như trên, chạy migration và chỉ tiếp tục khi thành công.
3. Chạy `up -d --wait backend frontend`; kiểm tra API và các luồng chính.
4. Nếu chỉ lỗi code và schema còn tương thích, checkout phiên bản trước, rebuild
   và `up` lại. Nếu migration thay đổi dữ liệu/schema không tương thích, cần
   migration sửa hoặc quy trình restore; rollback image không rollback database.

```sh
docker compose --env-file .env.production -f compose.production.yml logs --tail=100 backend frontend
docker compose --env-file .env.production -f compose.production.yml restart backend
```

Không dùng `down -v` khi cập nhật vì sẽ xóa volume chứng chỉ. Log Docker được
xoay vòng (3 × 10 MB/service). Secrets chỉ vào backend/migration, không vào
image frontend. Thay đổi Google client/public footer URL cần rebuild frontend.

Tham khảo: [Docker startup/healthcheck](https://docs.docker.com/compose/how-tos/startup-order/),
[Caddy reverse proxy/streaming](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy),
[Prisma Docker](https://docs.prisma.io/docs/guides/deployment/docker).
