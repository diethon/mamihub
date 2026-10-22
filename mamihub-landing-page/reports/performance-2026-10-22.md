# Mamihub — Performance & Production QA, 22/10/2026

Baseline giữ nguyên: `25345e2`. Chỉ thay đổi landing; không sửa backend, nghiệp vụ, bố cục, palette hoặc typography.

## Nguyên nhân Hero hiện chậm

Stylesheet Google Fonts là tài nguyên render-blocking; lượt desktop lạnh đầu baseline mất 3.00 s cho stylesheet này. Trang dùng React createRoot, không có SSR/hydration. Sau commit DOM, headline còn bắt đầu từ opacity 0 và mascot chờ entrance 1,1 s + delay 0,18 s. Cả tải CSS ngoài và animation đều góp phần vào khoảng trống đầu.

Có tải/parse JavaScript trước khi React xuất hiện. Bundle ban đầu còn chứa tính năng drag/layout của Motion không sử dụng và mã Radix/dialog chưa mở. Đây là các phần đã giảm. Chưa xác định Lenis hay decoder ảnh là nguyên nhân gây trắng; không sửa chúng theo suy đoán. Video recording có thêm chi phí, không được dùng làm thời gian render/FPS của website.

## Những thay đổi đã thực hiện

- Dùng font WOFF2 có license sẵn trong repository; giữ đúng Baloo Bhaijaan 2 / Be Vietnam Pro. Chỉ preload hai subset Latin/Vietnamese của heading và một ảnh mascot. Không còn request Google Fonts trong bản mới.
- Headline/copy Hero bắt đầu ở opacity 0,85, entrance 0,5 s; giảm delay CTA/copy. Mascot vẫn scale/fade, còn 0,65 s + delay 0,04 s. Không đổi layout hoặc thêm hiệu ứng.
- Dùng LazyMotion + m với domAnimation, loại phần drag/layout không sử dụng. Dialog tải sau thao tác mở; có trạng thái chờ, Escape/Đóng, focus restoration và lỗi mạng có nút tải lại trang rõ ràng. Không tự reload.
- Feedback production dùng same-origin POST /api/feedback, hoặc API origin cấu hình. Giữ payload/endpoint; từ chối HTML 200 của SPA khi thiếu proxy để tránh báo gửi thành công giả. Giữ nội dung khi lỗi. Nối label cho các trường còn thiếu.
- Cấu hình HTTPS/origin được kiểm tra khi build. Canonical, OG, robots và sitemap dùng https://mamihub.shop; marketplace vẫn https://app.mamihub.shop. APK chưa có URL thì giữ thông báo chưa phát hành.
- Không thêm dependency. Lenis, native touch, parallax, gallery, navy APK và motion pause/reduced motion giữ nguyên. Asset 3D đã là WebP, ảnh ngoài Hero đã lazy-load và có kích thước; giữ chất lượng ảnh hiện có. Thời gian đợi img.decode() trong JSON bao gồm cả chờ main thread, không coi đó là chi phí decoder thuần.

## Đo trước/sau

Chromium 153.0.8010.12, 3 lần mỗi viewport cho mỗi bản, context mới/cache tắt; cùng static HTTP server no-store, không nén, latency 40 ms, download 1 MiB/s, upload 512 KiB/s. Desktop 1440×900 CPU 1×; mobile 390×844 touch giả lập CPU 4×. DNS/Google bên ngoài có biến thiên; JSON lưu cả từng lượt và min/max. Đây là số đo lab, chưa phải production RUM hay Lighthouse.

Các giá trị dưới đây là trung vị ba lượt. blockingMs là tổng phần vượt 50 ms của long task đến load + 3 s; không phải Lighthouse TBT.

| Chỉ số | Baseline | Sau tối ưu |
| --- | ---: | ---: |
| Desktop — fcp | 1.02 s | 0.97 s |
| Desktop — lcp | 1.76 s | 1.16 s |
| Desktop — cls | 0.00261 | 0.00035 |
| Desktop — blockingMs | 282 ms | 108 ms |
| Mobile giả lập, CPU 4× — fcp | 3.43 s | 2.44 s |
| Mobile giả lập, CPU 4× — lcp | 4.34 s | 2.44 s |
| Mobile giả lập, CPU 4× — cls | 0.00000 | 0.00006 |
| Mobile giả lập, CPU 4× — blockingMs | 3484 ms | 2563 ms |

JS tải ban đầu: 478.56 → 383.33 KB; gzip 150.97 → 121.51 KB. Dialog là chunk tải khi mở. JSON ghi hash bundle, LCP element, thời điểm response ảnh Hero, marks React/opacity, resource timing, long tasks và Long Animation Frames. CLS còn rất nhỏ do tải font, không tuyên bố bằng 0 tuyệt đối.

Đo chuyển động riêng không quay video, không throttle, ba lượt mỗi tình huống. Bảng là trung vị của median/p95 từng lượt, đơn vị ms. Tính lại từ toàn bộ khoảng DrawFrame dương của trace, không bỏ khoảng dài. Đây là cadence của Chromium headless, không phải chứng nhận 60 FPS hay FPS màn hình điện thoại.

| Tình huống | Baseline median / p95 | Sau median / p95 |
| --- | ---: | ---: |
| idle | 16.74 / 17.85 | 16.7 / 17.81 |
| hero | 16.64 / 17.57 | 16.71 / 18.24 |
| normal-scroll | 18.89 / 26.22 | 17.68 / 23.07 |
| fast-scroll | 18.74 / 24.61 | 18.72 / 25.09 |
| gallery | 16.67 / 18.76 | 16.75 / 18.53 |
| download | 17.14 / 21.6 | 16.72 / 19.21 |

Chi phí script/task/layout/recalc style từ CDP, Paint từ trace, long tasks/LoAF và layout shifts từng tình huống nằm trong JSON. Không thay đổi hệ thống scroll khi stress test không tái hiện lỗi. Số listener window/document sau bốn vòng resize + pause/resume bằng trước; không phát hiện vòng lặp hoặc listener tăng dần.

## QA và bằng chứng

- Đã chạy build (tsc -b + Vite), lint không warning, test:config, test:motion, qa:motion, test:production và qa:performance. test:config chủ động từ chối 5 cấu hình sai; dòng “failed to load config” trong các ca đó là kết quả mong đợi.
- 320/375/390/430/768/1024/1440 px: không tràn ngang, vật trang trí không che copy Hero, mascot nằm trong chiều ngang viewport, phone không che CTA. Native touch ngang/chéo và dọc của gallery đều qua.
- Anchor, Back/Forward, menu/Escape, keyboard/focus-visible, carousel/progress, FAQ aria-expanded, feedback 201/503/HTML 200, APK chưa phát hành, reduced motion, pause/resume, resize khi cuộn và lỗi chunk/tải lại trang đều có kiểm tra. Không có console/page error hoặc request thất bại trong luồng bình thường; lỗi chunk là fault injection có chủ đích.
- Tab bringToFront được thực hiện nhưng visibilityState vẫn visible trong headless. Probe CDP freeze/resume 300 ms vẫn cuộn được +700 px; không thay thế kiểm tra tab nền thật.
- Đã xem screenshot desktop/mobile và các frame trích từ video slow/fast/mobile, gồm banner navy lúc vào viewport. Video sampling không phát hiện reading fade hoặc navy sai màu; layout shift khi cuộn trong lượt quay được lưu ở báo cáo video.

[JSON tổng hợp](performance-2026-10-22.json) · [Raw baseline](../../.tmp/production-performance/baseline-final.json) · [Raw sau tối ưu](../../.tmp/production-performance/production.json)

[Desktop screenshot đầy đủ](../../.tmp/landing-review/premium-desktop.png) · [Mobile đầy đủ](../../.tmp/landing-review/premium-mobile.png) · [Hero 320 px](../../.tmp/production-qa/hero-320.png) · [QA 7 viewport](../../.tmp/production-qa/report.json)

[Video desktop chậm](../../.tmp/motion-polish/desktop-slow.webm) · [Desktop nhanh](../../.tmp/motion-polish/desktop-fast.webm) · [Mobile touch](../../.tmp/motion-polish/mobile-touch.webm) · [Báo cáo video](../../.tmp/motion-polish/report.json)

Raw trace, ảnh và video ở .tmp không đưa vào Git; các script trong scripts/ tạo lại chúng. Có thể mở *-trace.json trong Chrome DevTools Performance.

## Những mục còn lại trước phát hành

- Cung cấp URL APK thật rồi kiểm tra tải/cài trên Android; hiện chỉ xác minh trạng thái chưa phát hành và validation cấu hình.
- mamihub.shop trả HTTP 200 với TLS hợp lệ trong kiểm tra Node/curl. app.mamihub.shop lỗi TLS EPROTO / TLS alert internal error từ môi trường này. Chưa xác định nguyên nhân phía domain/server; cần xác minh TLS/vhost/DNS trước khi CTA vào app được xem là hoạt động production.
- Cấu hình reverse proxy /api/feedback hoặc VITE_API_URL và xác minh backend đã phát hành. Không gửi feedback thật lên production; chỉ mock API trong kiểm thử.
- Chữ trắng CTA trên #df4778, 13px/600 đạt 3,95:1, dưới 4,5:1 cho chữ nhỏ. Giữ palette theo phạm vi yêu cầu, chưa thể tuyên bố đạt WCAG AA toàn trang.
- Chưa kiểm tra thiết bị Android/iPhone thật, Safari, trackpad vật lý hoặc throttling tab nền thật. Chưa deploy bundle này.

## Chạy lại

Chạy preview ở cổng 5176 để dùng các regression script mặc định. npm run qa:performance -- ten-luot lưu JSON và trace trong .tmp/production-performance. Có thể đổi LANDING_TEST_URL.

Để so sánh công bằng, build 25345e2 trong checkout riêng, giữ dist baseline bất biến; chạy cả hai dist bằng cùng scripts/serve-benchmark.cjs <thu-muc-dist> <port>, rồi trỏ cùng harness vào từng URL. Server benchmark chỉ dành cho đo local. Build production vẫn dùng Vite và cấu hình máy chủ deploy thực.
