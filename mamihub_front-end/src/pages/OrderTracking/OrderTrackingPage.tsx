import { Link, useParams } from 'react-router';
import { Package } from 'lucide-react';
import { useDemo } from '../../context/DemoContext';
import { Button } from '../../components/ui/button';
import { AddressCard } from '../../components/address/AddressCard';
import { OrderStatusBadge } from '../../components/common/OrderStatusBadge';
import { OrderTotalsSummary } from '../../components/common/OrderTotalsSummary';
import { EmptyState } from '../../components/common/EmptyState';
import { formatCurrency } from '../../utils/formatCurrency';
import { orderFulfillments } from '../../lib/orderFulfillments';

export function OrderTrackingPage() {
  const { state, user, cancelOrder, pending } = useDemo();
  const { id } = useParams();
  const order = state.orders.find(order => order.id === id && order.userId === user?.id);
  if (!order) return <main className="pt-36 px-4 pb-16"><div className="mx-auto max-w-[1320px]"><EmptyState title="Không tìm thấy đơn hàng của bạn" description="Kiểm tra lại đường dẫn hoặc mở danh sách đơn đã mua."><Button asChild variant="outline"><Link to="/profile?tab=bought">Xem đơn đã mua</Link></Button></EmptyState></div></main>;
  return <main className="pt-28"><div className="mx-auto max-w-[1320px] space-y-6 px-4 py-6 md:px-6 md:py-8">
    <nav aria-label="Đường dẫn" className="flex flex-wrap gap-2 text-sm text-secondary"><Link to="/profile?tab=bought" className="text-primary">Đơn đã mua</Link><span>/</span><span className="break-all">{order.id}</span></nav>
    <section className="flex flex-col justify-between gap-4 rounded-3xl border border-secondary-container bg-surface-container-low p-6 md:flex-row md:items-center"><div><h1 className="font-display text-3xl md:text-4xl font-bold">Chi tiết đơn hàng</h1><p className="mt-2 text-sm text-secondary">Đặt ngày {new Date(order.createdAt).toLocaleString('vi-VN')} · {order.paymentMethod === 'COD' ? 'Thanh toán khi nhận hàng' : order.paymentMethod}</p></div><OrderStatusBadge status={order.status} /></section>
    <div className="grid gap-6 lg:grid-cols-12"><div className="min-w-0 space-y-6 lg:col-span-8">
      {order.address && <section className="space-y-3"><h2 className="text-lg font-semibold">Địa chỉ nhận hàng</h2><AddressCard address={order.address} /></section>}
      <section className="rounded-2xl border border-border bg-white p-5 md:p-6"><h2 className="mb-5 flex items-center gap-2 text-lg font-semibold"><Package size={20} className="text-primary" />Sản phẩm trong đơn</h2><div className="space-y-4">{order.items.map(item => <div key={item.productId} className="flex items-start gap-4">{item.image && <img className="size-20 shrink-0 rounded-xl object-cover" src={item.image} alt="" />}<div className="min-w-0 flex-1"><p className="font-semibold">{item.productName ?? item.productId}</p><p className="mt-2 text-sm text-secondary">{item.quantity} × {formatCurrency(item.unitPrice)}</p><p className="mt-1 font-medium text-primary">{formatCurrency(item.quantity * item.unitPrice)}</p></div></div>)}</div></section>
      <section className="space-y-4 rounded-2xl border border-border bg-white p-5 md:p-6"><h2 className="text-lg font-semibold">Tiến trình theo người bán</h2>
        {orderFulfillments(order).map((group, index) => <article key={group.sellerId || 'legacy'} className="space-y-3 rounded-xl border border-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-medium">{state.users.find(person => person.id === group.sellerId)?.name ?? `Nhóm hàng ${index + 1}`}</h3><OrderStatusBadge status={group.status} /></div>
          <p className="text-sm text-secondary">{order.items.filter(item => group.productIds.includes(item.productId)).map(item => item.productName ?? item.productId).join(', ')}</p>
          <p className="text-sm">Thanh toán COD cho nhóm hàng: <strong>{formatCurrency(group.total)}</strong>{group.status === 'CANCELLED' && ' · Đã hủy, không cần thanh toán'}</p>
          {group.status === 'PROCESSING' && <p className="text-sm text-secondary">Hàng đã được giữ cho đơn của bạn. Chờ người bán xác nhận và chuẩn bị hàng.</p>}
          {group.status === 'PROCESSING' && cancelOrder && <Button variant="outline" disabled={pending} onClick={() => cancelOrder(order.id, group.sellerId || undefined)}>Hủy nhóm hàng</Button>}
          {group.status === 'SHIPPING' && !group.inspection && <Button asChild variant="outline" className="h-auto min-h-11 whitespace-normal rounded-xl"><Link to={`/orders/${order.id}/inspection${group.sellerId ? `?seller=${encodeURIComponent(group.sellerId)}` : ''}`}>Xác nhận kết quả nhận hàng</Link></Button>}
          {group.status === 'RETURN_REQUESTED' && <p role="status" className="text-sm text-secondary">Đã ghi nhận từ chối nhận. Hàng chỉ được hoàn kho khi người bán xác nhận đã nhận lại và kiểm tra.</p>}
          {group.status === 'DELIVERED' && <p className="text-sm text-secondary">Bạn đã xác nhận nhận hàng. Nhóm hàng đã hoàn tất.</p>}
        </article>)}
      </section>
    </div><aside className="min-w-0 space-y-4 lg:col-span-4"><OrderTotalsSummary totals={order.totals} />{order.payableTotal !== undefined && order.payableTotal !== order.totals.total && <p className="rounded-xl border border-border bg-white p-4 text-sm">Giá trị các nhóm hàng còn hiệu lực: <strong>{formatCurrency(order.payableTotal)}</strong>. Tổng ban đầu được giữ để đối chiếu.</p>}</aside></div>
  </div></main>;
}
