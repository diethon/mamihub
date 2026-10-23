# Mamihub — audit và hoàn thiện MVP

Ngày đối chiếu: 03/10/2026. Phạm vi: yêu cầu 1–64 trong brief audit; giữ bố cục Stitch, typography và palette hiện tại.

## Kết quả và nguồn đối chiếu

Ứng dụng chạy qua `App.tsx → MarketplaceProvider → NestJS REST → Prisma 7 → PostgreSQL`. `DemoProvider` không được gắn vào ứng dụng. Chỉ có role `USER` và `ADMIN`; mua/bán là khả năng của cùng một USER.

Nguồn hiện tại: `src/routes/AppRoutes.tsx`, các page/section đang được route sử dụng, `src/components/common`, các product card, `src/api`, `src/types`, `src/context/MarketplaceProvider.tsx`; phía backend là `prisma/schema.prisma`, controller/DTO/service trong `src/modules`, `common/auth.ts`, serializer và `docs/API.md`. Mock data được đối chiếu để phân biệt nội dung trình bày với dữ liệu nghiệp vụ. Test journey nằm trong `tests/api-integration.spec.ts` và `mamihub_back-end/test/app.e2e-spec.ts`.

Contract thật có `SALE` và `FREE_EXCHANGE`. `FREE_EXCHANGE` là yêu cầu nhận đồ 0đ; không có contract đổi sản phẩm lấy sản phẩm. Không dựng thêm barter, payment gateway, chat, notification hay review.

## Feature matrix

“Thiếu” ghi nhận gap lúc audit; trạng thái và hành động mô tả kết quả hiện tại. API dưới đây bỏ tiền tố `/api`.

| Feature / screen | Route hiện tại | Trạng thái | Thiếu lúc audit? | Trùng? | API hiện có | Ưu tiên | Hành động |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Home / HomePage | `/` | Hoạt động | Nội dung mock gây hiểu nhầm | Không | GET products/categories | MUST HAVE | Giữ discovery; ẩn testimonial rỗng và claim không có dữ liệu |
| Discovery / ExplorePage | `/products` | Hoạt động | Filter API/mobile chưa nhất quán | Intro `/explore` | GET products | MUST HAVE | Chung query state search/category/type/condition/price/location/sort/page |
| Search results | `/products?q=…` | Hoạt động | Clear/error/mobile | Chung discovery | GET products?search=… | MUST HAVE | Loading, empty, clear, retry; không tạo search page thứ hai |
| Mobile filters | `/products` dialog | Hoạt động | Có | Không | Cùng query listing | MUST HAVE | Dialog shadcn, cùng bộ lọc desktop; giá chỉ áp dụng sau validation |
| Product detail/gallery | `/products/:id` | Hoạt động | CTA và metadata mock | Không | GET products/:id | MUST HAVE | Gallery, ảnh fallback, loại tin, trạng thái và stock thật |
| Seller profile | `/profile?seller=:id` | Hoạt động | Claim rating/bio giả | Chung ProfilePage | GET users/:id + products?seller=… | MUST HAVE | Public projection; liên kết luôn dùng sellerId của tin |
| Login/Register/Google | `/login`, `/register` | Đã tích hợp | Return path/error | Không | POST auth/login/register/google | MUST HAVE | Giữ returnTo qua đăng ký/xác minh; lỗi inline; không thêm role seller |
| Verify/resend email | `/verify-otp` | Đã tích hợp | Error feedback | Không | POST auth/verify-email/resend-verification | MUST HAVE | Mã 6 số, resend, pending/error/success |
| Forgot/reset password | `/forgot-password`, `/reset-password` | Đã tích hợp | URL reset rõ ràng | Giữ URL OTP recovery cũ tương thích | POST auth/forgot-password/reset-password | MUST HAVE | Link reset riêng, thiếu/hết hạn token có cách yêu cầu lại |
| Logout/session | Header | Hoạt động | Mobile chưa rõ | Không | POST auth/logout/refresh | MUST HAVE | Logout mobile; session refresh/revoke do backend kiểm soát |
| Favorites | `/favorites` → `/profile?tab=wishlist` | Hoạt động | Navigation | Alias, không page trùng | GET/PUT/DELETE favorites | MUST HAVE | Unique favorite, danh sách/empty/remove dùng cùng listing |
| Cart | `/cart` | Hoạt động | Stock/pending/save-later | Không | GET/PUT/DELETE cart + POST quote | MUST HAVE | Nhóm seller; stock-aware quantity; lưu yêu thích thành công rồi mới xóa |
| Checkout COD | `/checkout` | Hoạt động | Address error/dead options | Không | addresses + cart/quote + POST orders | MUST HAVE | Backend tính giá, shipping, transaction tồn kho; thiếu địa chỉ không submit |
| Order confirmation/detail | `/orders/:id` | Hoạt động | Claim escrow mock | Cùng screen | GET orders/:id | MUST HAVE | Feedback COD, snapshot items/address/totals, trạng thái thật |
| Buyer history | `/orders` → `/profile?tab=bought` | Hoạt động | Entry navigation | Chung profile | GET orders | MUST HAVE | Danh sách/empty/detail; cancelled đúng nhãn |
| Seller orders | `/profile?tab=orders` | Hoạt động | Entry navigation | Không | GET seller/orders | MUST HAVE | Chỉ seller xem items của mình; không giả lập shipment |
| Create listing/upload | `/listings/new` | Hoạt động | FREE price/gallery preview | Không | POST uploads/images/products | MUST HAVE | Category DB, owned uploads, tối đa 8 ảnh/5MB; FREE giá 0, không COD |
| Edit/manage own listing | `/listings`, `/listings/new?edit=:id` | Hoạt động | Giữ ảnh/rejection/hide/delete | Chung create/profile | GET users/me/products; PATCH/DELETE products | MUST HAVE | PATCH giữ gallery khi không đổi; sửa gửi lại PENDING; delete có xác nhận |
| Moderation state | `/profile?tab=selling` | Hoạt động | Rejection reason | Không | Product.status/rejectionReason | MUST HAVE | DRAFT/PENDING/ACTIVE/REJECTED/SOLD/HIDDEN; SOLD không edit |
| Give/request free item | `/products/:id` → `/exchanges` | Hoạt động | Quản lý/phan trang | Không | POST/GET/PATCH exchanges | MUST HAVE | Gửi/nhận, accept/reject/cancel/complete; không cart/checkout |
| Item-for-item exchange | Không | Chưa có contract | Backend/API thiếu | Không | Không | OPTIONAL | Ghi nhận future; không đưa UI chọn sản phẩm đổi giả vào MVP |
| Own profile/edit | `/profile` | Hoạt động | Fields và claims sai model | Chung public profile | GET/PATCH users/me | MUST HAVE | Name/location editable; email chỉ own; avatar fallback; save lỗi giữ form |
| Separate settings | Không | Không cần page riêng | Không | Trùng profile/recovery/logout | Không có settings API riêng | REDUNDANT | Giữ profile + recovery + logout hiện tại |
| Authenticated change-password | Không | Chưa có endpoint | Backend/API thiếu | Không | Chỉ recovery/reset | SHOULD HAVE | Ghi nhận gap; reset hiện có vẫn dùng được |
| Admin dashboard | `/admin` | Hoạt động | Statistics error | Chung admin screen | GET admin/stats | MUST HAVE | Counts thật, retry khi lỗi; không thêm biểu đồ fake |
| Admin review/listings | `/admin` | Hoạt động | Thiếu preview đầy đủ | Không | GET/PATCH admin/products | MUST HAVE | Xem gallery/mô tả trước duyệt; reject có reason; hide thay hard-delete |
| Admin users | `/admin` | Hoạt động | Empty state | Không | GET/PATCH admin/users | MUST HAVE | List/email/role/status/lock/unlock; không delete; server không hỗ trợ search/detail riêng |
| Admin categories | `/admin` | Hoạt động | Empty state | Không | GET/POST/PATCH admin/categories | MUST HAVE | Create/edit/hide, dùng một form; không hard-delete category |
| Reports | Product/profile → `/admin` | Hoạt động | Review journey cần kiểm tra | Không | POST reports; GET/PATCH admin/reports | MUST HAVE | Reason/description thật, review/ignore/hide tin |
| Guards/errors/404 | Private routes, `*` | Hoạt động | Có | Không | Auth/Roles/ownership guards | MUST HAVE | Guest redirect, USER không render admin, loading/error/retry/empty và 404 |
| Help/navigation | `/help` + Header/Footer | Hoạt động | Dead anchors/missing destinations | Không | Nội dung tĩnh đúng MVP | MUST HAVE | Link thực, hướng dẫn COD/đăng tin/0đ/report; không bịa chính sách pháp lý |
| Chat | Bỏ `/messages` runtime | Không thuộc MVP | Backend/API thiếu | Mock-only | Không | OPTIONAL / REDUNDANT UI | Bỏ route/menu/CTA; lưu nguồn chuyển đổi làm lịch sử |
| Notifications/reviews/rating | Không | Không thuộc MVP | Backend/API thiếu | Mock-only | Không | OPTIONAL | Bỏ icon/tab/claim rating giả khỏi runtime |
| Voucher/boost/escrow/scheduled shipping | Không | Không thuộc MVP | Backend/API thiếu | Mock-only | Không | REDUNDANT | Ẩn control/CTA/claim khỏi runtime; không thêm engine |

## Journeys và kiểm chứng

| Persona | Route → action → màn tiếp theo | Nguồn nghiệp vụ / kết quả |
| --- | --- | --- |
| Guest | Home → Products/search/filter → Detail → seller profile | Public API chỉ ACTIVE, category visible; seller projection không email/password |
| Guest cần quyền | Favorite/cart/buy/request/post → login/register/verify → returnTo | AuthReturnTo chỉ local path; backend vẫn kiểm tra auth/ownership |
| Buyer | Detail → favorite/cart → chọn items → quote → address → checkout COD → order detail → history | Quote/checkout backend tính tiền; stock giảm trong transaction; cart chỉ xóa items đã đặt |
| Seller | Login → upload/create → PENDING → own listings → admin approve → public → edit/resubmit/hide/delete | Owner-only API; sửa tin cần duyệt lại, rejectionReason hiển thị; ảnh cũ không mất |
| Free | FREE detail → request → exchange management → owner accept/reject → complete | Một request accepted cho một tin; owner/requester có quyền khác nhau; completed không nhận request mới |
| Admin | ADMIN → pending → preview → approve/reject reason; users lock/unlock; reports review; categories create/edit/hide | RolesGuard server; mutations thật và invalidation cache |

Playwright 8 journey bao gồm buyer reload/checkout và lỗi favorite giữ cart; free + role denial; register/verify/reset one-use token; upload/create/private/approve; guest return + 404 + mobile filter; seller edit/reject/resubmit/hide/delete; profile/admin preview/category/report/user lock; owner complete giveaway. HTTP/database tests bổ sung validation, forged totals, ownership, moderation, oversell/concurrency, snapshot order, unique favorite, exchange transitions, session rotation/reuse, verification/reset/cooldown/attempt limits. Unit tests kiểm tra service/config/auth/validation.

## Đối chiếu từng yêu cầu trong brief

| # | Yêu cầu | Bằng chứng / quyết định hiện tại |
| --- | --- | --- |
| 1 | Đọc cấu trúc/route/page/component/data/type/API/backend/nav | Nguồn đối chiếu ở đầu báo cáo; runtime App dùng MarketplaceProvider, API.md và schema là contract |
| 2 | Phân loại ưu tiên | Feature matrix MUST HAVE/SHOULD HAVE/OPTIONAL/REDUNDANT ở trên |
| 3 | Audit journey | Journey table + 8 browser journeys, không chỉ kiểm tên page |
| 4 | Guest | Public catalog/detail/profile; private action requireSession/returnTo, browser regression |
| 5 | Auth và states | Auth pages/provider/auth service; HTTP tests verify/reset/lock/session; inline errors + Sonner |
| 6 | Home | HomePage/categories/feed/CTA; bỏ testimonial rỗng và nội dung fake |
| 7 | Discovery/mobile | MarketplaceFilters + FilterSidebar + mobile Dialog; DTO-supported filters và sorts |
| 8 | Search | Một ExplorePage, query keyword/clear/loading/empty/retry |
| 9 | Detail CTA | ProductDetail sections; SALE stock/owner/state checks, FREE ExchangeAction |
| 10 | Gallery/ảnh lỗi | ProductDetailLeftColumn gallery + shared ListingImage fallback |
| 11 | Seller info | Public ProfilePage/header và seller links; không giả rating/bio |
| 12 | Favorites | API-backed profile wishlist, unique DB key, remove/empty |
| 13 | Cart | CartLeftColumn/RightColumn, backend cart validation/quote; stock model thực có quantity |
| 14 | Multi seller cart | resolveCartItems + grouping; shipping backend 30.000đ mỗi seller |
| 15 | Checkout | Address form + COD + quote, validated backend request; không gateway mới |
| 16 | Order success | placeOrder navigate orders/:id; OrderTrackingSuccessHeaderCard, browser reload assertion |
| 17 | History | ProfileOrderHistory, orders alias; trạng thái theo Order enum |
| 18 | Order detail | OrderTrackingPage snapshot/address/totals/status/id/date; không cần thêm page |
| 19 | Seller account | Cùng USER; create → pending → approval → public được browser kiểm tra |
| 20 | Listing form | CreateListing RHF/Zod, DB category/uploads/location/type/price; FREE giá 0 |
| 21 | Edit/delete/hide | ProfileListings + create edit, API owner-only, gallery preservation regression |
| 22 | My Listings states | ProfileListings dùng status thật; navigation /listings alias |
| 23 | Reject reason | serializer/type + ProfileListings; browser reject/resubmit assertion |
| 24 | Exchange | Contract hiện chỉ FREE_EXCHANGE; request management inline accept/reject/cancel/complete |
| 25 | 0đ flow | Không dùng cart/order; HTTP/browser test completion và request mới bị chặn |
| 26 | Profile | Own/public API projection, name/location update, email own-only, avatar fallback |
| 27 | Settings | Không thêm duplicate page; profile/logout/recovery xử lý nhu cầu MVP |
| 28 | Change password | Không endpoint authenticated; gap SHOULD HAVE được ghi rõ, không tự tạo contract |
| 29 | Notifications | Bỏ menu/icon runtime vì không có API |
| 30 | Chat | Bỏ /messages route/lazy/menu/CTA; OPTIONAL, không WebSocket |
| 31 | Reviews | Không API; ẩn review tab và rating mock, OPTIONAL |
| 32 | Admin flow | AdminPage thật + RolesGuard; listings/users/categories/reports |
| 33 | Dashboard | GET admin/stats counts thật + error retry; không fake analytics |
| 34 | Moderation detail | ListingReviewDialog + reject Dialog/RHF + pending approve |
| 35 | Users | Paginated list/status/lock/unlock thật; search/detail riêng chưa có API, ghi gap |
| 36 | Categories | Một form create/edit, hide/unhide; tránh hard-delete dữ liệu đang tham chiếu |
| 37 | Loading/error/empty/success | Provider requiredQueries theo route; page-local queries có retry/empty; mutations pending/Sonner |
| 38 | Global 404 | Wildcard NotFoundPage có destination hợp lệ, browser assertion |
| 39 | Authorization UX | ScreenLayout private/admin guard; server RolesGuard/owner rules, HTTP coverage |
| 40 | Navigation | Header account links + Footer/help actual routes, aliases; không placeholder chat/notifications |
| 41 | Mobile nav | Account nav cuộn ngang/logout, filter Dialog; 390px browser no-overflow + screenshot |
| 42 | UI pattern | Delete/reject/mobile filters dùng Dialog; detail/checkout/profile giữ page |
| 43 | Duplicate screens | Explore intro redirect chung products; search/category chung query, order confirmation/detail chung page |
| 44 | Duplicate components | Card variants giữ bố cục khác nhau; chuẩn hóa image fallback và runtime card mapping, không thêm boolean-heavy card |
| 45 | Dead UI | Bỏ/ẩn chat/notifications/boost/voucher/escrow/scheduled delivery; delegated data-demo actions còn lại gọi API thật |
| 46 | Design consistency | Shared shadcn controls/Dialog/Button/Sonner/Icon; sửa trong Stitch layout |
| 47 | Typography | Theme giữ Baloo Bhaijaan 2 display + Be Vietnam Pro UI/body |
| 48 | Colors | Dùng shared tokens palette AGENTS, status semantic colors; không đổi brand |
| 49 | Không enterprise clone | Không bổ sung wallet/coins/ads/payment/shipping engine/AI |
| 50 | MVP priority | Sửa broken journey trước, không tăng số lượng screen tùy ý |
| 51 | Matrix | Bảng feature/current screen/route/status/gap/duplicate/API/priority/action ở trên |
| 52 | Thực hiện sau audit | Mã guard/404/filter/gallery/reject/form/nav/admin preview và regressions đã sửa |
| 53 | Thứ tự | Flow/guards → missing screens → dead UI → shared components; không redesign |
| 54 | Screen mới hòa vào UI hiện tại | NotFound/Help dùng theme/typography/shared components hiện có, responsive; các dialog tái dùng shadcn |
| 55 | Cleanup/reference | Bỏ runtime imports/routes/menu tương ứng; conversion/mock source có reference lịch sử vẫn giữ; default tests chuyển API suite |
| 56 | Contract đồng bộ | Không endpoint mới; rejectionReason nullable đồng bộ serializer/Product type/API.md/OpenAPI hiện có |
| 57 | Roles | Prisma Role chỉ USER/ADMIN; buyer/seller không platform role |
| 58 | Route audit | Public/private/admin route table bên dưới; server enforcement vẫn authoritative |
| 59 | Expected journeys | Guest/Buyer/Seller/Free/Admin journey table và browser coverage; barter chưa có contract |
| 60 | C2C domain | Multi-seller cart, stock thật, moderation, free request riêng; không retail/payment giả |
| 61 | Validation | Commands và kết quả ở cuối; build/import/typecheck + browser actual routes |
| 62 | No over-engineering | Dùng state/TanStack Query hiện có, không thêm store/dependency/architecture mới |
| 63 | Definition of done | Các journey chính có destinations và outcomes thật; optional controls đã rời runtime |
| 64 | Final report | Matrix + changes/routes/API gaps/validation và bản tóm tắt gửi người dùng |

## Routes

| Quyền | Routes | Ghi chú |
| --- | --- | --- |
| Public | `/`, `/products`, `/products/:id`, `/profile?seller=:id`, `/help` | Public API không hiển thị pending/rejected/hidden |
| Public auth | `/login`, `/register`, `/verify-otp`, `/forgot-password`, `/reset-password` | OTP recovery URL cũ vẫn tương thích |
| Authenticated | `/profile`, `/cart`, `/checkout`, `/listings/new`, `/exchanges`, `/orders/:id`, `/orders/:id/inspection` | Guest quay lại sau login; ownership kiểm tra ở server |
| Authenticated aliases | `/favorites`, `/orders`, `/listings` | Dẫn tới tab profile tương ứng, không tạo page trùng |
| ADMIN | `/admin` | USER không render admin content; API RolesGuard |
| Redirect | `/explore` → `/products` | Hợp nhất discovery |
| Removed runtime | `/messages` | 404; không còn menu/chat CTA |
| Unknown route | `*` | NotFoundPage có link quay lại |

## Backend/API gaps và Future

- SHOULD HAVE: authenticated change-password; admin user search/detail endpoint; phân trang public seller catalog vượt 100 tin; avatar editing nếu thêm upload/profile contract.
- OPTIONAL: item-for-item barter, chat, notification, reviews/rating, online payment, voucher/boost, vận chuyển hẹn giờ, escrow/hoàn tiền tự động. Hiện không có backend/contract; không có CTA giả cho những tính năng này.
- Profile không tự thêm phone/bio/rating khi model chưa có. Phone người nhận thuộc Address. Admin Orders chỉ có count; không dựng screen quản lý đơn không có contract.
- Google ID-token integration tồn tại, nhưng kiểm tra OAuth tương tác với tài khoản Google thật cần thực hiện thủ công. Browser suite dùng mail/upload test adapters; không chứng minh việc gửi email hoặc upload lên provider thật. Nest/Auth/Prisma/PostgreSQL và nghiệp vụ marketplace trong suite là thật. Không gửi email tới người khác trong audit.
- Nguồn Stitch/mock và spec demo cũ được giữ để truy vết lần chuyển đổi; không được route/provider runtime sử dụng. `playwright.config.ts` và `npm run test:e2e` chạy suite API hiện tại, tránh chạy các kỳ vọng mock lỗi thời.
- Không có migration/schema change trong đợt audit này. Dữ liệu mẫu giữ nguyên; fixture test có prefix và cleanup riêng, không reset dữ liệu người dùng.

## Validation

Các lệnh dùng Node 22 đã cài trong máy (Node hệ thống 20 không đáp ứng toolchain). Lệnh bên dưới là CLI thực tế, không phải kết quả suy đoán từ manifest.

- Frontend: `node node_modules/eslint/bin/eslint.js .`.
- Frontend API/browser/build: `node scripts/test-api.mjs` chạy Nest build, `tsc -b`, Vite build, Playwright API suite, rồi khôi phục bundle với API URL bình thường.
- Backend: `node node_modules/vitest/vitest.mjs run`; `node node_modules/vitest/vitest.mjs run --config vitest.config.e2e.ts`; `node node_modules/oxlint/bin/oxlint --type-aware src/ test/`.
- Skill detector/scanner trong frontend: `react-frontend-skills detect`, `react-frontend-skills scan --skill playwright`; scan 197 files, không có hit.

Các cảnh báo đã thấy: Vite main chunk khoảng 552KB vượt ngưỡng 500KB; oxlint backend có 8 warning, không error; pg adapter cảnh báo API concurrent query sẽ thay đổi ở pg9. Không đổi hạ tầng hay dependency để xử lý các cảnh báo ngoài phạm vi MVP.

Kết quả kiểm tra cuối: frontend lint exit 0; TypeScript, Nest build và Vite build exit 0; **27/27 unit tests**, **10/10 HTTP/database tests**, **8/8 Playwright journeys** đạt. Đợt browser cuối kiểm tra cả returnTo xuyên suốt đăng ký/xác minh/login và lỗi favorite không làm mất cart. `.last-run.json` ghi `passed`, không failed test. Screenshot mobile 390px đã xem trực tiếp: navigation/filter/product cards/footer hiển thị đầy đủ, không tràn ngang. Bundle bình thường đã được khôi phục sau test.

Runtime localhost: backend đã khởi động lại bằng build mới trên port 3000; GET public catalog trả 200 và có `rejectionReason` trong response như contract. Kiểm tra PostgreSQL sau cleanup xác nhận 4 account mẫu, 8 SALE ACTIVE còn stock 5, 2 FREE_EXCHANGE ACTIVE giá 0 stock 1, 2 PENDING; không còn account fixture `browser-*` hay `e2e-*`. Báo cáo có mapping đủ 64/64 mục của brief.

## Hậu kiểm: lỗi giới hạn giá bộ lọc

Người dùng phát hiện `max must not be greater than 1000000000`: frontend dùng int32 ceiling 2.147.483.647 cho “không giới hạn”, vượt DTO backend. Đã thay bằng `MAX_LISTING_PRICE = 1_000_000_000`, dùng chung validation và query normalization. Khi không giới hạn, frontend bỏ `max` khỏi request; URL bộ lọc cũ được normalize trước khi gọi API. Giá nhập quá giới hạn báo lỗi inline và không submit. Các ô giá/khu vực dùng ID riêng cho desktop và mobile để label không trỏ tới control đang ẩn.

Browser regression đã xác nhận URL cũ trả catalog 200, ô giá tối đa trống, mức 1.000.000.001 bị chặn trong form, mức 1.000.000.000 được áp dụng như không giới hạn, và đổi condition không gửi lại max sai. API localhost trả 200 khi bỏ max hoặc dùng max 1.000.000.000.

Trong hậu kiểm, cleanup fixture gặp FK vì một tài khoản ngoài suite đã favorite tin test trên development DB dùng chung. Test harness hiện lưu trữ/ẩn đúng fixture prefix, ẩn category test và thu hồi session fixture trong trường hợp này, thay vì xóa favorite của tài khoản đó. Trường hợp thực tế đã được kiểm tra: không còn fixture công khai và external favorite vẫn được giữ. Những fixture đã lưu trữ có thể còn trong DB để giữ tham chiếu; không phải dữ liệu mẫu MVP được seed.

Validation hậu kiểm: frontend eslint exit 0; `node scripts/test-api.mjs --grep 'guest private'` exit 0, TypeScript/Nest/Vite build đạt và 1/1 regression journey đạt (bao gồm bộ lọc mobile/giá/URL cũ và cleanup). 7 journey còn lại đã đạt trong lần chạy full ngay trước đó. Assertion checkbox đã chuyển sang click + chờ checked để phù hợp query update bất đồng bộ của React Router. Backend oxlint exit 0, vẫn có 8 warning đã ghi ở trên; không thay đổi production backend contract.
