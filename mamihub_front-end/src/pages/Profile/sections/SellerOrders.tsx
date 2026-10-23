import { LoadingIndicator } from '../../../components/common/LoadingIndicator';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { SellerOrderAction } from '../../../types/order';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Package,
  Search,
  Truck,
} from 'lucide-react';
import { marketplace } from '../../../api/marketplace.api';
import type { SellerOrderDetail } from '../../../api/marketplace.api';
import { useDemo } from '../../../context/DemoContext';
import { formatCurrency } from '../../../utils/formatCurrency';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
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
    {loading && <LoadingIndicator inline label="Đang tải thông tin giao nhận…" className="text-sm text-secondary" />}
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

type TabKey = 'ALL' | 'PROCESSING' | 'PREPARING' | 'SHIPPING' | 'COMPLETED' | 'RETURN_REQUESTED';

interface TabConfig {
  key: TabKey;
  label: string;
}

const BASE_TABS: TabConfig[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'PROCESSING', label: 'Chờ xác nhận' },
  { key: 'PREPARING', label: 'Đang chuẩn bị' },
  { key: 'SHIPPING', label: 'Đang giao' },
  { key: 'COMPLETED', label: 'Đã hoàn tất' },
];

function getEmptyStateInfo(tab: TabKey, hasSearch: boolean) {
  if (hasSearch) {
    return {
      icon: Search,
      title: 'Không tìm thấy đơn bán',
      description: 'Không có đơn hàng nào khớp với từ khóa tìm kiếm của bạn. Hãy thử từ khóa khác.',
    };
  }
  switch (tab) {
    case 'PROCESSING':
      return {
        icon: Clock,
        title: 'Không có đơn chờ xác nhận',
        description: 'Bạn đã xử lý hết các đơn mới. Đơn hàng mới cần xác nhận sẽ xuất hiện tại đây.',
      };
    case 'PREPARING':
      return {
        icon: Package,
        title: 'Không có đơn đang chuẩn bị',
        description: 'Hiện không có đơn hàng nào cần đóng gói hoặc gửi hàng.',
      };
    case 'SHIPPING':
      return {
        icon: Truck,
        title: 'Không có đơn đang giao',
        description: 'Chưa có đơn hàng nào đang trên đường vận chuyển tới người mua.',
      };
    case 'COMPLETED':
      return {
        icon: CheckCircle2,
        title: 'Chưa có đơn đã hoàn tất',
        description: 'Các đơn hàng đã giao thành công hoặc đã hủy sẽ hiển thị ở đây.',
      };
    case 'RETURN_REQUESTED':
      return {
        icon: AlertCircle,
        title: 'Không có yêu cầu trả hàng',
        description: 'Hiện không có đơn hàng nào đang chờ xử lý trả hàng hoặc hoàn kho.',
      };
    case 'ALL':
    default:
      return {
        icon: Truck,
        title: 'Bạn chưa có đơn bán',
        description: 'Các đơn hàng từ sản phẩm của bạn sẽ xuất hiện tại đây.',
      };
  }
}

export function SellerOrders() {
  const { user } = useDemo();
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState<TabKey>('ALL');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'highest' | 'lowest'>('newest');
  const [deliveryEpoch, setDeliveryEpoch] = useState(0);
  const queryClient = useQueryClient();

  const action = useMutation({
    mutationFn: ({ id, action }: { id: string; action: SellerOrderAction }) => marketplace.sellerOrderAction(id, action),
    onMutate: () => setDeliveryEpoch(value => value + 1),
    onSuccess: async () => {
      await Promise.all([
        'seller-orders',
        'order',
        'orders',
        'own-products',
        'products',
        'product',
        'favorites',
        'cart',
      ].map(key => queryClient.invalidateQueries({ queryKey: [key] })));
      toast.success('Đã cập nhật nhóm hàng.');
    },
    onError: (error: Error) => {
      toast.error(error.message);
      void queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
    },
  });

  const orders = useQuery({
    queryKey: ['seller-orders', user?.id, page],
    queryFn: () => marketplace.sellerOrders(page),
    enabled: Boolean(user),
  });

  const rawItems = useMemo(() => orders.data?.items ?? [], [orders.data?.items]);

  const counts = useMemo(() => {
    return {
      ALL: rawItems.length,
      PROCESSING: rawItems.filter(o => o.status === 'PROCESSING').length,
      PREPARING: rawItems.filter(o => o.status === 'PREPARING').length,
      SHIPPING: rawItems.filter(o => o.status === 'SHIPPING').length,
      COMPLETED: rawItems.filter(o => ['DELIVERED', 'CANCELLED', 'PARTIALLY_COMPLETED'].includes(o.status)).length,
      RETURN_REQUESTED: rawItems.filter(o => o.status === 'RETURN_REQUESTED').length,
    };
  }, [rawItems]);

  const tabs: TabConfig[] = useMemo(() => {
    if (counts.RETURN_REQUESTED > 0 || activeTab === 'RETURN_REQUESTED') {
      return [...BASE_TABS, { key: 'RETURN_REQUESTED', label: 'Trả hàng' }];
    }
    return BASE_TABS;
  }, [counts.RETURN_REQUESTED, activeTab]);

  const visibleItems = useMemo(() => {
    let list = rawItems;

    // Filter by tab
    if (activeTab === 'PROCESSING') {
      list = list.filter(o => o.status === 'PROCESSING');
    } else if (activeTab === 'PREPARING') {
      list = list.filter(o => o.status === 'PREPARING');
    } else if (activeTab === 'SHIPPING') {
      list = list.filter(o => o.status === 'SHIPPING');
    } else if (activeTab === 'COMPLETED') {
      list = list.filter(o => ['DELIVERED', 'CANCELLED', 'PARTIALLY_COMPLETED'].includes(o.status));
    } else if (activeTab === 'RETURN_REQUESTED') {
      list = list.filter(o => o.status === 'RETURN_REQUESTED');
    }

    // Filter by search query
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(o =>
        o.id.toLowerCase().includes(q) ||
        o.items.some(item => (item.productName ?? '').toLowerCase().includes(q))
      );
    }

    // Sort items
    return [...list].sort((a, b) => {
      if (sort === 'oldest') {
        return a.createdAt.localeCompare(b.createdAt);
      }
      if (sort === 'highest') {
        const valA = a.total !== undefined ? a.total : a.subtotal;
        const valB = b.total !== undefined ? b.total : b.subtotal;
        return valB - valA;
      }
      if (sort === 'lowest') {
        const valA = a.total !== undefined ? a.total : a.subtotal;
        const valB = b.total !== undefined ? b.total : b.subtotal;
        return valA - valB;
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [rawItems, activeTab, search, sort]);

  if (orders.isPending) {
    return <LoadingIndicator inline label="Đang tải đơn bán…" className="rounded-2xl bg-white p-6" />;
  }

  if (orders.isError) {
    return (
      <div role="alert" className="rounded-2xl border border-border bg-white p-6">
        <p>{orders.error.message}</p>
        <Button variant="outline" className="mt-3" onClick={() => void orders.refetch()}>
          Thử lại
        </Button>
      </div>
    );
  }

  const emptyInfo = getEmptyStateInfo(activeTab, Boolean(search.trim()));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Đơn đang bán</h1>
        <p className="mt-1 text-sm text-secondary">
          Thông tin sản phẩm và người nhận trong các đơn bán của bạn.
        </p>
      </div>

      {/* Tabs */}
      <nav
        aria-label="Phân loại đơn bán"
        className="flex max-w-full gap-1.5 overflow-x-auto rounded-2xl border border-border bg-white p-1.5 sm:gap-2 sm:p-2"
      >
        {tabs.map(tab => {
          const count = counts[tab.key];
          const isActive = activeTab === tab.key;
          return (
            <Button
              key={tab.key}
              variant="ghost"
              aria-pressed={isActive}
              aria-label={tab.label}
              className={`shrink-0 rounded-xl px-3 py-2 text-xs font-medium sm:text-sm transition-colors ${
                isActive
                  ? 'bg-surface-container-low font-semibold text-primary shadow-2xs'
                  : 'text-secondary hover:text-foreground'
              }`}
              onClick={() => {
                setActiveTab(tab.key);
                setPage(1);
              }}
            >
              <span>{tab.label}</span>
              {count > 0 && (
                <span
                  aria-hidden="true"
                  className={`ml-1.5 inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'bg-surface-container text-secondary'
                  }`}
                >
                  {count}
                </span>
              )}
            </Button>
          );
        })}
      </nav>

      {/* Search and Sort Toolbar */}
      {rawItems.length > 0 && (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary pointer-events-none" />
            <Input
              aria-label="Tìm kiếm đơn bán"
              placeholder="Tìm theo mã đơn hoặc tên sản phẩm..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="h-10 rounded-xl bg-white pl-9 text-sm"
            />
          </div>
          <select
            aria-label="Sắp xếp đơn bán"
            className="h-10 rounded-xl border border-border bg-white px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            value={sort}
            onChange={e => setSort(e.target.value as typeof sort)}
          >
            <option value="newest">Mới nhất</option>
            <option value="oldest">Cũ nhất</option>
            <option value="highest">Giá trị cao nhất</option>
            <option value="lowest">Giá trị thấp nhất</option>
          </select>
        </div>
      )}

      {/* Empty State */}
      {!visibleItems.length && (
        <EmptyState
          icon={emptyInfo.icon}
          title={emptyInfo.title}
          description={emptyInfo.description}
        >
          {(activeTab !== 'ALL' || Boolean(search.trim())) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveTab('ALL');
                setSearch('');
              }}
            >
              Xem tất cả đơn
            </Button>
          )}
        </EmptyState>
      )}

      {/* Orders List */}
      {visibleItems.map(order => (
        <article key={order.id} className="overflow-hidden rounded-2xl border border-border bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 sm:p-5">
            <div className="min-w-0">
              <h2 className="break-all text-sm font-semibold">Đơn {order.id}</h2>
              <p className="mt-1 text-xs text-secondary">{new Date(order.createdAt).toLocaleDateString('vi-VN')}</p>
            </div>
            <OrderStatusBadge status={order.status} />
          </div>

          <div className="space-y-4 p-4 sm:p-5">
            {order.items.map(item => (
              <div key={item.productId} className="flex items-center gap-3">
                {item.image && <img src={item.image} alt="" className="size-14 rounded-xl object-cover shrink-0" />}
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm sm:text-base">{item.productName ?? item.productId}</p>
                  <p className="mt-1 text-sm text-secondary">
                    {item.quantity} × {formatCurrency(item.unitPrice)}
                  </p>
                </div>
              </div>
            ))}
            {['PREPARING', 'SHIPPING'].includes(order.status) ? (
              <LegacyDeliveryDetail
                key={`${user?.id}:${order.id}:${order.status}:${deliveryEpoch}`}
                id={order.id}
                disabled={action.isPending}
              />
            ) : (
              <p className="text-sm text-secondary">
                Thông tin giao nhận chỉ hiển thị khi đang chuẩn bị hoặc giao hàng.
              </p>
            )}
          </div>

          <div className="space-y-3 border-t border-border p-4 sm:p-5">
            {order.total !== undefined && (
              <p className="text-sm">
                Thu COD cho nhóm hàng: <strong>{formatCurrency(order.total)}</strong>
                {order.status === 'CANCELLED' && ' · Đã hủy'}
              </p>
            )}
            <div className="flex flex-wrap gap-2.5 sm:gap-3">
              {order.status === 'PROCESSING' && (
                <Button disabled={action.isPending} onClick={() => action.mutate({ id: order.id, action: 'ACCEPT' })}>
                  Xác nhận đơn
                </Button>
              )}
              {['PROCESSING', 'PREPARING'].includes(order.status) && (
                <Button
                  variant="outline"
                  disabled={action.isPending}
                  onClick={() => action.mutate({ id: order.id, action: 'REJECT' })}
                >
                  Từ chối và hoàn kho
                </Button>
              )}
              {order.status === 'PREPARING' && (
                <Button disabled={action.isPending} onClick={() => action.mutate({ id: order.id, action: 'SHIP' })}>
                  Đã gửi hàng
                </Button>
              )}
              {order.status === 'RETURN_REQUESTED' && (
                <Button
                  disabled={action.isPending}
                  onClick={() => action.mutate({ id: order.id, action: 'RECEIVE_RETURN' })}
                >
                  Đã nhận lại và kiểm tra hàng · Hoàn kho
                </Button>
              )}
            </div>
            {order.status === 'RETURN_REQUESTED' && (
              <p className="text-sm text-secondary">
                Chỉ xác nhận hoàn kho sau khi hàng đã quay lại và có thể tiếp tục bán.
              </p>
            )}
            {order.status === 'SHIPPING' && (
              <p className="text-sm text-secondary">
                Chờ người mua nhận và kiểm tra hàng.
              </p>
            )}
          </div>
        </article>
      ))}

      {orders.data.total > 0 && (
        <nav aria-label="Phân trang đơn bán" className="flex items-center justify-center gap-4">
          <Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>
            Trang trước
          </Button>
          <span className="text-sm text-secondary">
            {page} / {Math.max(1, Math.ceil(orders.data.total / orders.data.limit))}
          </span>
          <Button
            variant="outline"
            disabled={page * orders.data.limit >= orders.data.total}
            onClick={() => setPage(page + 1)}
          >
            Trang sau
          </Button>
        </nav>
      )}
    </div>
  );
}
