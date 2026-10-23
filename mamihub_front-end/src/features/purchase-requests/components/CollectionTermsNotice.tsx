import React from 'react';
import type { CollectionTerms } from '../types';
import { AlertCircle, ShieldAlert } from 'lucide-react';

interface CollectionTermsNoticeProps {
  terms: CollectionTerms | null | undefined;
  className?: string;
}

export const CollectionTermsNotice: React.FC<CollectionTermsNoticeProps> = ({
  terms,
  className = '',
}) => {
  if (!terms) return null;

  return (
    <div className={`rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 ${className}`}>
      <div className="flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1.5 flex-1">
          <div className="font-semibold text-amber-950 flex items-center justify-between">
            <span>Điều khoản thu tiền (COD)</span>
            <span className="font-medium text-[11px] px-2 py-0.5 bg-amber-100 rounded text-amber-800">
              {terms.collector === 'CARRIER' ? 'Shipper/Bưu tá thu hộ' : 'Người bán thu trực tiếp'}
            </span>
          </div>
          <p className="text-amber-800 leading-relaxed">
            {terms.collector === 'CARRIER' ? (
              <>
                Đơn vị vận chuyển sẽ thu hộ tiền mặt/chuyển khoản khi giao hàng. Người bán tạm ứng trước chi phí gửi bưu điện, người mua thanh toán toàn bộ tổng tiền đã xác nhận khi nhận hàng.
              </>
            ) : (
              <>
                Người bán trực tiếp thu tiền từ người mua khi bàn giao sản phẩm (tại điểm hẹn hoặc địa chỉ giao hàng).
              </>
            )}
          </p>
          <div className="flex items-center gap-1.5 pt-1 text-[11px] font-medium text-amber-900 border-t border-amber-200/80">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span>
              Lưu ý: Xác nhận báo giá COD <strong>chưa phải là đã thanh toán</strong>. Chỉ thanh toán sau khi kiểm tra và nhận hàng thực tế.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
