import React from 'react';
import type { DeliveryMethod } from '../types';
import { Truck, MapPin, Handshake } from 'lucide-react';

interface DeliveryMethodBadgeProps {
  method?: DeliveryMethod | null;
  requiresDeliveryAddress?: boolean;
  className?: string;
}

export const DeliveryMethodBadge: React.FC<DeliveryMethodBadgeProps> = ({
  method,
  requiresDeliveryAddress = true,
  className = '',
}) => {
  if (!method) {
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs text-slate-600 bg-slate-100 ${className}`}>
        Chưa có phương thức
      </span>
    );
  }

  if (method === 'SELLER_DELIVERY' && !requiresDeliveryAddress) {
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 ${className}`}>
        <Handshake className="w-3.5 h-3.5 text-emerald-600" />
        Gặp mặt trực tiếp (Khu vực thỏa thuận)
      </span>
    );
  }

  if (method === 'SELLER_DELIVERY') {
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-blue-800 bg-blue-50 border border-blue-200 ${className}`}>
        <MapPin className="w-3.5 h-3.5 text-blue-600" />
        Người bán tự giao tận nơi
      </span>
    );
  }

  // MANUAL_CARRIER
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-purple-800 bg-purple-50 border border-purple-200 ${className}`}>
      <Truck className="w-3.5 h-3.5 text-purple-600" />
      Đơn vị vận chuyển (Bưu cục / Shipper)
    </span>
  );
};
