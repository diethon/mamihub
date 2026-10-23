import { createHash } from 'node:crypto';
export const CONTACT_POLICY_VERSION = 'mamihub-transaction-contact-v1';
export const CONSENT_COPY = {
  "BUYER_REQUEST": "Tôi xác nhận tên, số điện thoại và thông tin giao nhận đã cung cấp là của chính tôi. Tôi đồng ý để Mamihub sử dụng những thông tin này cho giao dịch và chỉ chia sẻ phần cần thiết với người bán sau khi yêu cầu được chấp nhận và đơn hàng được tạo thành công.",
  "BUYER_CONFIRMATION": "Tôi đã kiểm tra và đồng ý với sản phẩm, số lượng, giá, phương thức giao nhận, phí giao nhận, người thu tiền và tổng tiền phải trả. Tôi xác nhận tiếp tục giao dịch theo các điều kiện đang hiển thị.",
  "SELLER_HANDOVER": "Tôi đồng ý chia sẻ tên và số điện thoại bàn giao mà tôi đã chọn với người mua của giao dịch này, chỉ sau khi tôi chấp nhận yêu cầu và đơn hàng được tạo thành công, nhằm phục vụ việc liên hệ và bàn giao sản phẩm."
} as const;
export const consentDigest = (type: keyof typeof CONSENT_COPY): string => createHash('sha256').update(CONSENT_COPY[type], 'utf8').digest('hex');
