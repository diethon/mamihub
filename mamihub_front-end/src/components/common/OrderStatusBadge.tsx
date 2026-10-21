import type { OrderStatus } from '../../types/order';

interface OrderStatusBadgeProps {
  status: OrderStatus;
  className?: string;
}

const statusConfig: Record<
  OrderStatus,
  { label: string; containerClass: string; dotClass: string }
> = {
  PROCESSING: {
    label: 'Chờ người bán xác nhận',
    containerClass: 'bg-amber-50 text-amber-800 border-amber-200/80',
    dotClass: 'bg-amber-500',
  },
  PREPARING: {
    label: 'Đang chuẩn bị hàng',
    containerClass: 'bg-pink-50 text-[#c7446b] border-[#fbd8e0]',
    dotClass: 'bg-[#f17899]',
  },
  SHIPPING: {
    label: 'Đang giao hàng',
    containerClass: 'bg-blue-50 text-blue-700 border-blue-200/80',
    dotClass: 'bg-blue-500',
  },
  RETURN_REQUESTED: {
    label: 'Chờ người bán nhận lại hàng',
    containerClass: 'bg-orange-50 text-orange-800 border-orange-200/80',
    dotClass: 'bg-orange-500',
  },
  PARTIALLY_COMPLETED: {
    label: 'Hoàn tất một phần',
    containerClass: 'bg-purple-50 text-purple-700 border-purple-200/80',
    dotClass: 'bg-purple-500',
  },
  DELIVERED: {
    label: 'Đã nhận hàng',
    containerClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    dotClass: 'bg-emerald-500',
  },
  CANCELLED: {
    label: 'Đã hủy',
    containerClass: 'bg-rose-50 text-rose-700 border-rose-200/80',
    dotClass: 'bg-rose-500',
  },
};

export function OrderStatusBadge({ status, className = '' }: OrderStatusBadgeProps) {
  const config = statusConfig[status] ?? {
    label: status,
    containerClass: 'bg-slate-50 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400',
  };

  return (
    <span
      role="status"
      aria-label={`Trạng thái đơn hàng: ${config.label}`}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-normal shadow-2xs transition-colors ${config.containerClass} ${className}`}
    >
      <span className={`size-1.5 shrink-0 rounded-full ${config.dotClass}`} aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}
