import type { Order } from '../../types';
const states = {
  PROCESSING: { label: 'Chờ người bán xác nhận', color: 'bg-warning/10 text-secondary' },
  PREPARING: { label: 'Đang chuẩn bị hàng', color: 'bg-warning/10 text-secondary' },
  SHIPPING: { label: 'Đang giao hàng', color: 'bg-surface-container-low text-action' },
  RETURN_REQUESTED: { label: 'Chờ người bán nhận lại hàng', color: 'bg-warning/10 text-secondary' },
  PARTIALLY_COMPLETED: { label: 'Hoàn tất một phần', color: 'bg-success/10 text-success' },
  DELIVERED: { label: 'Đã nhận hàng', color: 'bg-success/10 text-success' },
  CANCELLED: { label: 'Đã hủy', color: 'bg-destructive/10 text-destructive' },
};
export function OrderStatusBadge({ status }: { status: Order['status'] }) {
  return <span className={`inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${states[status].color}`}>{states[status].label}</span>;
}
