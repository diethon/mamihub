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
- `VITE_API_URL`: origin API, không kèm `/api`. Production mặc định gửi `POST /api/feedback` cùng domain; máy chủ cần proxy route này tới backend. Dev mặc định `http://localhost:3000`. Gửi thất bại hiển thị lỗi và giữ nội dung để thử lại.
- `VITE_SITE_URL`: origin landing, mặc định production `https://mamihub.shop` theo domain đã xác nhận. Build tạo canonical, Open Graph, robots.txt và sitemap.xml; dev giữ noindex. Không dùng domain marketplace làm canonical landing.

Xem `.env.example`. Build từ chối URL không hợp lệ, HTTP/localhost trong production và API origin có thêm `/api`, để tránh endpoint trùng tiền tố hoặc mixed content. URL APK phải là HTTPS công khai; chưa có URL thì giữ thông báo chưa phát hành.

Các biến Vite là cấu hình công khai của frontend; không đặt khóa bí mật vào đây. Sau khi đổi cấu hình cần build lại.

## Đánh giá và hướng cải thiện đã áp dụng

Bản trước có nhiều CTA ngang nhau, điều hướng trùng nội dung, nhiều khối dài và chuyển động liên tục. Logo dọc có khoảng trống lớn nên khó đọc ở navbar. Một số số liệu và cam kết kiểm định chưa có căn cứ trong mã nguồn.

Bản mới giữ font và hình ảnh thương hiệu, tạo điểm nhấn rõ ở hero, dùng logo ngang cùng tài sản với marketplace, rút ngắn nội dung và nối CTA đến web mua bán. Danh mục lướt ngang bằng nút, bàn phím hoặc vuốt trên thiết bị cảm ứng. Hiệu ứng hero và tiêu đề danh mục hỗ trợ reduced motion. Landing không còn quảng bá trao tặng 0đ; tính năng và dữ liệu marketplace không bị thay đổi.

Ưu tiên tiếp theo khi có tài sản thật: ảnh chụp ứng dụng để thay mockup có nhãn minh họa và bản APK đã phát hành để nối nút tải.

## Mốc trước khi thiết kế lại

Commit `43b07bf` lưu landing nguyên trạng trước lần chỉnh sửa này. Không chứa các thay đổi backend đang làm riêng.

## Smooth scroll và motion

- Mốc trước nâng cấp motion: `e0e8822`. Giữ bố cục, font, palette và các luồng API/feedback/APK hiện có.
- `src/motion/MotionProvider.tsx` quản lý Lenis và thiết lập motion. Chỉ bật Lenis/parallax đầy đủ trên màn hình từ 1080px có chuột và tài nguyên thiết bị phù hợp. Touch/mobile/tablet giữ native scrolling, reveal nhẹ hơn.
- Lenis dùng `useAnimationFrame` của Motion, không tạo RAF riêng và không thêm GSAP. Anchor cùng trang giữ fragment history, đồng bộ vị trí cuộn thực và trả focus đến section; không chặn link đến web mua bán hoặc route khác.
- Modal dừng cuộn nền, giữ cuộn nội dung native. Gallery xử lý cuộn ngang native riêng và có progress từ vị trí cuộn thật.
- Reveal dùng transform/opacity; parallax, entrance, floating và hover nằm ở các lớp riêng. Chiều cao chỉ được animate khi mở/đóng FAQ để nội dung phía dưới dịch chuyển liên tục.
- Reduced motion cập nhật ngay khi đổi thiết lập hệ điều hành. Nút dừng chuyển động lưu lựa chọn cục bộ, tắt parallax/floating và trở về native scroll.

### Kiểm tra trình duyệt

Sau khi build, chạy preview trên một terminal:

```sh
npm run preview -- --host 127.0.0.1 --port 5176
```

Terminal khác:

```sh
npm run test:motion
```

Bài kiểm tra tái sử dụng Playwright từ `mamihub_front-end/node_modules`, không thêm bản Playwright thứ hai. Cần cài dependencies và Chromium của frontend trước. Có thể đổi máy chủ bằng `LANDING_TEST_URL`.

Kiểm tra cuộn chuột và cuộn nhanh, anchor/Back/focus, active nav, gallery/progress, mua/bán, FAQ, pause/re-enable, cuộn modal, lỗi feedback, APK, live reduced motion, 320–1440px và touch dọc/ngang trên mobile giả lập. Ảnh kiểm tra lưu tại `.tmp/landing-review/` ở gốc repository.

Lệnh lint tái sử dụng cấu hình và ESLint đã cài của frontend:

```sh
npm run lint
```

Chỉ số RAF in bởi bài kiểm tra là chẩn đoán Chromium headless trong môi trường chạy, không chứng minh 60 FPS trên thiết bị thực. Vẫn cần kiểm tra cảm giác trackpad, Safari và điện thoại thật trước khi đánh giá hiệu năng phát hành.

### Motion polish và video QA

Reveal đọc chính giữ nguyên opacity, kích hoạt trước viewport 160px và chỉ dịch chuyển nhẹ trong 0,45–0,6 giây. Banner APK có nền navy tĩnh; headline, CTA, phone và badge chuyển động riêng. Phone có parallax tối đa ±6px. Lenis dùng lerp 0,16 để giảm đuôi quán tính; xử lý anchor/history/keyboard giữ nguyên.

Sau khi build và mở preview ở cổng 5176:

```sh
npm run qa:motion
```

Lệnh này kiểm tra nội dung rõ ngay trước reveal, navy lúc vừa vào viewport, hover không đổi kích thước card và reduced motion. Sau đó quay wheel chậm/nhanh trên desktop và touch mobile giả lập; lấy Chrome DevTools Protocol trace, frame timing, layout shift và báo cáo JSON. Có thêm lượt đo không ghi hình để tách chi phí recording. Video, screenshot, trace và `report.json` được lưu tại `.tmp/motion-polish/` ở gốc repo, không đưa vào Git.

Frame timing của môi trường headless và recording không đại diện cho FPS trên thiết bị thật. Có thể mở các file `*-trace.json` trong Chrome DevTools Performance để xem chi tiết.

### Performance và production QA

Baseline đối chiếu: `25345e2`. Xem [báo cáo trước/sau và các mục còn lại trước deploy](reports/performance-2026-10-22.md), cùng [dữ liệu JSON](reports/performance-2026-10-22.json).

Sau khi build và chạy preview:

```sh
npm run lint
npm run test:config
npm run test:production
npm run qa:performance -- ten-luot
```

`test:production` kiểm tra 7 viewport, touch ngang/chéo/dọc, history, resize/pause cleanup, accessibility, feedback và lỗi tải dialog. `qa:performance` đo 3 lượt desktop/mobile lạnh và 3 lượt cho mỗi tình huống chuyển động; kết quả gồm FCP/LCP/CLS, long tasks/LoAF, CDP CPU metrics và raw trace. `blockingMs` là chẩn đoán long task, không phải Lighthouse TBT. Mobile là Chromium giả lập, không thay thế kiểm tra thiết bị thật.

Khi so sánh hai build, dùng cùng server local `node scripts/serve-benchmark.cjs <thu-muc-dist> <port>` và đặt `LANDING_TEST_URL` tới từng bản. Giữ dist baseline bất biến; đừng ghi đè khi build bản đang tối ưu. Server benchmark không dùng để deploy.

Production cần phục vụ `dist/`, nén tài nguyên và proxy `/api/feedback` nếu không cấu hình API origin riêng. Chưa có APK thật; TLS của `app.mamihub.shop`, proxy feedback, tương phản CTA và QA trên thiết bị thật vẫn cần xử lý/xác minh theo báo cáo trước khi phát hành.
