# Mamihub landing page

Landing page giới thiệu mua và bán lại đồ mẹ & bé, độc lập với ứng dụng marketplace.

## Chạy và build

```sh
npm ci
npm run dev
npm run build
```

`build` chạy TypeScript trước khi tạo thư mục `dist/`.

## Cấu hình khi build

- `VITE_MARKETPLACE_URL`: mặc định `https://app.mamihub.shop`. Các nút vào chợ sử dụng chung cấu hình trong `src/config.ts`.
- `VITE_APP_DOWNLOAD_URL`: đường dẫn APK thực. Khi chưa cấu hình, hộp thoại thông báo chưa phát hành, không giả lập tải xuống hay tạo mã QR giả.
- `VITE_API_URL`: địa chỉ gốc API cho form góp ý; form hiện gọi `${VITE_API_URL}/api/feedback`, mặc định gốc là `http://localhost:3000`. Gửi thất bại hiển thị lỗi và giữ nội dung để thử lại.

Các biến Vite là cấu hình công khai của frontend; không đặt khóa bí mật vào đây. Sau khi đổi cấu hình cần build lại.

## Đánh giá và hướng cải thiện đã áp dụng

Bản trước có nhiều CTA ngang nhau, điều hướng trùng nội dung, nhiều khối dài và chuyển động liên tục. Logo dọc có khoảng trống lớn nên khó đọc ở navbar. Một số số liệu và cam kết kiểm định chưa có căn cứ trong mã nguồn.

Bản mới giữ font và hình ảnh thương hiệu, tạo điểm nhấn rõ ở hero, dùng logo ngang cùng tài sản với marketplace, rút ngắn nội dung và nối CTA đến web mua bán. Danh mục lướt ngang bằng nút, bàn phím hoặc vuốt trên thiết bị cảm ứng. Hiệu ứng hero và tiêu đề danh mục hỗ trợ reduced motion. Landing không còn quảng bá trao tặng 0đ; tính năng và dữ liệu marketplace không bị thay đổi.

Ưu tiên tiếp theo khi có tài sản thật: ảnh chụp ứng dụng để thay mockup có nhãn minh họa và bản APK đã phát hành để nối nút tải.

## Mốc trước khi thiết kế lại

Commit `43b07bf` lưu landing nguyên trạng trước lần chỉnh sửa này. Không chứa các thay đổi backend đang làm riêng.
