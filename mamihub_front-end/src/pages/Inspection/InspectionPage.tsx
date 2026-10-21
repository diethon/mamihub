import { Link, useParams, useSearchParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  PackageCheck,
  Headphones,
} from 'lucide-react';
import { useDemo } from '../../context/DemoContext';
import { Button } from '../../components/ui/button';
import { OrderStatusBadge } from '../../components/common/OrderStatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { orderFulfillments } from '../../lib/orderFulfillments';
import { marketplace } from '../../api/marketplace.api';
import { ApiError } from '../../api/client';

export function InspectionPage() {
  const { state, user, mode, inspect: demoInspect } = useDemo();
  const { id } = useParams();
  const [params] = useSearchParams();
  const queryClient = useQueryClient();

  const order = state.orders.find(item => item.id === id && item.userId === user?.id);
  const groups = order
    ? orderFulfillments(order).filter(group => !params.get('seller') || group.sellerId === params.get('seller'))
    : [];

  const inspectMutation = useMutation({
    mutationFn: async ({
      orderId,
      accepted,
      sellerId,
    }: {
      orderId: string;
      accepted: boolean;
      sellerId?: string;
    }) => {
      if (mode === 'demo') {
        demoInspect(orderId, accepted, sellerId);
        return;
      }
      return await marketplace.inspectOrder(orderId, accepted, sellerId);
    },
    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['order'] }),
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
        queryClient.invalidateQueries({ queryKey: ['seller-orders'] }),
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ queryKey: ['product'] }),
        queryClient.invalidateQueries({ queryKey: ['own-products'] }),
      ]);

      if (variables.accepted) {
        toast.success('Đã xác nhận nhận hàng thành công.');
      } else {
        toast.success('Đã ghi nhận từ chối nhận hàng. Kiện hàng sẽ được hoàn trả về người bán.');
      }
    },
    onError: async (error: unknown) => {
      const isConflict =
        (error instanceof ApiError && error.status === 409) ||
        (typeof error === 'object' && error !== null && 'status' in error && (error as { status: unknown }).status === 409);

      if (isConflict) {
        toast.error('Trạng thái đơn hàng đã thay đổi trên hệ thống. Đang làm mới dữ liệu...');
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['order'] }),
          queryClient.invalidateQueries({ queryKey: ['orders'] }),
        ]);
        return;
      }

      const message = error instanceof Error ? error.message : 'Không thể cập nhật kết quả nhận hàng. Vui lòng thử lại.';
      toast.error(message);
    },
  });

  return (
    <main className="pt-28 px-4 md:px-6 pb-16">
      <div className="mx-auto max-w-3xl space-y-6 py-6 md:py-8">
        <Link
          to={order ? `/orders/${order.id}` : '/profile?tab=bought'}
          className="text-sm font-medium text-primary hover:underline"
        >
          ← Quay lại đơn hàng
        </Link>

        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold">Xác nhận nhận hàng</h1>
          <p className="mt-1 text-sm text-secondary">
            Kiểm tra và xác nhận thực nhận kiện hàng giữa bạn và người bán.
          </p>
        </div>

        {order && groups.length ? (
          groups.map((group, index) => {
            const sellerName = state.users.find(person => person.id === group.sellerId)?.name;
            const groupTitle = sellerName ?? `Nhóm hàng ${index + 1}`;
            const groupItems = order.items.filter(item => group.productIds.includes(item.productId));
            const itemsSummary = groupItems
              .map(item => item.productName ?? item.productId)
              .join(', ');

            // Nút 'Đã nhận hàng' chỉ hiển thị và enable khi nhóm hàng ở trạng thái SHIPPING và chưa được inspect
            const canInspect = group.status === 'SHIPPING' && !group.inspection;

            return (
              <section
                key={group.sellerId || `group-${index}`}
                className="space-y-5 rounded-2xl border border-border bg-white p-5 md:p-8 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <PackageCheck size={28} className="text-primary" />
                    <h2 className="text-lg font-semibold">{groupTitle}</h2>
                  </div>
                  <OrderStatusBadge status={group.status} />
                </div>

                <div className="rounded-xl bg-surface-container-low p-4 text-sm">
                  <div className="text-xs font-medium text-secondary mb-1">Danh sách sản phẩm trong nhóm:</div>
                  <p className="text-foreground font-medium">{itemsSummary || 'Chi tiết trong đơn hàng'}</p>
                </div>

                {/* Banner trạng thái hiện tại */}
                <p role="status" className="rounded-xl p-4 text-sm border bg-surface-container-low font-medium">
                  {group.inspection === 'ACCEPTED'
                    ? 'Đã xác nhận nhận hàng.'
                    : group.inspection === 'REJECTED'
                    ? 'Đã ghi nhận từ chối nhận hàng. Chờ người bán nhận lại và kiểm tra hàng.'
                    : group.status === 'SHIPPING'
                    ? 'Chỉ xác nhận sau khi bạn đã nhận và kiểm tra hàng.'
                    : 'Chưa thể xác nhận nhận hàng. Người bán cần xác nhận và gửi hàng trước.'}
                </p>

                {/* Nút hành động */}
                <div className="flex flex-wrap gap-3 pt-1">
                  <Button
                    type="button"
                    disabled={!canInspect || inspectMutation.isPending || Boolean(group.inspection)}
                    onClick={() => {
                      inspectMutation.mutate({
                        orderId: order.id,
                        accepted: true,
                        sellerId: group.sellerId || undefined,
                      });
                    }}
                  >
                    Đã nhận hàng
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!canInspect || inspectMutation.isPending || Boolean(group.inspection)}
                    onClick={() => {
                      inspectMutation.mutate({
                        orderId: order.id,
                        accepted: false,
                        sellerId: group.sellerId || undefined,
                      });
                    }}
                  >
                    Từ chối nhận
                  </Button>
                </div>

                <p className="border-t border-border pt-4 text-xs leading-5 text-secondary">
                  * Kết quả được lưu cho nhóm hàng này. Xác nhận nhận hàng là bước đối soát thực nhận giữa Người mua và Người bán; không phải biên lai thanh toán COD tự động, không giả định đơn đã thanh toán và không thực hiện giải ngân hay hoàn tiền tự động.
                </p>
              </section>
            );
          })
        ) : (
          <EmptyState
            title="Không tìm thấy nhóm hàng của bạn"
            description="Mở đơn đã mua để xác nhận kết quả nhận hàng."
          />
        )}

        {/* Hướng dẫn hỗ trợ nếu gặp sự cố */}
        <div className="rounded-2xl border border-border bg-white p-5 md:p-6 space-y-3 shadow-xs">
          <div className="flex items-center gap-2.5 font-semibold text-foreground">
            <Headphones className="h-5 w-5 text-primary" />
            <span>Hướng dẫn xử lý sự cố & Liên hệ hỗ trợ</span>
          </div>
          <p className="text-xs md:text-sm text-secondary leading-relaxed">
            Nếu kiện hàng gặp sự cố (giao sai sản phẩm, bể vỡ do vận chuyển hoặc người bán không phản hồi giải quyết), bạn có thể chọn <strong>Từ chối nhận</strong> hoặc liên hệ ngay Trung tâm Chăm sóc Khách hàng MamiHub để được can thiệp:
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs md:text-sm pt-1">
            <div className="rounded-lg bg-surface-container-low px-3 py-2 border border-border">
              <span className="text-secondary">Hotline: </span>
              <strong className="text-primary font-bold">1900 6868</strong> (8:00 - 21:00)
            </div>
            <div className="rounded-lg bg-surface-container-low px-3 py-2 border border-border">
              <span className="text-secondary">Email: </span>
              <strong className="text-foreground font-semibold">support@mamihub.vn</strong>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
