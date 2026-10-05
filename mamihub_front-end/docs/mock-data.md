# Mock data của frontend

Frontend chạy hoàn toàn bằng fixture cục bộ. Sau bước chuẩn hóa dataset, các thao tác được nối bằng React context và localStorage; xem [thao tác mock](mock-interactions.md). Không có backend, database hoặc API thật.

```text
src/
  types/                 # Product/Listing, User, Category, CartItem, Review,
                         # Order/Shipment/Address, Message/Conversation,
                         # ProfileSummary, ListingDraft, Inspection/Courier
  data/mock/
    products.ts          # Nguồn tin đăng duy nhất
    users.ts             # Một model User; platform role USER hoặc ADMIN
    categories.ts
    cart.ts              # productId + quantity; tổng tiền là fixture hiển thị
    favorites.ts         # Danh sách productId
    reviews.ts
    addresses.ts
    orders.ts
    messages.ts          # Dữ liệu cho màn tin nhắn đã tồn tại
    profile.ts
    listingDraft.ts
    inspection.ts
    feeds.ts             # Các nhóm ID hiển thị trên từng màn
    *Views.ts            # Snapshot trình bày của các màn Stitch hiện tại
    selectors.ts         # Tra cứu đơn giản theo ID, kiểm tra thiếu tham chiếu
    index.ts
  lib/
    productViews.ts      # Chuyển Product + User thành props của từng card
    contentViews.ts      # Chuyển Category/Review thành props
  styles/
    cardAppearance.ts    # Class/style của card, tách khỏi model nghiệp vụ
    categoryAppearance.ts
  utils/                 # Format giá, số, ngày, giờ, thời lượng và điện thoại
```

Luồng dữ liệu: **types → mock → page/composition → section → component**. Component và section không import mock. Header nhận người dùng và navigation từ `ScreenLayout`. Card nhận props và giữ tham chiếu `product` đến cùng object trong `mockProducts`.

## Dataset

- 40 tin đăng: 29 card có sẵn, các món trong giỏ hàng/hồ sơ/bản nháp, và 4 món đã bán được nhắc trong đánh giá.
- 33 người dùng từ các tên người bán, người nhận, người gửi tin nhắn và tác giả đánh giá trong UI. Không tách account người mua/người bán.
- 10 danh mục, 7 đánh giá, 3 món giỏ hàng, 4 ID yêu thích.
- 1 địa chỉ nhận hàng, 1 đơn hàng với 2 kiện, 4 hội thoại với 6 tin nhắn, 1 bản nháp, 1 hồ sơ tổng hợp và 1 biên bản đồng kiểm/shipper.

Không tạo thêm hệ thống chat hay review; chỉ chuyển dữ liệu của những màn đã có. Chưa tạo fixture trao đổi 0đ vì màn hiện tại không hiển thị tin loại này. Listing type dùng `SALE` / `FREE_EXCHANGE` theo quy tắc dự án.

Giá tiền dùng số, ngày giờ dùng ISO, điện thoại dùng chuỗi chữ số, ID cố định. Mốc tham chiếu `mockReferenceTime` giúp nhãn tương đối không đổi khi reload. Dataset không dùng random ID hoặc ngày hiện tại lúc khởi chạy.

## Giữ nguyên snapshot Stitch

Các HTML gốc mô tả nhiều thời điểm/ngữ cảnh và có một số khác biệt: giá gốc xe Aprica là 4.800.000 ở chi tiết nhưng 3.800.000 ở giỏ hàng; ảnh đại diện, tên hiển thị và độ mới khác nhau giữa các màn. `*Views.ts` lưu các alias/snapshot có tên rõ ràng để bảo toàn giao diện. Các snapshot dùng chung Product/User/Review/Order khi có thể; không chứa một bộ Product độc lập cho mỗi màn.

Giỏ hàng và đơn seed thuộc Thu Hà; hồ sơ runtime hiển thị người dùng hiện tại hoặc người bán được chọn. Đây là các persona phát triển, chưa phải phiên đăng nhập thật. Số kết quả, giỏ hàng, đơn và tin đăng tính từ runtime state. Một số thống kê marketing/cộng đồng giữ snapshot thiết kế vì chưa có dữ liệu hoạt động thực tế.

Giao diện chi tiết được thiết kế và có snapshot nội dung đầy đủ cho Aprica. Tên, giá và ảnh chính lấy Product theo ID/slug URL; các phần mô tả kỹ thuật/câu chuyện của thiết kế vẫn là snapshot đã có. Khi làm interaction/API, bổ sung dữ liệu chi tiết tương ứng cho từng tin từ response backend.

Các liên kết card dùng slug của Product để mở đúng chi tiết. Nội dung kỹ thuật/câu chuyện riêng của Aprica chỉ hiển thị cho Aprica; tin khác dùng mô tả và ảnh của chính nó.

Giá, tổng tiền và trạng thái ở đây chỉ phục vụ development. Backend sau này phải xác thực quyền sở hữu, giá/stock, tính tổng tiền và chuyển trạng thái; không dùng fixture làm nguồn xác thực.

## Thay bằng API sau này

Page chịu trách nhiệm đổi nguồn lấy dữ liệu. Các hàm `toProductCard`, `toSearchProductCard`… nhận Product/User qua tham số và không import mock, nên có thể nhận dữ liệu API cùng model. Các props trình bày/appearance tiếp tục nằm ở UI; không đưa CSS vào DTO backend.

Các chữ cố định như nhãn nút, tiêu đề form, placeholder, validation, mô tả quyền lợi, bước tiến trình, thương hiệu và nội dung pháp lý vẫn ở component. Chúng là nội dung giao diện, không phải entity giả cần API trả về. Ảnh marketing/brand giữ asset hiện có.

## Kiểm tra

`tests/mock-data.spec.ts` kiểm tra ID duy nhất, quan hệ dữ liệu, giỏ hàng đúng loại tin, tổng tiền/kiện hàng, file ảnh tồn tại, component không import mock và trang chi tiết lấy Product theo URL. Các test Stitch và auth hiện có tiếp tục kiểm tra giao diện/responsive.

```powershell
npm run typecheck
npm run lint
npm run test:e2e
```
