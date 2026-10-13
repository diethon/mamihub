import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { SellerOrderAction } from '../../../types/order';
import { Truck } from 'lucide-react';
import { marketplace } from '../../../api/marketplace.api';
import type { SellerOrderDetail } from '../../../api/marketplace.api';
import { useDemo } from '../../../context/DemoContext';
import { formatCurrency } from '../../../utils/formatCurrency';
import { Button } from '../../../components/ui/button';
import { EmptyState } from '../../../components/common/EmptyState';
import { OrderStatusBadge } from '../../../components/common/OrderStatusBadge';

function LegacyDeliveryDetail({ id, disabled }: { id: string; disabled: boolean }) {
  const [detail, setDetail] = useState<SellerOrderDetail>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  async function load() {
    setLoading(true); setError(false); setDetail(undefined);
    try { const value = await marketplace.sellerOrder(id); if (mounted.current) setDetail(value); }
    catch { if (mounted.current) setError(true); }
    finally { if (mounted.current) setLoading(false); }
  }
  return <section className="space-y-3" aria-label="Giao nhận đơn bán">
    <Button variant="outline" disabled={disabled || loading} onClick={() => { void load(); }}>Xem thông tin giao nhận</Button>
    {loading && <p role="status" className="text-sm text-secondary">Đang tải thông tin giao nhận…</p>}
    {error && <p role="alert" className="text-sm text-destructive">Không thể tải thông tin giao nhận. Vui lòng thử lại.</p>}
    {detail?.delivery.available === false && <p role="status" className="text-sm text-secondary">Thông tin giao nhận không khả dụng ở trạng thái hiện tại.</p>}
    {detail?.delivery.available && <div className="space-y-2 rounded-xl border border-border p-4 text-sm">
      <p className="font-semibold">{detail.delivery.address.recipientName}</p>
      <p>{detail.delivery.address.phone}</p><p className="break-words">{detail.delivery.address.address}</p>
      {detail.delivery.address.instructions && <p className="break-words">Ghi chú: {detail.delivery.address.instructions}</p>}
      <Button variant="ghost" size="sm" onClick={() => setDetail(undefined)}>Ẩn thông tin giao nhận</Button>
    </div>}
  </section>;
}

export function SellerOrders() {
  const { user } = useDemo();
  const [page, setPage] = useState(1);
  const [deliveryEpoch, setDeliveryEpoch] = useState(0);
  const queryClient = useQueryClient();
  const action = useMutation({ mutationFn: ({ id, action }: { id: string; action: SellerOrderAction }) => marketplace.sellerOrderAction(id, action),
    onMutate: () => setDeliveryEpoch(value => value + 1),
    onSuccess: async () => { await Promise.all(['seller-orders', 'order', 'orders', 'own-products', 'products', 'product', 'favorites', 'cart'].map(key => queryClient.invalidateQueries({ queryKey: [key] }))); toast.success('Đã cập nhật nhóm hàng.'); },
    onError: (error: Error) => { toast.error(error.message); void queryClient.invalidateQueries({ queryKey: ['seller-orders'] }); } });
  const orders = useQuery({ queryKey: ['seller-orders', user?.id, page], queryFn: () => marketplace.sellerOrders(page), enabled: Boolean(user) });
  if (orders.isPending) return <p role="status" className="rounded-2xl bg-white p-6">Đang tải đơn bán…</p>;
  if (orders.isError) return <div role="alert" className="rounded-2xl border border-border bg-white p-6"><p>{orders.error.message}</p><Button variant="outline" className="mt-3" onClick={() => void orders.refetch()}>Thử lại</Button></div>;
  return <div className="space-y-5"><div><h1 className="font-display text-3xl font-bold">Đơn đang bán</h1><p className="mt-1 text-sm text-secondary">Thông tin sản phẩm và người nhận trong các đơn bán của bạn.</p></div>
    {!orders.data.items.length && <EmptyState icon={Truck} title="Bạn chưa có đơn bán" description="Các đơn hàng từ sản phẩm của bạn sẽ xuất hiện tại đây." />}
    {orders.data.items.map(order => <article key={order.id} className="overflow-hidden rounded-2xl border border-border bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5"><div className="min-w-0"><h2 className="break-all text-sm font-semibold">Đơn {order.id}</h2><p className="mt-1 text-xs text-secondary">{new Date(order.createdAt).toLocaleDateString('vi-VN')}</p></div><OrderStatusBadge status={order.status} /></div>
      <div className="space-y-4 p-5">{order.items.map(item => <div key={item.productId} className="flex items-center gap-3">{item.image && <img src={item.image} alt="" className="size-14 rounded-xl object-cover" />}<div className="min-w-0 flex-1"><p className="font-medium">{item.productName}</p><p className="mt-1 text-sm text-secondary">{item.quantity} × {formatCurrency(item.unitPrice)}</p></div></div>)}{['PREPARING', 'SHIPPING'].includes(order.status) ? <LegacyDeliveryDetail key={`${user?.id}:${order.id}:${order.status}:${deliveryEpoch}`} id={order.id} disabled={action.isPending} /> : <p className="text-sm text-secondary">Thông tin giao nhận chỉ hiển thị khi đang chuẩn bị hoặc giao hàng.</p>}</div>
      <div className="space-y-3 border-t border-border p-5">
        {order.total !== undefined && <p className="text-sm">Thu COD cho nhóm hàng: <strong>{formatCurrency(order.total)}</strong>{order.status === 'CANCELLED' && ' · Đã hủy'}</p>}
        <div className="flex flex-wrap gap-3">
          {order.status === 'PROCESSING' && <Button disabled={action.isPending} onClick={() => action.mutate({ id: order.id, action: 'ACCEPT' })}>Xác nhận đơn</Button>}
          {['PROCESSING', 'PREPARING'].includes(order.status) && <Button variant="outline" disabled={action.isPending} onClick={() => action.mutate({ id: order.id, action: 'REJECT' })}>Từ chối và hoàn kho</Button>}
          {order.status === 'PREPARING' && <Button disabled={action.isPending} onClick={() => action.mutate({ id: order.id, action: 'SHIP' })}>Đã gửi hàng</Button>}
          {order.status === 'RETURN_REQUESTED' && <Button disabled={action.isPending} onClick={() => action.mutate({ id: order.id, action: 'RECEIVE_RETURN' })}>Đã nhận lại và kiểm tra hàng · Hoàn kho</Button>}
        </div>
        {order.status === 'RETURN_REQUESTED' && <p className="text-sm text-secondary">Chỉ xác nhận hoàn kho sau khi hàng đã quay lại và có thể tiếp tục bán.</p>}
        {order.status === 'SHIPPING' && <p className="text-sm text-secondary">Chờ người mua nhận và kiểm tra hàng.</p>}
      </div>
    </article>)}
    {orders.data.total > 0 && <nav aria-label="Phân trang đơn bán" className="flex items-center justify-center gap-4"><Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Trang trước</Button><span className="text-sm text-secondary">{page} / {Math.max(1, Math.ceil(orders.data.total / orders.data.limit))}</span><Button variant="outline" disabled={page * orders.data.limit >= orders.data.total} onClick={() => setPage(page + 1)}>Trang sau</Button></nav>}
  </div>;
}
