import React from 'react';
import type { PurchaseRequest } from '../types';
import { formatCurrency } from '../../../utils/formatCurrency';
import { DeliveryMethodBadge } from './DeliveryMethodBadge';
import { CollectionTermsNotice } from './CollectionTermsNotice';
import { Receipt, CheckCircle2, Clock } from 'lucide-react';

interface QuoteSummaryCardProps {
  request: PurchaseRequest;
  className?: string;
}

export const QuoteSummaryCard: React.FC<QuoteSummaryCardProps> = ({
  request,
  className = '',
}) => {
  const quote = request.quote;

  if (!quote) {
    return (
      <div className={`p-4 rounded-xl border border-slate-200 bg-slate-50 text-center ${className}`}>
        <Clock className="w-6 h-6 text-slate-400 mx-auto mb-2" />
        <p className="text-sm font-medium text-slate-700">Chưa có báo giá từ người bán</p>
        <p className="text-xs text-slate-500 mt-1">
          Người bán sẽ xem xét yêu cầu và gửi phương thức vận chuyển cùng chi phí cụ thể.
        </p>
      </div>
    );
  }

  const subtotal = quote.subtotal;
  const shippingFee = quote.shippingFee;
  const total = quote.total;

  return (
    <div className={`rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden ${className}`}>
      {/* Header */}
      <div className="bg-slate-50/80 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Receipt className="w-4 h-4 text-slate-600" />
          <h4 className="text-sm font-semibold text-slate-900">Chi tiết báo giá</h4>
          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
            Phiên bản #{request.quoteRevision}
          </span>
        </div>
        {request.buyerConfirmed ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Người mua đã xác nhận
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
            <Clock className="w-3.5 h-3.5" />
            Chờ xác nhận
          </span>
        )}
      </div>

      {/* Body breakdown */}
      <div className="p-4 space-y-4">
        {/* Method */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-100">
          <span className="text-xs font-medium text-slate-500">Phương thức vận chuyển:</span>
          <DeliveryMethodBadge
            method={quote.deliveryMethod}
            requiresDeliveryAddress={quote.requiresDeliveryAddress}
          />
        </div>

        {/* Pricing Table */}
        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-slate-600 text-xs">
            <span>Đơn giá sản phẩm:</span>
            <span className="font-medium text-slate-900">{formatCurrency(request.unitPrice)}</span>
          </div>
          <div className="flex justify-between text-slate-600 text-xs">
            <span>Số lượng:</span>
            <span className="font-medium text-slate-900">{request.quantity}</span>
          </div>
          <div className="flex justify-between text-slate-600 text-xs">
            <span>Tiền hàng (tạm tính):</span>
            <span className="font-medium text-slate-900">{formatCurrency(subtotal)}</span>
          </div>
          <div className="flex justify-between text-slate-600 text-xs">
            <span>Phí vận chuyển thỏa thuận:</span>
            <span className="font-medium text-slate-900">
              {shippingFee > 0 ? formatCurrency(shippingFee) : '0 đ (Miễn phí / Tự túc)'}
            </span>
          </div>
          <div className="flex justify-between text-slate-500 text-xs">
            <span>Giảm giá / Voucher:</span>
            <span>0 đ</span>
          </div>

          <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline">
            <span className="font-semibold text-slate-900 text-sm">Tổng thanh toán dự kiến:</span>
            <span className="text-base font-bold text-[#c7446b]">
              {formatCurrency(total)}
            </span>
          </div>
        </div>

        {/* Collection terms */}
        <CollectionTermsNotice terms={quote.collectionTerms} />

        {/* Safe fingerprint hint */}
        {request.quoteFingerprint && (
          <div className="text-[10px] text-slate-400 font-mono flex items-center justify-between pt-1">
            <span>Mã bảo mật báo giá:</span>
            <span>{request.quoteFingerprint.slice(0, 16)}...{request.quoteFingerprint.slice(-8)}</span>
          </div>
        )}
      </div>
    </div>
  );
};
