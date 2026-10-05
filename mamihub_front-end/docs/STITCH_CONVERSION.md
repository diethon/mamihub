# Báo cáo chuyển đổi Stitch → React

> Historical conversion report. Current runtime routes and API-backed journeys are documented in [MVP_AUDIT.md](MVP_AUDIT.md). `/messages` is removed; `/explore` redirects to `/products`. Legacy mock specs are conversion references. Run `npm run test:e2e` for the active MVP.

Đã chuyển đủ 15 màn hình sang React/TypeScript, dùng Vite và Tailwind CSS 4 có sẵn. HTML và screenshot gốc trong `../stitch-export/5210084887839302255/` được giữ nguyên.

Theo lựa chọn của người dùng, frontend áp dụng Baloo Bhaijaan 2 cho các tiêu đề thương hiệu/display, Be Vietnam Pro cho UI và bảng màu trong AGENTS.md. Đây là khác biệt có chủ đích so với Literata/Plus Jakarta Sans và palette của bản Stitch. Các màn marketplace giữ bố cục source. Bốn màn tài khoản được thiết kế lại: chỉ Google và email/mật khẩu. Theo yêu cầu nâng cấp tiếp theo, đăng nhập/đăng ký dùng khung hai cột trên desktop với ảnh mẹ và bé, nội dung ngắn, trang trí hồng nhẹ và liên kết chuyển giữa hai trang; trên mobile/tablet chỉ hiện form. Thứ tự nút Google, form email và CTA chính được giữ lại. Đăng ký thêm xác nhận mật khẩu.

## Ánh xạ đầy đủ

Đường dẫn HTML dưới đây tính từ `stitch-export/5210084887839302255/`. React page nằm trong `src/pages/<tên màn>/`.

| HTML Stitch | React page | Route | Section riêng |
| --- | --- | --- | --- |
| `01-messages/index.html` | `Messages/MessagesPage.tsx` | `/messages` | Danh sách hội thoại, cuộc trò chuyện, thông tin người bán |
| `02-explore-search/index.html` | `Explore/ExplorePage.tsx` | `/products` | Sidebar bộ lọc, kết quả tìm kiếm, pagination |
| `03-home/index.html` | `Home/HomePage.tsx` | `/` | Hero, danh mục, giá tốt, sản phẩm gợi ý, bảo chứng, phản hồi |
| `04-order-success-tracking/index.html` | `OrderTracking/OrderTrackingPage.tsx` | `/orders/MB-89240185` | Xác nhận đặt hàng, người nhận, timeline kiện hàng, tóm tắt |
| `05-cart/index.html` | `Cart/CartPage.tsx` | `/cart` | Giỏ theo người bán, tóm tắt, gợi ý sản phẩm |
| `06-profile/index.html` | `Profile/ProfilePage.tsx` | `/profile` | Hồ sơ, tin đăng, tin nhắn, đánh giá |
| `07-product-detail/index.html` | `ProductDetail/ProductDetailPage.tsx` | `/products/:id` | Gallery, kiểm định, mô tả, thông số, thông tin mua, sản phẩm liên quan |
| `08-checkout/index.html` | `Checkout/CheckoutPage.tsx` | `/checkout` | Địa chỉ, các kiện hàng, thanh toán, tóm tắt |
| `09-escrow-inspection/index.html` | `Inspection/InspectionPage.tsx` | `/orders/MB-89240185/inspection` | Đồng kiểm, ảnh/video, quyết định, tóm tắt Escrow |
| `10-create-listing/index.html` | `CreateListing/CreateListingPage.tsx` | `/listings/new` | Form tin đăng, card xem trước |
| `11-login/index.html` | `Login/LoginPage.tsx` | `/login` | Ảnh + Google/email, mobile một cột |
| `12-register/index.html` | `Register/RegisterPage.tsx` | `/register` | Ảnh + Google/tên/email/mật khẩu/xác nhận mật khẩu |
| `13-otp-verification/index.html` | `OtpVerification/OtpVerificationPage.tsx` | `/verify-otp` | Xác minh email, không phải phương thức đăng nhập |
| `14-guest-explore/index.html` | `GuestExplore/GuestExplorePage.tsx` | `/explore` | Hero khách, cá nhân hóa, sản phẩm, trụ cột bảo chứng |
| `15-forgot-password/index.html` | `ForgotPassword/ForgotPasswordPage.tsx` | `/forgot-password` | Khung ảnh đồng bộ, khôi phục bằng email và lỗi inline |

`src/routes/screens.ts` giữ cùng bảng ánh xạ để kiểm tra; `AppRoutes.tsx` khai báo React Router và tải riêng bundle của từng page. Query tìm kiếm/danh mục dùng trang `/products` có sẵn. Không tạo màn admin/favorites mới khi export chưa có thiết kế riêng.

## Cấu trúc và component dùng chung

```text
src/
  components/common/   Header, Footer, AuthHeader, AuthFooter, Navbar, SearchBar,
                       CategoryCard, ReviewCard, TrustCard, InspectionCriterion,
                       Icon, HeaderIconButton, PageLoading, PageLoadBoundary
  components/ui/       Các primitive shadcn/ui, Toaster của Sonner
  components/auth/     AccountShell, AuthCard, AuthStory, GoogleButton, EmailDivider,
                       PasswordField
  components/product/  ProductCard, FlashDealCard, SearchProductCard,
                       GuestProductCard, SellerProductCard, RelatedProductCard,
                       RecommendedProductCard
  pages/               15 page, mỗi page có các section riêng khi cần
  data/                Mock data có type và ID ổn định
  routes/              AppRoutes.tsx, screens.ts
  styles/              globals.css, fonts.css
public/assets/
  images/              75 ảnh gốc được lưu cục bộ
  fonts/               Font UI/display và license; font Stitch cũ chỉ dùng đối chiếu
scripts/               Chuẩn bị bản đối chiếu độc lập từ Stitch
tests/                 Kiểm tra Playwright và helper đọc HTML gốc
```

Các biến thể card được giữ riêng khi Stitch dùng cấu trúc khác nhau. Component nhận dữ liệu qua props, không dùng iframe, HTML string renderer hoặc `dangerouslySetInnerHTML` để nhúng nguyên trang. Các dữ liệu chỉ xuất hiện một lần vẫn được giữ trực tiếp trong section để tránh abstraction dư thừa.

## Mock data

| File | Dữ liệu |
| --- | --- |
| `src/data/home.ts` | 10 danh mục, 3 flash deal, 4 sản phẩm gợi ý, 3 phản hồi |
| `src/data/explore.ts` | Đủ 6 sản phẩm tìm kiếm, gồm badge kiểm định và avatar/initials người bán |
| `src/data/cart.ts` | Các sản phẩm gợi ý trong giỏ hàng |
| `src/data/productDetail.ts` | Sản phẩm cùng người bán và xe đẩy liên quan |
| `src/data/guestExplore.ts` | 4 sản phẩm dành cho khách và 3 trụ cột bảo chứng |
| `src/data/inspection.ts` | 4 tiêu chí đồng kiểm |
| `src/data/navigation.ts` | Các liên kết navbar và danh mục |

Giá, số lượng, đơn hàng, tài khoản và các trạng thái được hiển thị theo mock/source. Chỉ có navigation và ô tìm kiếm chuyển route ở mức frontend. Các hành động mua, đăng nhập, gửi OTP, đăng bán, chat, đồng kiểm và thanh toán chưa thực hiện nghiệp vụ. Không gọi API, không thêm backend, database, authentication thật hay thư viện quản lý state.

## Kiểm tra giao diện

Playwright kiểm tra cả 15 page ở 1440px, 768px và 390px. 11 màn giữ thiết kế Stitch được render cùng HTML gốc, dùng trình biên dịch Tailwind 3 độc lập cho bản đối chiếu. Bản đối chiếu chỉ áp dụng các font/màu đã được người dùng chọn và cùng ảnh gốc được cache cục bộ. Bốn màn tài khoản được kiểm tra riêng trong `tests/auth.spec.ts`: số trường cần thiết, Google/email, tải ảnh desktop, form trong viewport đầu tiên, không tràn ngang, lỗi runtime, hiện/ẩn mật khẩu, navigation, validation đăng ký và thông báo trung thực khi API chưa được tích hợp. Xác nhận mật khẩu được kiểm tra khi thay đổi cả mật khẩu gốc lẫn ô xác nhận. Phần thông báo xác nhận giữ sẵn khoảng trống để nút submit không dịch chuyển khi validation blur hiển thị lỗi.

Các kiểm tra gồm toàn bộ nội dung text, thứ tự heading, ảnh, nút, số input, font tải xong, ảnh có thể tải, console/runtime error và tràn ngang. Glyph trang trí được loại khỏi so sánh text sau khi đổi sang SVG Lucide theo yêu cầu. Kích thước và vị trí của heading, ảnh, card và input trên desktop/tablet phải khớp trong sai số 2px. Mỗi cặp page đều xuất ảnh React và Stitch để xem lại. Có thêm bài kiểm tra navigation chính.

Nguồn khai báo avatar `w-13 h-13` ở trang đồng kiểm, nhưng CDN Tailwind 3 không định nghĩa scale 13. Bản đối chiếu bổ sung đúng giá trị được khai báo là 52px; React/Tailwind 4 hỗ trợ giá trị đó trực tiếp.

CSS giữ quy tắc spacing của Tailwind 3 bằng `stitch-space-x/y-*`, cùng các alias shadow/blur/outline của Tailwind 4, để không làm lệch bố cục nguồn. Font/màu được tập trung tại `src/styles/globals.css`; caption token 11px được nâng lên 12px theo quy tắc đọc chữ của dự án.

Trên mobile, header marketplace được sắp thành hàng logo/action, hàng search, hàng navbar trong cùng cấu trúc. Màn tài khoản dùng header logo + liên kết về trang chủ và đặt form ngay đầu nội dung.

Lần chuyển đổi ban đầu đã đạt typecheck, lint, build và 46/46 bài Playwright (45 trường hợp page/viewport và navigation). Lần cập nhật UI stack bổ sung 4 bài kiểm tra loading, giảm chuyển động, lỗi chunk/tải lại và tooltip bằng bàn phím. Xem [UI_STACK.md](UI_STACK.md) để biết thay đổi sau chuyển đổi.

## Asset đăng nhập cũ

Ảnh lifestyle trong HTML đăng nhập gốc (`11-login/index.html`) dùng URL Google không hợp lệ. Thiết kế tài khoản mới dùng ảnh cục bộ hợp lệ có sẵn từ trang khách (`4604650b11d370ba.jpg`), căn bằng object-fit và phóng trong khung để tránh hiển thị phần UI có sẵn trong bitmap. Không cần asset đăng nhập bị lỗi. HTML và ảnh gốc vẫn được giữ nguyên.

Mọi ảnh khác và font đều được lưu cục bộ; icon hiện dùng SVG Lucide được bundle cùng ứng dụng. Ứng dụng không phụ thuộc CDN Tailwind hay Google Fonts khi chạy. Các ảnh có chứa chữ/UI ngay bên trong bitmap được giữ nguyên như Stitch, không tự chỉnh sửa ảnh.
