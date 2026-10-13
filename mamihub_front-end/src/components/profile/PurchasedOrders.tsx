import { useState } from 'react';
import { Link } from 'react-router';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import type { Order } from '../../types';
import { Button } from '../ui/button';
import { EmptyState } from '../common/EmptyState';
import { OrderStatusBadge } from '../common/OrderStatusBadge';
import { formatCurrency } from '../../utils/formatCurrency';

export function PurchasedOrders({ orders }: { orders: Order[] }) {
  const [filter, setFilter] = useState<Order['status'] | 'ALL'>('ALL');
  const visible = orders.filter(order => filter === 'ALL' || order.status === filter);
  return <div className="space-y-5"><div><h1 className="font-display text-3xl font-bold">Đơn đã mua</h1><p className="mt-1 text-sm text-secondary">Theo dõi những đơn hàng của bạn trên Mamihub.</p></div>
    <nav aria-label="Lọc đơn đã mua" className="flex gap-2 overflow-x-auto rounded-2xl border border-border bg-white p-2">{([{ value: 'ALL', label: 'Tất cả' }, { value: 'PROCESSING', label: 'Chờ xác nhận' }, { value: 'PREPARING', label: 'Chuẩn bị hàng' }, { value: 'SHIPPING', label: 'Đang giao' }, { value: 'RETURN_REQUESTED', label: 'Chờ nhận lại' }, { value: 'DELIVERED', label: 'Đã nhận hàng' }, { value: 'PARTIALLY_COMPLETED', label: 'Hoàn tất một phần' }, { value: 'CANCELLED', label: 'Đã hủy' }] as const).map(item => <Button key={item.value} variant="ghost" aria-pressed={filter === item.value} className={`rounded-xl ${filter === item.value ? 'bg-surface-container-low text-primary' : 'text-secondary'}`} onClick={() => setFilter(item.value)}>{item.label}</Button>)}</nav>
    {!visible.length && <EmptyState icon={ShoppingBag} title="Chưa có đơn hàng trong nhóm này" description="Khám phá những món đồ phù hợp cho mẹ và bé trên Mamihub."><Button asChild className="rounded-xl"><Link to="/products">Khám phá sản phẩm</Link></Button></EmptyState>}
    {visible.map(order => <article key={order.id} className="overflow-hidden rounded-2xl border border-border bg-white"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5"><div className="min-w-0"><Link to={`/orders/${order.id}`} className="block break-all text-sm font-semibold">{order.id}</Link><p className="mt-1 text-xs text-secondary">{new Date(order.createdAt).toLocaleDateString('vi-VN')}</p></div><OrderStatusBadge status={order.status} /></div><div className="space-y-3 p-5">{order.items.map(item => <div key={item.productId} className="flex items-center gap-3">{item.image && <img src={item.image} alt="" className="size-14 rounded-xl object-cover" />}<div className="min-w-0 flex-1"><p className="font-medium">{item.productName ?? item.productId}</p><p className="mt-1 text-sm text-secondary">{item.quantity} × {formatCurrency(item.unitPrice)}</p></div></div>)}</div><div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4"><p className="text-sm text-secondary">Tổng cộng <strong className="ml-2 text-lg text-primary">{formatCurrency(order.totals.total)}</strong></p><Button asChild variant="outline" className="rounded-xl"><Link to={`/orders/${order.id}`}>Xem đơn hàng<ArrowRight size={16} /></Link></Button></div></article>)}
  </div>;
}
