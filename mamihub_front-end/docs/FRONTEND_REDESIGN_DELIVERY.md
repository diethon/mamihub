# Mamihub frontend redesign — delivery

Ngày kiểm tra: 04/10/2026.

## Kết quả

Redesign lần lượt theo thứ tự 22 nhóm màn hình. Giữ React/router, providers, API layer, query keys, JWT/session, mutations, validation và quyền Buyer/Seller trên cùng USER. Không đổi backend source, Prisma, migrations hoặc API contract trong vòng UI này. Tiếp tục dùng dữ liệu API thật.

Giữ Baloo Bhaijaan 2, Be Vietnam Pro và palette Mamihub. Màu brand #f17899, nền nhấn #fbd8e0; action dùng token hồng đậm có sẵn để giữ độ tương phản chữ trắng. Container tối đa 1320px, white cards, viền nhẹ, radius thống nhất và Lucide/shadcn hiện có.

Không có ảnh reference đính kèm trong phiên làm việc; visual direction được áp dụng từ mô tả của người dùng.

## Các màn hình và file chính

| Thứ tự | Screen / file chính | Reuse / thay đổi UI | Logic giữ nguyên |
|---|---|---|---|
| 1 | `components/common/Header.tsx`, `Navbar.tsx`, `SearchBar.tsx` | Header 2 hàng; dropdown tài khoản; category API; search submit; CTA mobile; ChatLink | Search/category ID, cart quantity, unread, logout, private routes |
| 2 | `components/profile/ProfileShell.tsx`, `routes/AppRoutes.tsx` | Sidebar desktop, tabs cuộn mobile; thêm routes addresses/settings guarded | Buyer/Seller cùng account, public seller profile |
| 3 | `components/profile/ProfileOverview.tsx` | Hero, avatar camera, stats thật, địa chỉ, bảo mật, tin/đơn gần đây | Chỉ số từ provider; không thêm rating/followers giả |
| 4 | `components/address/SavedAddresses.tsx`, `AddressCard.tsx` | Sổ địa chỉ riêng, cards, Dialog add/edit | CRUD, ownership, default, query invalidation, checkout selection |
| 5 | `components/profile/ProfileEditForm.tsx`, `AvatarEditor.tsx` | Edit dùng Dialog hiện có; camera + input file ẩn; email readonly | RHF/Zod, upload, province/ward, update profile/avatar |
| 6 | `components/profile/AccountSecurity.tsx`, `ChangePassword.tsx` | Bảo mật tại `/profile/settings` | Verify current password, đổi mật khẩu, kết thúc session |
| 7 | `pages/Chat/ChatPage.tsx` | List/panel responsive, tìm trong conversations đã tải, product reference, composer | REST/socket, persist, typing, read/unread, upload, failed/retry |
| 8 | `pages/Profile/sections/ProfileListings.tsx` | Tin của tôi: filters, search/sort cục bộ, empty CTA | Status, edit/hide/sold/delete, rejection reason |
| 9 | `components/profile/PurchasedOrders.tsx` | Đơn đã mua, filters status, real items/totals | Orders từ provider, detail route |
| 10 | `pages/Profile/sections/SellerOrders.tsx` | Seller orders cùng account shell; AddressCard | Seller query, pagination, snapshot |
| 11 | `components/profile/FavoriteProducts.tsx`, `pages/Profile/ProfilePage.tsx` | Favorites riêng; overview không chứa toàn bộ CRUD | Favorites và public seller không lộ dữ liệu riêng |
| 12 | `pages/Explore/ExplorePage.tsx`, product search cards | Sidebar filter/grid responsive, card đơn giản | API search/filter/sort, favorite, pagination |
| 13 | `pages/ProductDetail/sections/ProductDetailRightColumn.tsx`, left column | Gallery + info/seller/CTA; bỏ viewer count giả | SALE/FREE, own listing, chat/cart/buy/report rules |
| 14 | `pages/Cart/CartPage.tsx`, cart columns | Seller groups, empty state, OrderTotalsSummary | Selection, quantity, favorite failure, remove, quote |
| 15 | Checkout page/sections, `AddressForm.tsx` | AddressCard, form rõ ràng, summary chung | Saved address/manual autocomplete fallback, quote, COD/placeOrder |
| 16 | `pages/OrderTracking/OrderTrackingPage.tsx` | Real order detail, AddressCard/OrderStatusBadge/OrderTotalsSummary | Order ownership, address snapshot, inspection route |
| 17 | CreateListing page, `sections/ListingForm.tsx`, `ListingPreview.tsx` | Heading/form/preview, keyboard upload, canonical location preview | Validation, upload IDs, draft/submit/moderation, edit gallery |
| 18 | `pages/Exchange/ExchangePage.tsx` | Yêu cầu nhận đồ 0đ, status tiếng Việt, EmptyState | PENDING/ACCEPTED/REJECTED/CANCELLED/COMPLETED, quyền và pagination |
| 19 | `pages/Admin/AdminPage.tsx` | Stats/cards/nav/forms/table thống nhất | ADMIN, queries/search/pagination/moderation/category/report mutations |
| 20 | `components/auth/AccountShell.tsx`, `AuthCard.tsx`, `AuthStory.tsx` | Auth typography, radius, responsive form/story | Google/email/password, verification/reset, returnTo |
| 21 | Help, NotFound, Inspection pages | Help cards, 404 CTA, confirmation card; bỏ inactive mock escrow | Real links, own order, inspection status/actions |
| 22 | `components/common/Footer.tsx` | Responsive grid, typography, spacing và links | Routes thật, không thêm newsletter/social/button giả |

Shared mới: `ProfileShell`, `ProfileOverview`, `AccountSecurity`, `AddressCard`, `PurchasedOrders`, `FavoriteProducts`, `EmptyState`, `OrderStatusBadge`, `OrderTotalsSummary`. Reuse shadcn Button/Input/Label/Dialog/DropdownMenu, AvatarEditor, AddressForm/LocationSelect/AddressAutocomplete, SearchResults, ChatLink, existing providers/API/services. Button/Input chung được chuẩn hóa radius và chiều cao; không thêm dependencies.

## Verification đã chạy

Các lệnh chạy bằng Node 22 cục bộ (toolchain hiện tại yêu cầu Node 22):

- `node node_modules/typescript/bin/tsc -b`: PASS; chạy sau từng nhóm và trong runner cuối.
- `node node_modules/eslint/bin/eslint.js <screen files>`: PASS cho từng nhóm.
- `node node_modules/eslint/bin/eslint.js .`: PASS toàn frontend sau thay đổi shared UI.
- `node scripts/test-api.mjs`: PASS, **11/11 Playwright tests**, 2.1 phút. Runner build NestJS fixture server, typecheck frontend, build test bundle, chạy tests và build lại bundle dev thông thường.
- Frontend Vite production build: PASS. Còn warning main chunk khoảng **608KB**, vượt ngưỡng khuyến nghị 500KB. Không thay kiến trúc/chunking để xử lý warning trong task UI.
- `node scripts/visual-redesign.mjs <route>`: kiểm tra account/marketplace screens ở **390, 768, 1024, 1440px**, route/header/search/category, screenshot và horizontal overflow.
- `node scripts/visual-public-redesign.mjs /login /register /verify-otp?... /forgot-password /reset-password?...`: PASS 5 màn × 4 kích thước.
- Public helper cho Help, 404 và Products/Footer: PASS 4 kích thước.
- Order detail và inspection: PASS 4 kích thước trong journey tạo đơn fixture, không tạo đơn mua trên tài khoản demo để chụp hình.
- Đã xem screenshot desktop/mobile của các nhóm UI, dialog chụp lại sau khi animation kết thúc. Artifacts local tại `.cache/redesign`; chat/address journey artifacts tại `test-results`.

11 journeys giữ kiểm tra nghiệp vụ: catalog/favorites/cart/COD/reload; FREE và role; registration/email verification/reset single-use; listing upload/admin approval; guest redirect/404/mobile filter; seller edit/gallery/rejection/resubmit; profile/admin category/report/user moderation; hoàn tất trao tặng chặn request mới; realtime chat/persistence/image/unread/read/retry; saved address/default/autocomplete/manual fallback/order snapshot; current password/change password/session.

Test selectors được scope theo navigation và fixture category ID để tránh nhầm Header/Admin hoặc fixtures có cùng tên. Nhãn status UI tiếng Việt thay cho mã enum; assertions API vẫn giữ. Unread test dùng polling để chờ state bất đồng bộ.

Không có Vitest/unit script frontend hiện hành nên không chạy frontend unit tests. Không chạy lại backend unit/e2e trong vòng UI; backend chỉ được build để chạy real API browser journeys. Các provider address/upload/mail trong browser fixture dùng adapters; kết quả không phải smoke test Google/Photon/Cloudinary thật hoặc Google OAuth thật.

## Remaining

Không còn màn hình trong danh sách 22 nhóm chưa được xử lý. Build còn warning bundle 608KB. Chưa đối chiếu với ảnh reference vì ảnh chưa được đính kèm. Desktop/mobile screenshots không mô phỏng bàn phím vật lý trên thiết bị điện thoại thật.