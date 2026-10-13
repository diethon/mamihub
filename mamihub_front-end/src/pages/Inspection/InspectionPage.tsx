import { useDemo } from '../../context/DemoContext';
import { Link, useParams, useSearchParams } from 'react-router';
import { PackageCheck } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { OrderStatusBadge } from '../../components/common/OrderStatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { orderFulfillments } from '../../lib/orderFulfillments';
export function InspectionPage() {
  const { state, user, inspect, pending } = useDemo();
  const { id } = useParams();
  const [params] = useSearchParams();
  const order = state.orders.find(order => order.id === id && order.userId === user?.id);
  const groups = order ? orderFulfillments(order).filter(group => !params.get('seller') || group.sellerId === params.get('seller')) : [];
  return <main className="pt-28 px-4 md:px-6 pb-16"><div className="mx-auto max-w-3xl space-y-6 py-6 md:py-8">
    <Link to={order ? `/orders/${order.id}` : '/profile?tab=bought'} className="text-sm text-primary">← Quay lại đơn hàng</Link>
    <h1 className="font-display text-3xl md:text-4xl font-bold">Xác nhận nhận hàng</h1>
    {order && groups.length ? groups.map((group, index) => <section key={group.sellerId || 'legacy'} className="space-y-5 rounded-2xl border border-border bg-white p-5 md:p-8">
      <div className="flex flex-wrap items-center gap-3"><PackageCheck size={28} className="text-primary" /><OrderStatusBadge status={group.status} /></div>
      <h2 className="font-semibold">{state.users.find(person => person.id === group.sellerId)?.name ?? `Nhóm hàng ${index + 1}`}</h2>
      <p className="text-sm text-secondary">{order.items.filter(item => group.productIds.includes(item.productId)).map(item => item.productName ?? item.productId).join(', ')}</p>
      <p role="status">{group.inspection === 'ACCEPTED' ? 'Đã xác nhận nhận hàng.' : group.inspection === 'REJECTED' ? 'Đã ghi nhận từ chối nhận hàng. Chờ người bán nhận lại và kiểm tra hàng.' : group.status === 'SHIPPING' ? 'Chỉ xác nhận sau khi bạn đã nhận và kiểm tra hàng.' : 'Chưa thể xác nhận nhận hàng. Người bán cần xác nhận và gửi hàng trước.'}</p>
      <div className="flex flex-wrap gap-3"><Button disabled={pending || Boolean(group.inspection) || group.status !== 'SHIPPING'} onClick={() => inspect(order.id, true, group.sellerId || undefined)}>Đã nhận hàng</Button><Button variant="outline" disabled={pending || Boolean(group.inspection) || group.status !== 'SHIPPING'} onClick={() => inspect(order.id, false, group.sellerId || undefined)}>Từ chối nhận</Button></div>
      <p className="border-t border-border pt-4 text-sm leading-6 text-secondary">Kết quả được lưu cho nhóm hàng này; không thực hiện giải ngân hoặc hoàn tiền tự động.</p>
    </section>) : <EmptyState title="Không tìm thấy nhóm hàng của bạn" description="Mở đơn đã mua để xác nhận kết quả nhận hàng." />}
  </div></main>;
}
