# Mamihub Admin Portal

Frontend `/admin` chuyển tới `/admin/dashboard`. Toàn bộ `/admin/*` đi qua AdminLayout; không dùng header/footer marketplace. USER chuyển tới `/unauthorized`; chưa đăng nhập chuyển tới login với returnTo. Backend kiểm tra phiên hiện tại và role ADMIN trên toàn bộ controller admin/category, không tin role client.

Routes: dashboard, listings (pending và :id), users (:id), orders (:id), reports, categories, settings. Mobile dùng drawer; sidebar desktop có thể thu gọn. Danh sách phân trang và bộ lọc thực hiện ở backend. ACTIVE là trạng thái đã duyệt trong schema hiện tại, không tạo enum APPROVED.

Giữ API cũ `/api/admin/stats`, `/products`, `/users`, `/reports`, `/categories`. Bổ sung GET:

- `/api/admin/dashboard?days=7|30|90`: biểu đồ ngày UTC, trạng thái tin, hoạt động từ dữ liệu thật (tin mới, tài khoản mới, báo cáo mới). Không giả lập log duyệt/khóa vì chưa có audit log.
- `/api/admin/products/:id`: tin chưa công khai, seller/category, số báo cáo.
- `/api/admin/users/:id`: thông tin tài khoản, số tin chưa xóa, đơn đã mua, báo cáo trực tiếp về tài khoản. Không trả mật khẩu/session/token.
- `/api/admin/orders` và `/:id`: đơn thực, người mua, items/totals từ backend; chưa thêm thao tác thay đổi trạng thái đơn.

Listings filters: page/limit/search/categoryId/status/listingType/sellerId/from/to.
Users filters: page/limit/search/role/accountStatus (ACTIVE/SUSPENDED)/from/to.
Orders filters: page/limit/search/status/userId/from/to.
Reports filters: page/limit/status/userId/from/to. userId bao gồm báo cáo tài khoản và các tin do người đó đăng. from/to định dạng ISO, ngày kết thúc bao gồm toàn bộ ngày UTC.

PATCH reports nhận PROCESSING/REVIEWED/IGNORED; chỉ thay đổi báo cáo PENDING/PROCESSING. KPI chưa xử lý tính cả PENDING và PROCESSING. Tin PENDING mới được duyệt/từ chối theo business rules cũ; lý do từ chối bắt buộc. Khóa tài khoản yêu cầu xác nhận trên UI, backend ngăn tự khóa và khóa ADMIN, thu hồi session khi khóa USER.

Migration `202610080001_admin_portal`: thêm ReportStatus.PROCESSING và Category.sortOrder (mặc định 0). Danh mục sắp theo sortOrder rồi name; admin có thể sửa thứ tự số nguyên. Không xóa dữ liệu hiện có. Chạy `npm run prisma:generate` và `npm run prisma:migrate` khi deploy.

Dashboard KPI là tổng toàn hệ thống; bộ lọc số ngày áp dụng biểu đồ. Không hiển thị phần trăm tăng trưởng, vi phạm trước đây hoặc số thông báo chưa đọc khi chưa có dữ liệu. Settings hiện hiển thị tài khoản/quyền truy cập; cấu hình server/API key không đưa xuống trình duyệt.

Tests: `npm test -- --run src/modules/admin` (mock DB, HTTP guard/validation). Frontend `npm run build` rồi `npx playwright test --config playwright.auth.config.ts` và `npx playwright test --config playwright.admin.config.ts` (mock REST, không thao tác dữ liệu thật).


## Hoàn thiện quản trị

Coupon, audit log, lý do khóa, report detail, lịch sử kiểm duyệt và order discount snapshot: xem [COUPONS_AND_AUDIT.md](COUPONS_AND_AUDIT.md). Sidebar được nhóm lại nhưng giữ nguyên layout/palette. Filter URL áp dụng tin đăng/người dùng/đơn/báo cáo/coupon/audit/danh mục. Settings bổ sung đổi mật khẩu/đăng xuất qua API sẵn có. Audit bắt đầu từ thao tác mới, không tạo lịch sử giả cho dữ liệu cũ.
