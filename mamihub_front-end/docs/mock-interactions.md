# Thao tác mock

Frontend giữ layout, font, màu và asset hiện tại, đồng thời nối các điều khiển với React state. Không có backend, database, API, email hoặc thanh toán thật.

## Cách thử

- Phiên mặc định là Thu Hà để các màn giỏ hàng/đơn hàng có dữ liệu ngay.
- Google mở phiên Thu Hà mô phỏng. Email mẫu: `thuha.demo@gmail.com` hoặc `maianh.demo@gmail.com`. Mật khẩu chỉ cần qua validation của form, không được lưu và không được xác thực bởi server.
- Đăng ký tạo tài khoản demo riêng; giỏ hàng và yêu thích tách theo tài khoản. Có thể đăng xuất rồi đăng nhập lại bằng email đã đăng ký.
- Mã khôi phục demo: `246810`. Luồng này kiểm tra form và điều hướng; không gửi thư hay đổi mật khẩu thật.
- Voucher demo: `MAMI50`, giảm tối đa 50.000đ trên tổng hàng đã chọn.
- Thử tìm từ khóa có/không dấu, danh mục, khoảng giá, tình trạng, khu vực, giao hàng, sắp xếp và phân trang. Card mở đúng tin đăng.
- Giỏ hàng hỗ trợ chọn món, số lượng, xóa, lưu yêu thích và đặt đơn từ các món được chọn. Chỉ tin `SALE` đang `ACTIVE`, không thuộc chính mình mới mua được. Tổng tiền tính lại từ state; đơn demo không thu tiền.
- Hồ sơ hỗ trợ sửa thông tin, địa chỉ, các tab, tạo/sửa bản nháp, đăng tin chờ duyệt và đánh dấu đã bán. Tin `DRAFT`/`PENDING` không xuất hiện công khai. UI hiện tại chưa có trang admin để duyệt.
- Tin nhắn hỗ trợ chọn hội thoại, gửi nội dung, trả lời nhanh, ảnh/video, đề nghị giá, tắt thông báo và chặn trong demo. Đề nghị giá không tự đổi giá tin đăng.
- Đồng kiểm hỗ trợ checklist, xác nhận/từ chối một lần và đánh giá demo. Không giải ngân thật.
- Chia sẻ sao chép liên kết; tải biên nhận tạo tệp có nhãn demo. Nút hỗ trợ, gọi điện, thông báo và chính sách mở thông tin mô phỏng.

## Luồng dữ liệu

```text
src/types/demo.ts
  → src/data/mock/demoSeed.ts
  → src/lib/demoStorage.ts
  → src/context/DemoProvider.tsx
  → page/composition
  → component props / useDemo actions
```

Các fixture entity vẫn nằm trong `src/data/mock`; một bản state runtime dùng chung cho sản phẩm, đơn, tài khoản và hội thoại. Không tạo bản copy sản phẩm riêng cho từng màn. Các component trình bày tiếp tục nhận dữ liệu qua props; các nút tương tác dùng action từ context. Dialog dùng shadcn/ui, form dùng React Hook Form + Zod, thông báo dùng Sonner.

State có schema Zod, lưu ở khóa localStorage `mami-demo-v1`. Dữ liệu lỗi hoặc không tương thích sẽ trở về seed. Reload giữ dữ liệu trên cùng trình duyệt; không đồng bộ giữa thiết bị/tab. Không lưu mật khẩu hoặc token. Ảnh/video tải lên dùng data URL và có giới hạn dung lượng; nếu localStorage đầy/không khả dụng, thao tác chỉ giữ trong bộ nhớ phiên hiện tại.

Để khôi phục dataset ban đầu, chạy trong DevTools rồi reload:

```js
localStorage.removeItem("mami-demo-v1");
location.reload();
```

Khi có backend, thay phần lấy dữ liệu và action của context bằng API. Backend phải kiểm tra quyền, trạng thái tin, giá, tồn kho, tổng tiền và giao dịch; state mock không có giá trị xác thực.

## Kiểm tra

`tests/demo-interactions.spec.ts` kiểm tra các flow và persistence; các suite auth, mock-data, UI stack và Stitch kiểm tra validation, quan hệ fixture, loading, ảnh và responsive. Chạy `npm run typecheck`, `npm run lint`, `npm run test:e2e`.
