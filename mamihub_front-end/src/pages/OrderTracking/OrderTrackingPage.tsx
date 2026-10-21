import { ReportButton } from '../../components/common/ReportButton';
import { Link, useParams } from 'react-router';
import {
  Package,
  Clock,
  Truck,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Store,
  Calendar,
  CreditCard,
  Layers,
} from 'lucide-react';
import { useDemo } from '../../context/DemoContext';
import { Button } from '../../components/ui/button';
import { Skeleton } from '../../components/ui/skeleton';
import { AddressCard } from '../../components/address/AddressCard';
import { OrderStatusBadge } from '../../components/common/OrderStatusBadge';
import { OrderTotalsSummary } from '../../components/common/OrderTotalsSummary';
import { EmptyState } from '../../components/common/EmptyState';
import { formatCurrency } from '../../utils/formatCurrency';
import { orderFulfillments } from '../../lib/orderFulfillments';
import type { OrderStatus } from '../../types/order';

const TIMELINE_STEPS = [
  {
    status: 'PROCESSING' as const,
    label: 'Chờ người bán xác nhận',
    desc: 'Hàng đã được giữ, chờ xác nhận',
    Icon: Clock,
  },
  {
    status: 'PREPARING' as const,
    label: 'Đang chuẩn bị hàng',
    desc: 'Người bán đang đóng gói, chuẩn bị gửi',
    Icon: Package,
  },
  {
    status: 'SHIPPING' as const,
    label: 'Đang giao hàng',
    desc: 'Hàng đang trên đường giao',
    Icon: Truck,
  },
  {
    status: 'DELIVERED' as const,
    label: 'Đã nhận hàng',
    desc: 'Đã nhận và kiểm tra',
    Icon: CheckCircle2,
  },
];

const STATUS_PROGRESS: Record<OrderStatus, number> = {
  PROCESSING: 0,
  PREPARING: 1,
  SHIPPING: 2,
  DELIVERED: 3,
  PARTIALLY_COMPLETED: 3,
  RETURN_REQUESTED: -1,
  CANCELLED: -2,
};

function GroupTimeline({ status }: { status: OrderStatus }) {
  if (status === 'CANCELLED') {
    return (
      <div
        role="status"
        aria-label="Nhóm hàng đã bị hủy"
        className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-4"
      >
        <AlertCircle className="size-5 shrink-0 text-rose-600 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-rose-900">Đơn hàng / nhóm hàng đã bị hủy</p>
          <p className="mt-0.5 text-sm text-rose-700">
            Nhóm hàng này đã được hủy thành công và không cần thanh toán thêm.
          </p>
        </div>
      </div>
    );
  }

  if (status === 'RETURN_REQUESTED') {
    return (
      <div
        role="status"
        aria-label="Chờ người bán nhận lại hàng"
        className="flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50/70 p-4"
      >
        <RotateCcw className="size-5 shrink-0 text-orange-600 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-orange-900">Yêu cầu trả hàng đã được ghi nhận</p>
          <p className="mt-0.5 text-sm text-orange-800">
            Đã ghi nhận từ chối nhận. Hàng chỉ được hoàn kho khi người bán xác nhận đã nhận lại và kiểm tra.
          </p>
        </div>
      </div>
    );
  }

  const currentIndex = STATUS_PROGRESS[status] ?? 0;

  return (
    <div className="rounded-xl border border-border/80 bg-surface-container-low/40 p-4 md:p-5">
      {/* Mobile vertical timeline */}
      <div className="space-y-4 md:hidden">
        {TIMELINE_STEPS.map((step, idx) => {
          const isCompleted = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          return (
            <div key={step.status} className="relative flex items-start gap-3">
              {idx < TIMELINE_STEPS.length - 1 && (
                <div
                  className={`absolute left-4 top-8 bottom-[-16px] w-0.5 -translate-x-1/2 transition-colors ${
                    idx < currentIndex ? 'bg-primary' : 'bg-slate-200'
                  }`}
                  aria-hidden="true"
                />
              )}
              <div
                className={`relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border transition-all ${
                  isCompleted
                    ? 'border-primary bg-primary text-white shadow-2xs'
                    : isCurrent
                    ? 'border-primary bg-primary text-white ring-4 ring-[#fbd8e0] shadow-xs'
                    : 'border-slate-200 bg-white text-slate-400'
                }`}
                aria-hidden="true"
              >
                {isCompleted ? <CheckCircle2 size={16} /> : <step.Icon size={16} />}
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                <p
                  className={`text-sm font-semibold ${
                    isCurrent
                      ? 'text-primary'
                      : isCompleted
                      ? 'text-foreground'
                      : 'text-secondary'
                  }`}
                >
                  {step.label}
                </p>
                <p className="mt-0.5 text-xs text-secondary leading-snug">{step.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop horizontal stepper */}
      <div className="hidden md:block">
        <div className="relative grid grid-cols-4">
          <div className="absolute left-[12.5%] right-[12.5%] top-4 -z-0 h-0.5 bg-slate-200" aria-hidden="true">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.max(0, (currentIndex / 3) * 100))}%`,
              }}
            />
          </div>
          {TIMELINE_STEPS.map((step, idx) => {
            const isCompleted = idx < currentIndex;
            const isCurrent = idx === currentIndex;
            return (
              <div
                key={step.status}
                className="relative z-10 flex flex-col items-center px-2 text-center"
              >
                <div
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full border transition-all ${
                    isCompleted
                      ? 'border-primary bg-primary text-white shadow-2xs'
                      : isCurrent
                      ? 'border-primary bg-primary text-white ring-4 ring-[#fbd8e0] shadow-xs'
                      : 'border-slate-200 bg-white text-slate-400'
                  }`}
                  aria-hidden="true"
                >
                  {isCompleted ? <CheckCircle2 size={16} /> : <step.Icon size={16} />}
                </div>
                <p
                  className={`mt-2.5 text-xs font-semibold ${
                    isCurrent
                      ? 'text-primary'
                      : isCompleted
                      ? 'text-foreground'
                      : 'text-secondary'
                  }`}
                >
                  {step.label}
                </p>
                <p className="mt-0.5 text-[11px] text-secondary leading-tight line-clamp-2 max-w-[140px]">
                  {step.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function OrderTrackingSkeleton() {
  return (
    <main className="pt-28 pb-16">
      <div className="mx-auto max-w-[1320px] space-y-6 px-4 py-6 md:px-6 md:py-8">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-24 rounded" />
          <span className="text-secondary">/</span>
          <Skeleton className="h-4 w-40 rounded" />
        </div>
        <div className="rounded-3xl border border-secondary-container bg-surface-container-low p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="space-y-2">
              <Skeleton className="h-8 w-64 rounded-lg" />
              <Skeleton className="h-4 w-80 rounded" />
            </div>
            <Skeleton className="h-7 w-36 rounded-full" />
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-6 lg:col-span-8">
            <div className="space-y-3">
              <Skeleton className="h-6 w-36 rounded" />
              <div className="rounded-2xl border border-border bg-white p-5">
                <Skeleton className="h-5 w-48 mb-2 rounded" />
                <Skeleton className="h-4 w-64 rounded" />
              </div>
            </div>
            <div className="rounded-2xl border border-border bg-white p-5 space-y-4">
              <Skeleton className="h-6 w-44 rounded" />
              <div className="rounded-xl border border-border p-4 space-y-3">
                <Skeleton className="h-5 w-52 rounded" />
                <Skeleton className="h-24 w-full rounded" />
                <Skeleton className="h-4 w-32 rounded" />
              </div>
            </div>
          </div>
          <aside className="min-w-0 space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-border bg-white p-6 space-y-4">
              <Skeleton className="h-6 w-40 rounded" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-full rounded" />
                <Skeleton className="h-4 w-full rounded" />
                <Skeleton className="h-5 w-full rounded" />
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

export function OrderTrackingPage() {
  const { state, user, cancelOrder, pending, loading } = useDemo();
  const { id } = useParams();

  if (loading) {
    return <OrderTrackingSkeleton />;
  }

  const order = state.orders.find(item => item.id === id && item.userId === user?.id);

  if (!order) {
    return (
      <main className="pt-36 px-4 pb-16">
        <div className="mx-auto max-w-[1320px]">
          <EmptyState
            title="Không tìm thấy đơn hàng của bạn"
            description="Kiểm tra lại đường dẫn hoặc mở danh sách đơn đã mua."
          >
            <Button asChild variant="outline">
              <Link to="/profile?tab=bought">Xem đơn đã mua</Link>
            </Button>
          </EmptyState>
        </div>
      </main>
    );
  }

  const fulfillments = orderFulfillments(order);
  const isMultiSeller = fulfillments.length > 1;

  return (
    <main className="pt-28 pb-16">
      <div className="mx-auto max-w-[1320px] space-y-6 px-4 py-6 md:px-6 md:py-8">
        {/* Breadcrumb navigation */}
        <nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-2 text-sm text-secondary">
          <Link to="/profile?tab=bought" className="font-medium text-primary hover:underline">
            Đơn đã mua
          </Link>
          <span>/</span>
          <span className="break-all text-foreground">{order.id}</span>
        </nav>

        {/* Order Header Card */}
        <section className="flex flex-col justify-between gap-4 rounded-3xl border border-secondary-container bg-surface-container-low p-6 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl text-foreground">
                Chi tiết đơn hàng
              </h1>
              {isMultiSeller && (
                <span className="inline-flex items-center gap-1 rounded-full bg-secondary-container px-2.5 py-0.5 text-xs font-semibold text-primary">
                  <Layers size={13} />
                  {fulfillments.length} nhóm người bán
                </span>
              )}
            </div>
            <p className="text-sm text-secondary flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <Calendar size={14} className="text-secondary/70" />
                Đặt ngày {new Date(order.createdAt).toLocaleString('vi-VN')}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <CreditCard size={14} className="text-secondary/70" />
                {order.paymentMethod === 'COD'
                  ? 'Thanh toán khi nhận hàng'
                  : order.paymentMethod === 'ESCROW_QR'
                  ? 'Chuyển khoản QR Escrow'
                  : order.paymentMethod}
              </span>
            </p>
          </div>
          <OrderStatusBadge status={order.status} />
        </section>

        {/* Main Content Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-6 lg:col-span-8">
            {/* Shipping Address */}
            {order.address && (
              <section className="space-y-3">
                <h2 className="text-lg font-semibold text-foreground">Địa chỉ nhận hàng</h2>
                <AddressCard address={order.address} />
              </section>
            )}

            {/* Products overview */}
            <section className="rounded-2xl border border-border bg-white p-5 md:p-6 shadow-2xs">
              <h2 className="mb-5 flex items-center gap-2 text-lg font-semibold text-foreground">
                <Package size={20} className="text-primary" />
                Sản phẩm trong đơn
              </h2>
              <div className="divide-y divide-border">
                {order.items.map(item => (
                  <div key={item.productId} className="flex items-start gap-4 py-3.5 first:pt-0 last:pb-0">
                    {item.image ? (
                      <img
                        className="size-20 shrink-0 rounded-xl object-cover border border-border"
                        src={item.image}
                        alt={item.productName ?? item.productId}
                      />
                    ) : (
                      <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-surface-container-low border border-border text-secondary/60">
                        <Package size={28} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground line-clamp-2">
                        {item.productName ?? item.productId}
                      </p>
                      <p className="mt-1.5 text-sm text-secondary">
                        {item.quantity} × {formatCurrency(item.unitPrice)}
                      </p>
                      <p className="mt-1 font-medium text-primary">
                        {formatCurrency(item.quantity * item.unitPrice)}
                      </p>
                      <div className="mt-2"><ReportButton productId={item.productId} /></div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Per-Seller Timeline and Fulfillment groups */}
            <section className="space-y-4 rounded-2xl border border-border bg-white p-5 md:p-6 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Tiến trình theo người bán</h2>
                  <p className="mt-0.5 text-xs text-secondary">
                    Theo dõi trạng thái đóng gói, vận chuyển và đối chiếu COD riêng biệt cho từng người bán.
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                {fulfillments.map((group, index) => {
                  const seller = state.users.find(person => person.id === group.sellerId);
                  const sellerDisplayName = seller?.name ?? (group.sellerId ? `Người bán ${group.sellerId}` : `Nhóm hàng ${index + 1}`);
                  const groupItems = order.items.filter(item => group.productIds.includes(item.productId));

                  return (
                    <article
                      key={group.sellerId || `group-${index}`}
                      className="space-y-4 rounded-xl border border-border p-4 md:p-5 transition-all hover:border-secondary-container"
                    >
                      {/* Seller group header */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary-container text-primary">
                            <Store size={18} />
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-semibold text-foreground truncate">
                              {sellerDisplayName}
                            </h3>
                            <p className="text-xs text-secondary">
                              {groupItems.length} sản phẩm
                            </p>
                          </div>
                        </div>
                        <OrderStatusBadge status={group.status} />
                      </div>

                      {/* Visual Timeline for this seller group */}
                      <GroupTimeline status={group.status} />

                      {/* Product names summary for this seller */}
                      <div className="rounded-lg bg-surface-container-low/50 p-3 text-sm">
                        <p className="text-xs font-semibold text-secondary uppercase tracking-wider mb-1">
                          Sản phẩm trong nhóm này:
                        </p>
                        <p className="text-sm text-secondary font-medium">
                          {groupItems.map(item => item.productName ?? item.productId).join(', ')}
                        </p>
                      </div>

                      {/* Group payment and COD breakdown */}
                      <p className="text-sm text-foreground">
                        Thanh toán COD cho nhóm hàng: <strong>{formatCurrency(group.total)}</strong>
                        {group.status === 'CANCELLED' && ' · Đã hủy, không cần thanh toán'}
                      </p>

                      {/* Status-specific informative messages & actions */}
                      {group.status === 'PROCESSING' && (
                        <p className="text-sm text-secondary leading-relaxed">
                          Hàng đã được giữ cho đơn của bạn. Chờ người bán xác nhận và chuẩn bị hàng.
                        </p>
                      )}

                      {group.status === 'PROCESSING' && cancelOrder && (
                        <div>
                          <Button
                            variant="outline"
                            disabled={pending}
                            onClick={() => cancelOrder(order.id, group.sellerId || undefined)}
                            className="rounded-xl border-rose-200 text-rose-700 hover:bg-rose-50"
                          >
                            Hủy nhóm hàng
                          </Button>
                        </div>
                      )}

                      {group.status === 'SHIPPING' && !group.inspection && (
                        <div>
                          <Button
                            asChild
                            variant="outline"
                            className="h-auto min-h-11 whitespace-normal rounded-xl border-primary text-primary hover:bg-secondary-container/40"
                          >
                            <Link
                              to={`/orders/${order.id}/inspection${
                                group.sellerId ? `?seller=${encodeURIComponent(group.sellerId)}` : ''
                              }`}
                            >
                              Xác nhận kết quả nhận hàng
                            </Link>
                          </Button>
                        </div>
                      )}

                      {group.status === 'RETURN_REQUESTED' && (
                        <p role="status" className="text-sm text-secondary leading-relaxed">
                          Đã ghi nhận từ chối nhận. Hàng chỉ được hoàn kho khi người bán xác nhận đã nhận lại và kiểm tra.
                        </p>
                      )}

                      {group.status === 'DELIVERED' && (
                        <p className="text-sm text-secondary leading-relaxed">
                          Bạn đã xác nhận nhận hàng. Nhóm hàng đã hoàn tất.
                        </p>
                      )}

                      {group.status === 'PREPARING' && (
                        <p className="text-sm text-secondary leading-relaxed">
                          Người bán đang đóng gói sản phẩm. Đơn sẽ sớm được bàn giao cho đơn vị vận chuyển.
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Sidebar: Totals Summary */}
          <aside className="min-w-0 space-y-4 lg:col-span-4">
            <OrderTotalsSummary totals={order.totals} />

            {order.payableTotal !== undefined && order.payableTotal !== order.totals.total && (
              <p className="rounded-xl border border-border bg-white p-4 text-sm leading-relaxed text-secondary shadow-2xs">
                Giá trị các nhóm hàng còn hiệu lực: <strong className="text-foreground">{formatCurrency(order.payableTotal)}</strong>. Tổng ban đầu được giữ để đối chiếu.
              </p>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
