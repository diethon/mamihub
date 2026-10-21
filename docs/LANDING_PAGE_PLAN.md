# Landing MamiHub — hướng mới đã cập nhật

## Yêu cầu mới thay thế phương án bên dưới

- Bổ sung hai hướng thay thế vì bản hero/collage trước còn giống trang bán hàng: **Thước phim tuổi thơ** (ảnh lớn tràn khung, kể chuyện theo ba chương, chuyển cảnh) và **Nhật ký của mẹ** (cuốn nhật ký mở, ảnh kỷ niệm, lật trang tương tác). Cả hai bỏ bố cục danh mục/lưới sản phẩm/giá khỏi landing, giữ Android và ẩn 0đ. Đây là hai phương án để lựa chọn, chưa chốt triển khai.
- Landing chỉ giới thiệu mua và bán lại đồ mẹ & bé. Ẩn toàn bộ nội dung cho tặng/0đ trong bản xem thử.
- Giữ phần Android và nút tải APK trong landing. Khi có APK thật sẽ nối link tải; hiện ghi rõ chưa phát hành. Chi tiết triển khai Capacitor sẽ bàn sau.
- Thông điệp: **Bé lớn lên. Đồ tốt viết tiếp câu chuyện.**
- Hero có ảnh nhiều lớp nổi nhẹ, nền biến hình, chi tiết xoay và thỏ phản hồi con trỏ desktop.
- Tiêu đề xuất hiện theo dòng; dải chữ chạy; section xuất hiện theo cuộn; câu dẫn tăng độ rõ; ảnh zoom nhẹ khi hover.
- Phần trải nghiệm chuyển giữa mua và bán, thay nội dung và ba bước tương ứng. Luồng bán có bước kiểm duyệt.
- Hình ảnh theo ba nhu cầu: đi chơi, quần áo, đồ dùng hằng ngày. Không bịa số liệu, đánh giá hoặc cam kết chất lượng sản phẩm.
- Kết bằng hai CTA mua/bán; trong preview, CTA chọn hành trình tương ứng. Khi tích hợp sẽ nối `/products` và `/listings/new`.
- Giữ font, màu và tài sản nhận diện hiện có. Có nút tạm dừng chuyển động, hỗ trợ reduced motion; không chặn cuộn.
- Kiểm tra 1024/768/360/320px, điều hướng, chuyển hành trình, CTA, dừng chuyển động, ảnh và lỗi JavaScript.
- Phạm vi hiện tại vẫn là bản xem thử trong chat, chưa đổi tính năng hoặc route ứng dụng. Việc ẩn 0đ toàn ứng dụng cần một thay đổi riêng có rà soát navbar, trang chủ và bộ lọc; không xóa dữ liệu/schema.
- Đề xuất triển khai thử ở `/welcome`, độc lập API catalog, sau khi chốt thiết kế.

---

## Phương án ban đầu lưu để tham khảo — chưa triển khai

Phần cho tặng trong phương án cũ dưới đây không áp dụng vào bản landing hiện tại. Android vẫn có khu giới thiệu và nút tải; chưa triển khai đóng gói ứng dụng.

## Hiện trạng đã đọc

- React 19, React Router, Vite, Tailwind 4; backend NestJS và Prisma.
- `/` là trang mua sắm: hero, danh mục, flash deals, cho tặng, sản phẩm và nội dung cộng đồng.
- Hero đã dùng thỏ `Tho.png`, thông điệp tái sử dụng đồ mẹ và bé, CTA `/products` và `/giveaway`.
- Có `/about`, `/help`, `/faq`. Chưa tìm thấy cấu hình Capacitor hay file `.apk` trong kết quả liệt kê file của repo.
- `ScreenLayout` hiện có thể chờ dữ liệu marketplace trước khi hiện Home. Landing giới thiệu nên hiển thị được dù API chưa sẵn sàng.
- Nhiều file đang có thay đổi của người dùng, gồm Header và HomeHeroSection. Bản đề xuất không sửa các file đó.

## Hướng thiết kế đề xuất

Chủ đề: **Bé lớn thật nhanh. Đồ tốt, mình trao tiếp nhé.**

Giữ Baloo Bhaijaan 2 cho tiêu đề, Be Vietnam Pro cho nội dung; nền trắng, điểm nhấn hồng theo AGENTS.md. CTA #C7446B, hover #B8325B. Dùng thỏ hiện có và ảnh sản phẩm đã có thay vì thêm một bộ nhận diện mới.

1. Header gọn: logo, Vì sao MamiHub, Cách hoạt động, Tải ứng dụng. Trên mobile ưu tiên logo và CTA.
2. Hero hai cột: thông điệp, mô tả ngắn, Khám phá trên web và tải Android; bên phải là điện thoại giới thiệu UI cùng thỏ. Nội dung trong điện thoại của bản xem thử là minh họa, khi triển khai dùng ảnh chụp UI mobile thật.
3. Dải giá trị: tin đăng được kiểm duyệt, một tài khoản mua và bán, cho tặng 0đ. Không bịa số người dùng, đánh giá hoặc chứng nhận.
4. Ba lợi ích: mua phù hợp ngân sách, bán lại đồ không dùng, cho tặng.
5. Cách hoạt động: tìm đồ → mua hoặc gửi yêu cầu xin nhận → trao tiếp khi không dùng. Phân biệt rõ yêu cầu 0đ với giỏ hàng.
6. Tải ứng dụng: nút APK, QR dẫn tới trang tải khi đã có URL thật, phiên bản/dung lượng/ngày phát hành/Android tối thiểu lấy từ bản phát hành thực tế. Có hướng dẫn cài đặt và tiếp tục dùng web.
7. FAQ và footer: web có cần cài không, cho tặng hoạt động thế nào, cách tải ứng dụng; nối tới trang hướng dẫn/chính sách thực sự tồn tại.

## Hiệu ứng cuộn

- Fade + translateY khoảng 20–24px khi section đi vào màn hình, chạy một lần, khoảng 450–650ms; các phần tử có thể lệch nhau 60–80ms.
- Khi triển khai: một cảnh điện thoại sticky ngắn trên desktop có thể đổi nội dung theo ba mốc mua/bán/cho tặng. Mobile dùng các khối xếp dọc. Bản xem thử hiện chỉ có section reveal và cuộn tới section.
- Hover CTA và ảnh chỉ chuyển động nhẹ. Không chặn cuộn hoặc ép người dùng qua từng cảnh.
- CSS + IntersectionObserver đủ cho giai đoạn đầu; chưa cần thư viện animation.
- Tôn trọng prefers-reduced-motion; nội dung vẫn hiện nếu JavaScript animation lỗi.

## Tích hợp vào ứng dụng

1. Dựng `LandingPage` và style tách riêng, thử ở `/welcome`; giữ nguyên `/`, `/products`, `/giveaway` trong giai đoạn xem trước.
2. Render landing bên ngoài cổng chờ dữ liệu của `ScreenLayout`, hoặc dùng shell nhẹ không phụ thuộc catalog. Dùng Button và icon Lucide hiện có.
3. Sau khi duyệt và kiểm tra toàn bộ link tới `/`, mới quyết định landing nằm ở `/` hay `/welcome`. Nếu dùng `/`, chuyển phần shopping home sang route khác bằng một thay đổi có kiểm tra consumer.
4. Bản Android mở trực tiếp trải nghiệm mua sắm, không bắt người đã cài app đi qua trang quảng bá tải app.
5. Nội dung marketing tĩnh để nhẹ; nếu cần sản phẩm thật, chỉ lấy listing công khai ACTIVE và có loading/error/empty riêng.

## Phát hành APK

- Chưa có file APK: hiện “Chưa phát hành”, không tạo link tải hỏng.
- Khi có signed release APK: host HTTPS tại URL phát hành ổn định hoặc URL có phiên bản; cấu hình link tải ở một chỗ.
- Đề xuất đường dẫn: `/downloads/mamihub-<version>.apk` và trang `/download`. Đây là đường dẫn dự kiến, chưa có file hay endpoint được tạo.
- Kiểm tra HTTP 200, kiểu nội dung APK, tải file thay vì SPA fallback, tên file và chữ ký; công bố đúng thông tin phiên bản. QR dẫn đến `/download` để dùng tiếp qua các phiên bản.
- Thông báo ngắn: Android có thể yêu cầu cho phép cài từ nguồn này; chỉ hướng dẫn cho đúng trình duyệt, không yêu cầu tắt bảo vệ toàn hệ thống.

## Capacitor: phù hợp cho MVP, cần một đợt tích hợp riêng

React/Vite có thể dùng lại trong Capacitor; backend NestJS vẫn chạy trên server, Android gọi REST API. Bundle `dist` trong app bằng `webDir: 'dist'`. Không dùng `server.url` làm cấu hình production theo mô hình live reload.

Các điểm đã thấy trong code cần kiểm tra:

- `src/api/client.ts` mặc định API localhost:3000; bản Android cần URL API HTTPS public, không dùng localhost của máy phát triển.
- API client dùng Bearer token, refresh token trong request body, `credentials: 'include'` và sessionStorage. Cần quyết định rõ vòng đời phiên mobile, nơi lưu refresh token phù hợp và kiểm tra CORS theo origin WebView thực tế; không tự đổi toàn bộ web sang cơ chế cookie.
- Đăng nhập Google hiện dùng luồng web (`@react-oauth/google`). Cần luồng phù hợp Android qua trình duyệt hệ thống/deep link hoặc native integration đã kiểm tra, cấu hình OAuth Android tương ứng. Không mặc định nút Google web chạy nguyên trạng trong WebView.
- Xử lý Android Back, safe area, bàn phím, chọn/tải ảnh, external links và khôi phục app sau background.
- Giỏ hàng, checkout, tồn kho và yêu cầu cho tặng vẫn do backend kiểm soát.
- Build và ký release APK bằng Android Studio/Gradle; giữ keystore ngoài repo. Thay đổi web đã bundle cần build/phát hành app mới trong quy trình MVP.

## Thứ tự thực hiện và tiêu chí xong

1. Chốt hướng nhìn qua bản xem thử trong chat; tinh chỉnh nội dung và hero.
2. Làm route landing độc lập, responsive, không phụ thuộc API, nối CTA web.
3. Tích hợp Capacitor, thử các luồng mobile, tạo APK release đã ký.
4. Host APK, nối nút tải/QR và kiểm tra trên máy Android thật.

Kiểm tra triển khai: typecheck/build/lint theo script dự án; 360px, tablet, desktop; không tràn ngang; bàn phím/focus/FAQ/anchor; reduced motion; không có số liệu giả; download trả đúng file; đăng nhập email/Google, khôi phục phiên, ảnh đăng tin, Back, mua hàng và yêu cầu 0đ trên Android.

## Tài liệu đã đối chiếu

- https://capacitorjs.com/docs
- https://capacitorjs.com/docs/config
- https://capacitorjs.com/docs/android/deploying-to-google-play
- https://developers.google.com/identity/protocols/oauth2/native-app

## Phạm vi bàn giao hiện tại

Plan và bản giao diện minh họa trong chat, có cuộn tới section, section reveal, FAQ và trạng thái nút APK. Chưa thay route ứng dụng, cài Capacitor, tạo hay phát hành APK.
