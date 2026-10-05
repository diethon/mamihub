import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Truck } from 'lucide-react';
import { marketplace } from '../../../api/marketplace.api';
import { formatCurrency } from '../../../utils/formatCurrency';
import { Button } from '../../../components/ui/button';
import { EmptyState } from '../../../components/common/EmptyState';
import { OrderStatusBadge } from '../../../components/common/OrderStatusBadge';
import { AddressCard } from '../../../components/address/AddressCard';

export function SellerOrders() {
  const [page, setPage] = useState(1);
  const orders = useQuery({ queryKey: ['seller-orders', page], queryFn: () => marketplace.sellerOrders(page) });
  if (orders.isPending) return <p role="status" className="rounded-2xl bg-white p-6">Đang tải đơn bán…</p>;
  if (orders.isError) return <div role="alert" className="rounded-2xl border border-border bg-white p-6"><p>{orders.error.message}</p><Button variant="outline" className="mt-3" onClick={() => void orders.refetch()}>Thử lại</Button></div>;
  return <div className="space-y-5"><div><h1 className="font-display text-3xl font-bold">Đơn đang bán</h1><p className="mt-1 text-sm text-secondary">Thông tin sản phẩm và người nhận trong các đơn bán của bạn.</p></div>
    {!orders.data.items.length && <EmptyState icon={Truck} title="Bạn chưa có đơn bán" description="Các đơn hàng từ sản phẩm của bạn sẽ xuất hiện tại đây." />}
    {orders.data.items.map(order => <article key={order.id} className="overflow-hidden rounded-2xl border border-border bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5"><div className="min-w-0"><h2 className="break-all text-sm font-semibold">Đơn {order.id}</h2><p className="mt-1 text-xs text-secondary">{new Date(order.createdAt).toLocaleDateString('vi-VN')}</p></div><OrderStatusBadge status={order.status} /></div>
      <div className="space-y-4 p-5">{order.items.map(item => <div key={item.productId} className="flex items-center gap-3">{item.image && <img src={item.image} alt="" className="size-14 rounded-xl object-cover" />}<div className="min-w-0 flex-1"><p className="font-medium">{item.productName}</p><p className="mt-1 text-sm text-secondary">{item.quantity} × {formatCurrency(item.unitPrice)}</p></div></div>)}<AddressCard address={order.address} /></div>
    </article>)}
    {orders.data.total > 0 && <nav aria-label="Phân trang đơn bán" className="flex items-center justify-center gap-4"><Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Trang trước</Button><span className="text-sm text-secondary">{page} / {Math.max(1, Math.ceil(orders.data.total / orders.data.limit))}</span><Button variant="outline" disabled={page * orders.data.limit >= orders.data.total} onClick={() => setPage(page + 1)}>Trang sau</Button></nav>}
  </div>;
}