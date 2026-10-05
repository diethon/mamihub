import { useDemo } from '../../context/DemoContext';
import { Link, useParams } from 'react-router';
import { PackageCheck } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { OrderStatusBadge } from '../../components/common/OrderStatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
export function InspectionPage() {
  const { state, user, inspect, pending } = useDemo();
  const { id } = useParams();
  const order = state.orders.find(order => order.id === id && order.userId === user?.id);
  return <main className="pt-28 px-4 md:px-6 pb-16"><div className="mx-auto max-w-3xl space-y-6 py-6 md:py-8">
    <Link to={order ? `/orders/${order.id}` : '/profile?tab=bought'} className="text-sm text-primary">← Quay lại đơn hàng</Link>
    <h1 className="font-display text-3xl md:text-4xl font-bold">Xác nhận nhận hàng</h1>
    {order ? <section className="space-y-5 rounded-2xl border border-border bg-white p-5 md:p-8"><div className="flex flex-wrap items-center gap-3"><PackageCheck size={28} className="text-primary" /><OrderStatusBadge status={order.status} /></div><p className="break-all text-sm text-secondary">Đơn hàng {order.id}</p><p role="status">{order.inspection === 'ACCEPTED' ? 'Đã xác nhận nhận hàng.' : order.inspection === 'REJECTED' ? 'Đã ghi nhận từ chối nhận hàng.' : 'Xác nhận sau khi bạn đã nhận và kiểm tra hàng.'}</p><div className="flex flex-wrap gap-3"><Button disabled={pending || Boolean(order.inspection) || order.status !== 'PROCESSING'} onClick={() => inspect(order.id, true)}>Đã nhận hàng</Button><Button variant="outline" disabled={pending || Boolean(order.inspection) || order.status !== 'PROCESSING'} onClick={() => inspect(order.id, false)}>Từ chối nhận</Button></div><p className="border-t border-border pt-4 text-sm leading-6 text-secondary">Kết quả được lưu vào đơn hàng; không thực hiện giải ngân hoặc hoàn tiền tự động.</p></section> : <EmptyState title="Không tìm thấy đơn hàng của bạn" description="Mở đơn đã mua để xác nhận kết quả nhận hàng." />}
  </div></main>;
}