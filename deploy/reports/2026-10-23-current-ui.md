# MamiHub — đồng bộ frontend local và hiệu ứng chữ

Đã deploy release `20261022-local-ui` qua SSH `mamihub` ngày 23/10/2026.
Release được chuẩn bị trước nửa đêm nên giữ mã ngày 22.

- Landing: https://mamihub.shop.
- Marketplace: https://app.mamihub.shop.
- Dấu phiên bản: https://app.mamihub.shop/release-info.json.
- Admin góp ý: https://app.mamihub.shop/admin/feedback.

## Nguyên nhân frontend trên web bị cũ

Release trước dùng source marketplace đang chạy trên server và chỉ backport
branding/module góp ý. Nó không chứa toàn bộ source local mới. Đối chiếu tìm thấy
51 file frontend khác và 3 file mới; server thiếu `src/lib/features.ts`, trong khi
local đã có `FREE_EXCHANGE_ENABLED = false`. Vì vậy lỗi này không phải do cache.

Lần này build từ toàn bộ source frontend local và backend hiện tại tương thích.
784 file trong gói nguồn đã khớp SHA256 trên server. Các API mới mà UI đang dùng,
như hủy nhóm hàng của admin và yêu cầu làm mới tham khảo giá, được phát hành cùng
backend tương ứng. Schema Prisma bằng bản đã chạy; không chạy migration, không
đổi biến môi trường nghiệp vụ và không xóa dữ liệu chợ 0đ.

Chợ 0đ bị ẩn tại navigation/home/bộ lọc/hướng dẫn; `/giveaway` chuyển về
`/products`. Bản public báo `freeExchangeUI: false`. HTML và các asset khởi tạo
đang phục vụ khớp bản build trong image, với HTML `no-cache`, asset có hash
`immutable`. Source frontend không bị thay bằng source server cũ khi deploy nữa.

## Hiệu ứng landing

- `src/motion/Reveal.tsx`: tiêu đề xuất hiện theo từng từ tiếng Việt, lần lượt,
  có translateY/rotate/scale và spring rõ hơn; giữ nguyên chữ, khoảng trắng,
  emphasis, line break và không giảm opacity của nội dung đọc.
- `src/motion/motion.css`: transform origin và kế thừa màu cho từng từ.
- `AppDownloadSection.tsx`: dùng cùng chuyển động chữ cho ba dòng tiêu đề;
  nền navy vẫn hiện nguyên màu ngay lập tức.
- Reduced motion và nút pause đưa chữ về vị trí đọc, không để chữ ẩn hoặc lệch.
  Mobile giữ native scroll và khoảng chuyển động ngắn hơn.

So sánh trực tiếp với landing trước deploy tại 390/1440px: toàn bộ H1/H2 giữ
nguyên text, chiều rộng và chiều cao (delta 0px). Không thêm dependency.
JS chính của landing tăng khoảng 0,48 KB chưa nén. Không tuyên bố 60 FPS;
trace/video headless là chẩn đoán, không phải phép đo trên điện thoại thật.

## Kiểm tra thực tế

| Nhóm | Kết quả |
| --- | --- |
| Backend unit/HTTP | 797 pass; 244 test DB/archived không thuộc lượt unit được skip. |
| PostgreSQL MVP | 87 pass, 5 archived skip; gồm tồn kho/listing, đơn hàng/hủy nhóm/audit, exchange và pricing/cache. Chạy trên DB sandbox riêng, 1 worker. |
| Frontend release | Lượt cuối 79 pass, 5 archived skip; admin/auth/order/pricing/information/privacy. Dùng build sandbox với fixture công khai và thư mục artifact riêng. |
| UI cập nhật và góp ý | 6 pass local và 6 pass trên frontend HTTPS đã deploy, dùng API/session mock. Xác nhận ẩn 0đ ở mobile/desktop và bảo vệ route admin. |
| Landing | Build, lint, test:motion, test:config, test:production và qa:motion đạt; test:production cũng đạt trên domain thật. Các viewport 320/375/390/430/768/1024/1440px. |
| Chuyển động chữ | Text/layout không đổi tại 390/1440px; chữ opaque, pause/reduced motion đạt. Có video slow/fast desktop và touch mobile. Không ghi nhận nội dung bị giữ mờ hoặc nền navy đổi màu. |
| Public marketplace | 4 route × 390/1440px trên production: không JS error, không tràn ngang, không lỗi HTTP nội bộ/bên ngoài, không hiển thị chợ 0đ. |
| Google | Iframe nút Google trả HTTP 200 tại 390/1440px, không lỗi origin; client ID frontend khớp backend. Chưa thử đăng nhập tài khoản thật. |
| HTTP/TLS | 13 case đạt, không bypass chứng chỉ; redirects giữ query, API admin 401 và public feedback list/docs 404, feedback invalid 400. API hủy nhóm mới yêu cầu xác thực; Model B không có route công khai. |
| Asset | 7 asset landing quan trọng khớp checksum; HTML/JS/CSS marketplace khởi tạo khớp image. Không có URL API localhost trong production; React Router vẫn có 2 dummy origin nội bộ, không phát sinh request tới localhost. |
| Build/config | Build frontend/backend Docker và build frontend/landing local đạt; lint frontend/landing đạt. Schema và các biến cấu hình backend hiệu lực giữ nguyên; Caddy validate đạt, hai container healthy. |

Lượt frontend ban đầu phát hiện hai kiểm thử cũ: fixture mailbox chưa được cấu
hình trong build test và test còn yêu cầu phần hướng dẫn free exchange đã tắt.
Dùng build sandbox đúng fixture, cập nhật assertion theo feature flag và kiểm
tra thêm sự vắng mặt của section free. Một lượt ghi trace bị xung đột thư mục
artifact khi chạy hai Playwright config đồng thời; lượt cuối dùng thư mục riêng.

**Giới hạn test ngoài MVP:** full integration đầu có 3 timeout ở cấu hình 5s;
lượt kế bị nhiều timeout khi máy chạy nhiều job. Chạy tuần tự với ngưỡng 15s có
237 pass, 5 skip nhưng còn 2 timeout trong race test `SELLER_WITHDRAW`/`CANCEL`
của `purchase-acceptance-postgres.integration.spec.ts`. Không sửa logic hoặc
assertion của chúng để cho qua. Các source Model B này không thay đổi so với
release trước, không được đăng ký trong AppModule; `/api/purchase-requests`
vẫn trả 404. Cần điều tra riêng trước khi kích hoạt module đó. Không gọi lượt
full integration này là pass. Bộ integration MVP riêng chạy lại đạt 87/87.

## Google OAuth và phần chưa xác minh

Lỗi Google 403 từng quan sát ở release trước không còn tái hiện: hai context mới
đều nhận 200 từ nút Google và không có `origin is not allowed`. Không thay đổi
Google OAuth Console qua VPS và không thử tài khoản thật. Cấu hình đúng cho
OAuth client Web đang dùng:

| Mục trong Google Auth Platform | Giá trị |
| --- | --- |
| Branding → Authorized domains | `mamihub.shop` |
| Clients → Web client → Authorized JavaScript origins | `https://app.mamihub.shop` |

Tài liệu: [setup Google Identity](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid),
[top private domain](https://developers.google.com/identity/verification/authentication-verification).

Chưa kiểm tra trên điện thoại thật/iOS Safari, đăng nhập tài khoản admin/Google
thật hoặc đường tải APK đã phát hành. APK chưa có URL thì giữ trạng thái chưa
phát hành. Không gửi mail, tạo order hay góp ý QA tồn tại trong database production.

## Backup và rollback

- Release: `/home/mamihubadmin/mamihub-releases/20261022-local-ui`.
- Backup: `/home/mamihubadmin/mamihub-backups/20261022-local-ui`.
- DB dump riêng tư: 425243 byte; SHA256
  `f5386ffa4a6b566e0286771d9eda0b5c91ddbe66b58db07f9e32b1c4855737dd`;
  kiểm tra archive listing thành công. Không tải dump hoặc `.env` vào artifact.

```sh
ssh mamihub /home/mamihubadmin/mamihub-backups/20261022-local-ui/rollback.sh
```

Rollback phục hồi release domain ngay trước đó, không drop/restore database.
Ảnh, video, JSON và bằng chứng build ở `.tmp/current-ui-qa/`; archive chia sẻ
`.tmp/current-ui-qa-artifacts.zip`. Xem [workflow](../CURRENT_RELEASE.md).
