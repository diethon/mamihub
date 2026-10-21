import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { adminApi, type AdminOrder } from '../../api/admin.api';
import { orderFulfillments } from '../../lib/orderFulfillments';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../components/ui/dialog';
import { useAdminAction } from './useAdminAction';
import { AdminStatusBadge } from './components/AdminUi';
import { AdminAuditHistory } from './AdminAuditLogs';
import { adminMoney } from './admin.utils';

const schema = z.object({ reason: z.string().trim().min(3, 'Nhập lý do có ít nhất 3 ký tự.').max(1000, 'Lý do tối đa 1000 ký tự.') });

export function AdminOrderCancellation({ order }: { order: AdminOrder }) {
  const [sellerId, setSellerId] = useState<string>();
  const client = useQueryClient();
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { reason: '' } });
  const action = useAdminAction(() => setSellerId(undefined), 'Đã hủy nhóm hàng và hoàn kho.');
  const groups = orderFulfillments(order);
  return <section className="admin-card mt-6 space-y-4 p-5">
    <h2 className="text-lg font-semibold">Xử lý nhóm hàng</h2>
    <p className="text-sm text-secondary">Có thể hủy nhóm hàng chưa bàn giao cho vận chuyển khi cần giải quyết sự cố. Hàng đang giao phải được xử lý theo quy trình nhận hoặc trả hàng.</p>
    {order.payableTotal !== undefined && order.payableTotal !== order.totals.total && <p className="text-sm text-secondary">Giá trị các nhóm hàng còn hiệu lực: <strong className="text-on-surface">{adminMoney(order.payableTotal)}</strong>. Tổng ban đầu được giữ để đối chiếu.</p>}
    {groups.map((group, index) => <div key={group.sellerId} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-4">
      <div className="space-y-2"><p className="text-sm font-medium">Nhóm hàng {index + 1}</p><AdminStatusBadge status={group.status} /></div>
      {group.sellerId && (group.status === 'PROCESSING' || group.status === 'PREPARING') && <Button variant="destructive" disabled={action.isPending} onClick={() => { form.reset(); setSellerId(group.sellerId); }}>Hủy nhóm hàng {index + 1}</Button>}
    </div>)}
    <h3 className="font-semibold">Lịch sử xử lý</h3>
    <AdminAuditHistory targetType="ORDER" targetId={order.id} />
    <Dialog open={sellerId !== undefined} onOpenChange={open => { if (!open && !action.isPending) setSellerId(undefined); }}>
      <DialogContent><DialogHeader><DialogTitle>Hủy nhóm hàng chưa giao?</DialogTitle><DialogDescription>Số lượng được hoàn kho một lần. Các nhóm hàng khác được giữ nguyên. Lý do hủy sẽ được lưu trong nhật ký quản trị.</DialogDescription></DialogHeader>
        <form className="space-y-4" onSubmit={form.handleSubmit(values => { if (sellerId) action.mutate(async () => {
          await adminApi.cancelOrderGroup(order.id, sellerId, values.reason);
          await Promise.all(['order', 'orders', 'seller-orders', 'own-products', 'product', 'cart', 'favorites', 'quote'].map(key => client.invalidateQueries({ queryKey: [key] })));
        }); })}>
          <Label htmlFor="order-cancel-reason">Lý do hủy</Label>
          <Input id="order-cancel-reason" disabled={action.isPending} aria-invalid={Boolean(form.formState.errors.reason)} aria-describedby="order-cancel-reason-error" {...form.register('reason')} />
          <p id="order-cancel-reason-error" role="alert" className="text-sm text-error">{form.formState.errors.reason?.message}</p>
          <div className="flex justify-end gap-3"><Button type="button" variant="outline" disabled={action.isPending} onClick={() => setSellerId(undefined)}>Quay lại</Button><Button type="submit" variant="destructive" disabled={action.isPending}>{action.isPending ? 'Đang hủy...' : 'Xác nhận hủy nhóm hàng'}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  </section>;
}
