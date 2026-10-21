import { FREE_EXCHANGE_ENABLED } from '../lib/features';
import type { TrustCardData } from '../types/content';
export const marketplacePillars: TrustCardData[] = [
  { id: 'moderation', icon: 'fact_check', step: 'Bước 01', title: 'Tin đăng được xét duyệt', description: 'Admin duyệt tin trước khi công khai. Xem kỹ mô tả và tình trạng sản phẩm; gửi báo cáo nếu nội dung sai lệch.' },
  { id: 'cod', icon: 'local_shipping', step: 'Bước 02', title: 'Đặt hàng COD', description: 'Giá và tồn kho được kiểm tra khi tạo đơn. Thanh toán khi nhận hàng theo thỏa thuận với người bán.' },
  ...(FREE_EXCHANGE_ENABLED ? [{ id: 'free', icon: 'volunteer_activism', step: 'Bước 03', title: 'Cho tặng và trao đổi 0đ', description: 'Gửi yêu cầu nhận đồ. Chủ tin chấp nhận, bàn giao và xác nhận hoàn tất; tin 0đ không vào giỏ hàng.' } satisfies TrustCardData] : []),
];
