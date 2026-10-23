# Coupon và nhật ký quản trị

> LEGACY SOURCE REFERENCE: Coupon/Voucher is excluded from the Production MVP (PRODUCT_DECISIONS.md DR-A10). Coupon management routes are no longer registered; transaction creators/quotes reject couponCode. Tables/migrations, historical order snapshots and audit entries are preserved. Audit-log functionality remains active. This document does not authorize re-enabling coupons.


## Phạm vi MVP

Giữ nguyên AdminLayout, phong cách và giao diện marketplace. Sidebar có nhóm quản lý/nội dung/marketing/hệ thống. Route mới: `/admin/coupons`, `/new`, `/:id/edit`, `/admin/audit-logs`, `/admin/reports/:id`. Tất cả yêu cầu ADMIN ở frontend và backend. Mã nền tảng PLATFORM áp dụng GLOBAL, chưa có mã do người bán tạo hoặc phạm vi danh mục/sản phẩm. Enum SELLER chỉ chuẩn bị cho tương lai.

## Coupon API

- GET/POST `/api/admin/coupons`; GET/PATCH `/api/admin/coupons/:id`.
- List: search, status, discountType, from/to (khoảng hiệu lực giao nhau), page/limit.
- Code trim/in hoa, 3–40 ký tự `[A-Z0-9_-]`; không nhận usedCount/actorId từ client.
- PERCENTAGE 1–100, maxDiscountAmount bắt buộc; FIXED_AMOUNT chỉ giảm số tiền cố định. Min/max các số tiền tối đa 1 tỷ VND, số nguyên, không âm.
- `usageLimit`/`usageLimitPerUser` null = không giới hạn. NEW_USERS = chưa có đơn không bị hủy.
- Lưu status DRAFT/ACTIVE/DISABLED; phản hồi SCHEDULED/EXPIRED được suy ra từ thời gian máy chủ. Không cần job/cron.
- Mã đã dùng chỉ được sửa tên hoặc trạng thái; giữ nguyên code, các điều kiện tài chính, đối tượng, thời gian và quota. Tắt mã cần xác nhận trên UI.

## Checkout và lịch sử

Không đổi giao diện checkout trong task này. API hiện có POST `/api/cart/quote` và `/api/orders` nhận thêm `couponCode` tùy chọn. Request không có mã giữ nguyên hành vi. Backend đọc cart/giá/tồn kho, xác minh mã, thời gian, quota, giá trị đơn và eligibility. Quote không giữ lượt và không bảo đảm lượt còn khi tạo đơn.

Tạo đơn dùng transaction Serializable, tối đa 3 lần retry P2034. Increment usedCount có điều kiện, tạo CouponRedemption cùng với đơn, trừ tồn kho và xóa cart trong cùng transaction. Lỗi bất kỳ bước nào rollback toàn bộ. Discount tính trên subtotal, làm tròn xuống VND, cap theo maxDiscountAmount và subtotal; không giảm phí vận chuyển. Không hoàn lượt tự động khi đơn hủy trong MVP.

Order lưu `couponCode`, `discountAmount`, subtotal/shipping/total snapshot. Serializer đọc snapshot, không tính lại theo coupon hiện tại. Chi tiết admin hiển thị người mua, địa chỉ snapshot, items, coupon, thanh toán và trạng thái hiện có. Chưa bịa mốc chuyển trạng thái cho đơn cũ.

## Audit

GET `/api/admin/audit-logs` chỉ đọc; filters actorId/action/targetType/targetId/search/from/to/page/limit. Ghi cùng transaction với duyệt/từ chối/ẩn tin, khóa/mở khóa, tạo/sửa/tắt danh mục/coupon và xử lý báo cáo. LOGIN_ADMIN ghi cùng transaction tạo phiên.

Record: actorId/actorName snapshot, action, targetType/targetId/targetName, reason, timestamp. Không lưu token, mật khẩu, DTO thô, địa chỉ hoặc API key. Actor lấy từ phiên xác thực. Khóa USER bắt buộc reason 3–1000 ký tự sau trim; self/ADMIN lock vẫn bị từ chối. Không backfill hành động không có bằng chứng. Tin/người dùng/báo cáo có lịch sử từ audit mới; dữ liệu cũ có thể trống.

## Migration / kiểm tra

`202610080002_admin_completion` thêm Coupon, CouponRedemption, AdminAuditLog và snapshot discount của Order. RLS cho ba bảng mới; thao tác qua backend PostgreSQL hiện tại. Không sửa giá trị lịch sử hoặc xóa dữ liệu kiểm thử hiện có. Categories vẫn phẳng và sortOrder hiện tại, nội dung e2e được đánh dấu trong admin.

Unit/HTTP tests mock network/DB. Opt-in PostgreSQL coupon test dùng schema `coupon_test_<uuid>` riêng, tạo đủ schema từ Prisma diff rồi dọn đúng schema đó. Kiểm tra total quota, per-user quota, first-order races, snapshot và audit. Không sửa dữ liệu marketplace. Frontend Playwright mock REST để kiểm tra form/filter/status/confirmation/role/responsive/loading/empty/error. Không thêm dependency.
