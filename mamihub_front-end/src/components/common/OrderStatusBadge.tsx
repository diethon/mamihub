import type { Order } from '../../types';
const states = {
  PROCESSING: { label: 'Đang xử lý', color: 'bg-warning/10 text-secondary' },
  DELIVERED: { label: 'Đã nhận hàng', color: 'bg-success/10 text-success' },
  CANCELLED: { label: 'Đã hủy', color: 'bg-destructive/10 text-destructive' },
};
export function OrderStatusBadge({ status }: { status: Order['status'] }) {
  return <span className={`inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${states[status].color}`}>{states[status].label}</span>;
}
