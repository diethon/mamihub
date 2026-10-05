# UI stack của Mamihub

Frontend dùng **shadcn/ui + lucide-react + Sonner + Tailwind CSS 4** theo yêu cầu. Các màn marketplace giữ bố cục Stitch. Màn tài khoản chỉ có Google hoặc email/mật khẩu; đăng nhập/đăng ký dùng ảnh mẹ và bé bên cạnh form trên desktop, chỉ hiện form trên mobile/tablet. Typography/palette trong AGENTS.md tiếp tục áp dụng.

## Quy ước cho agent

- Skill riêng của repository: [frontend-ui-stack](../../.agents/skills/frontend-ui-stack/SKILL.md).
- Quy tắc frontend: [AGENTS.md](../AGENTS.md), mục UI Components.
- `components.json` cấu hình shadcn Radix, thư mục `src/components/ui`, Lucide và theme đang có. Cấu hình này không áp một preset màu/font mới.

## Những phần đã tích hợp

| Thành phần | Vị trí / hành vi |
| --- | --- |
| Icon | `components/common/Icon.tsx`: 134 ánh xạ ý nghĩa, 433 vị trí từ Stitch chuyển sang SVG Lucide; named imports, `currentColor`, stroke 1.8, kích thước/căn dòng theo source |
| Modal | shadcn `dialog.tsx`, có title/description và focus/keyboard của Radix |
| Dropdown | shadcn `dropdown-menu.tsx` |
| Tooltip | shadcn `tooltip.tsx`; các nút icon header có tooltip và accessible label |
| Drawer | shadcn `drawer.tsx`, dùng Vaul |
| Form controls | shadcn `field.tsx`, `input.tsx`, `label.tsx`; chưa thêm nghiệp vụ hay validation thật vào form mock |
| Button / skeleton | shadcn `button.tsx`, `skeleton.tsx`; primary/secondary/outline theo palette dự án |
| Toast | Một `Toaster` Sonner ở `App.tsx`; font Be Vietnam Pro, màu trạng thái; hiển thị lỗi thực khi page chunk không tải được |
| Loading / reload | `PageLoading.tsx` và `PageLoadBoundary.tsx`, nối vào Suspense ở trong layout |

Modal/dropdown/drawer đã sẵn sàng để dùng cho các tương tác được yêu cầu. Màn tài khoản sử dụng Button, Input, Label và Sonner. Đăng ký dùng React Hook Form + Zod, kiểm tra tên/email/mật khẩu tối thiểu 8 ký tự và xác nhận khớp; thông báo lỗi cạnh trường, tự focus lỗi đầu tiên, nút hiện/ẩn riêng cho hai ô mật khẩu. Validation chạy sau khi trường được chạm và khi submit; đổi mật khẩu gốc cũng kiểm tra lại xác nhận đã chạm. Quên mật khẩu dùng cùng khung ảnh, biểu tượng KeyRound, hướng dẫn email và validation React Hook Form + Zod với thông báo giữ sẵn khoảng trống. Các form đơn giản khác dùng validation HTML. Chưa nối API đăng nhập hay gửi email. Xác minh email giữ route `/verify-otp`, không cung cấp OTP/SMS như một phương thức đăng nhập.

## Loading và lỗi mạng

Khi một lazy page chưa tải xong, header/navbar vẫn hiện. Phần nội dung có skeleton phù hợp marketplace hoặc form, icon tải nhẹ, thông báo tiếng Việt với `role="status"` và `aria-busy`. Hiệu ứng tuân theo reduced motion. Không có timer ép chờ hoặc phần trăm tải giả.

Nếu page chunk tải thất bại, giao diện hiển thị hướng dẫn kiểm tra kết nối, toast lỗi và nút **Tải lại trang**. Nút này thực sự reload để lấy lại chunk bị lỗi. Hành động thông thường vẫn dùng navigation React Router.

Icon UI dùng Lucide SVG, không dùng Material Symbols font trong ứng dụng. Font icon gốc vẫn được giữ riêng trong `tests/fixtures/material-symbols.css` để đối chiếu với HTML Stitch chưa chỉnh sửa. Hình/logo chứa icon bên trong bitmap được giữ nguyên.

## Kiểm tra

`tests/stitch-conversion.spec.ts` tiếp tục kiểm tra 15 màn ở 1440/768/390px và navigation. So sánh nội dung loại tên glyph trang trí; sai số bố cục desktop/tablet vẫn giới hạn 2px.

`tests/ui-stack.spec.ts` giữ request chunk pending để kiểm tra loading ở desktop/mobile, kiểm tra reduced motion, chặn chunk để kiểm tra toast lỗi/tải lại, và kiểm tra tooltip qua focus bàn phím. Tổng cộng 50 bài. Không dùng delay trong ứng dụng để làm test pass.

Lệnh: `npm run typecheck`, `npm run lint`, `npm run test:e2e` (bao gồm production build). Validator skill: `python <skill-creator>/scripts/quick_validate.py .agents/skills/frontend-ui-stack`.

Kết quả kiểm tra lần cập nhật này: typecheck, lint, production build và validator skill đều đạt; Playwright **50/50 bài đạt**. Sau khi chỉnh header mobile để logo/action cùng hàng và không che navbar, 8 bài kiểm tra liên quan được chạy lại và đều đạt. Source Stitch và backend không thay đổi.
