# Danh mục demo có gallery nhiều ảnh

Bộ dữ liệu bổ sung gồm **9 tin bán + 2 tin tặng 0đ**, dùng **42 ảnh JPEG** từ
các trang sản phẩm IKEA. Mỗi gallery có 3–5 ảnh khác nhau của đúng sản phẩm.
Ảnh được lưu tại `mevabe_front-end/public/assets/catalog/`, không hotlink.

Thông tin tiếng Việt và giá VND do dự án biên soạn cho bản demo. Giá không phải
giá niêm yết của IKEA. Mô tả ghi rõ đây là tin mẫu và ảnh tham khảo; không lấy
đánh giá, người mua, tình trạng hàng đã qua sử dụng hay giao dịch từ website nguồn.
Nguồn từng ảnh, trang sản phẩm và ngày tải nằm trong
`prisma/catalog-image-sources.json`; nội dung nằm trong `prisma/catalog-data.json`.
Ảnh vẫn thuộc chủ sở hữu nguồn; bộ dữ liệu này dành cho demo development.

## Chạy cập nhật

Trong thư mục backend, dùng Node 22.22.3+, `.env` có `NODE_ENV=development`
và database development đã chạy seed theo [DEMO.md](DEMO.md):

```sh
npm run build
node prisma/refresh-catalog.mjs
node prisma/refresh-catalog.mjs --apply
```

Lệnh đầu tiên của script chỉ xem trước. `--apply` thêm tin còn thiếu và dọn
fixture tự động trong cùng một transaction Serializable. Các tin mới là dữ liệu
demo đã duyệt, thuộc hai tài khoản seed chính xác, không phải luồng đăng tin của
người dùng. Luồng đăng tin thường vẫn cần ADMIN duyệt. Tin 0đ không cho COD và
vẫn dùng ExchangeRequest, không dùng cart/checkout.

Chạy lại không tạo trùng hoặc đặt lại tồn kho, trạng thái duyệt, giá hay nội dung
người bán đã sửa. Script không đổi 12 tin demo trước đó, tài khoản seed, mật khẩu,
schema hoặc migrations. Mỗi lần apply có bản sao lưu riêng trong thư mục ignored
`mamihub_back-end/.tmp/catalog-backups/`. Bản sao lưu có dữ liệu tài khoản test;
không commit, chia sẻ công khai hoặc đưa vào frontend.

## Dọn dữ liệu test

Chỉ nhận diện email fixture có dạng chính xác:
`browser-<UUID>-<buyer|seller|admin|outsider|register>@example.com` hoặc
`e2e-<UUID>-<buyer|seller|admin|outsider|register>@example.com`.
Không dùng điều kiện chung như tên chứa “test” để xóa tài khoản thật.

Nhóm không có liên kết ra ngoài được xóa theo quan hệ, bao gồm tin đăng, ảnh,
đơn, yêu cầu nhận đồ, chat, báo cáo, yêu thích, giỏ, upload, địa chỉ và tài khoản
fixture. Nhóm có liên kết đến tài khoản/dữ liệu khác được giữ lại: ẩn tin,
ẩn danh mục chỉ dùng cho fixture, khóa tài khoản fixture và thu hồi session.
Các liên kết/yêu thích/lịch sử của tài khoản khác được giữ nguyên.

## Tải lại ảnh

```sh
node prisma/download-catalog-images.mjs
```

Downloader lấy tối đa 5 JPEG khác nhau có đúng tên sản phẩm từ trang nguồn,
kiểm tra HTTP, Content-Type, JPEG signature và kích thước tối thiểu trước khi lưu.
Chạy lệnh này khi cần cập nhật asset, không cần chạy mỗi lần khởi động ứng dụng.
