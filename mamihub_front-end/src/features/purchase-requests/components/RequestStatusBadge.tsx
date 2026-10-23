import React from 'react';
import type { PurchaseRequestStatus } from '../types';

interface RequestStatusBadgeProps {
  status: PurchaseRequestStatus;
  effectiveExpired?: boolean;
  className?: string;
}

export const RequestStatusBadge: React.FC<RequestStatusBadgeProps> = ({
  status,
  effectiveExpired = false,
  className = '',
}) => {
  const displayStatus = effectiveExpired ? 'EXPIRED' : status;

  switch (displayStatus) {
    case 'PENDING':
      return (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200 ${className}`}
        >
          <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-amber-500 animate-pulse" />
          Đang chờ xử lý
        </span>
      );
    case 'ACCEPTED':
      return (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 ${className}`}
        >
          <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-emerald-500" />
          Đã chấp nhận
        </span>
      );
    case 'REJECTED':
      return (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200 ${className}`}
        >
          <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-red-500" />
          Người bán từ chối
        </span>
      );
    case 'CANCELLED':
      return (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200 ${className}`}
        >
          <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-slate-400" />
          Người mua đã hủy
        </span>
      );
    case 'EXPIRED':
      return (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-300 ${className}`}
        >
          <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-gray-400" />
          Đã quá hạn (48h)
        </span>
      );
    default:
      return (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 ${className}`}
        >
          {displayStatus}
        </span>
      );
  }
};
