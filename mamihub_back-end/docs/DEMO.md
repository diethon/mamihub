# Dữ liệu kiểm thử

Bộ danh mục đẹp với 9 tin bán, 2 tin tặng và 42 ảnh sản phẩm IKEA có hướng dẫn
tại [CATALOG.md](CATALOG.md). Script cũng dọn các fixture browser/e2e còn sót,
có chế độ xem trước và sao lưu trước khi cập nhật.

Sau khi build backend, có thể chạy `node prisma/backfill-demo-locations.mjs`
để bổ sung province code hiện hành cho đúng 12 listing mẫu chưa có code. Script
chỉ chạy ở development, lấy tên/mã tỉnh từ Province Open API v2, không đoán ward,
không đổi giá/tồn kho/trạng thái và không sửa listing của người dùng thật.

Trong `.env` của backend, đặt `NODE_ENV=development`, `SEED_DEMO_DATA=true`
và `SEED_DEMO_PASSWORD` dài ít nhất 12 ký tự. Chạy `npm run prisma:seed`
bằng Node 22.22.3 trở lên. Mật khẩu chỉ lưu trong `.env` đã được gitignore.

| Email | Quyền | Kịch bản |
| --- | --- | --- |
| admin@mamihub.test | ADMIN | Duyệt 2 tin chờ duyệt, quản lý người dùng và danh mục |
| buyer@mamihub.test | USER | Mua hàng, yêu thích, nhận đồ 0đ, đăng bán |
| trang@mamihub.test | USER | Quản lý tin Hà Nội, xử lý yêu cầu nhận đồ 0đ |
| mai@mamihub.test | USER | Quản lý tin TP. HCM, xử lý yêu cầu nhận đồ 0đ |

Cả bốn tài khoản dùng mật khẩu `SEED_DEMO_PASSWORD` tại lần tạo đầu tiên và
đã xác minh email. USER luôn có thể vừa mua vừa bán.

Seed thêm 10 danh mục, 8 tin bán đang hoạt động (tồn kho 5 mỗi tin),
2 tin tặng 0đ và 2 tin chờ duyệt. Mỗi USER có một địa chỉ giả để thử checkout.
Địa chỉ và số điện thoại là dữ liệu kiểm thử; không dùng để giao hàng thực tế.

Ảnh mẫu lấy từ `/assets/images/` có sẵn trong frontend. Có thể sửa thông tin và
giữ nguyên ảnh mẫu; khi thay gallery, xóa ảnh mẫu cũ và tải ảnh mới bằng luồng
upload của ứng dụng để xác nhận quyền sở hữu.

Chạy lại seed không tạo trùng tài khoản, địa chỉ hay sản phẩm, và không đặt lại
mật khẩu, tồn kho, trạng thái duyệt hoặc thay đổi đã thực hiện trong lúc kiểm thử.
Không thay đổi tài khoản đang có nếu email/ID/quyền xung đột với bộ dữ liệu mẫu.
Không có thay đổi schema hoặc migration; seed chỉ được chạy ở development.
