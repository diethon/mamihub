import React, { useState, useEffect, useCallback, useMemo } from 'react';
import type { PurchaseRequest, PurchaseRequestStatus } from '../types';
import {
  PurchaseRequestMockAdapter,
  defaultMockAdapter,
} from '../mock/purchaseRequestMockAdapter';
import { RequestStatusBadge } from '../components/RequestStatusBadge';
import { formatCurrency } from '../../../utils/formatCurrency';
import {
  ShoppingBag,
  Clock,
  Calendar,
  AlertTriangle,
  ChevronRight,
  RefreshCw,
  X,
  FileText,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../../components/ui/dialog';

export interface BuyerRequestListProps {
  adapter?: PurchaseRequestMockAdapter;
  buyerId?: string;
  onSelectRequest?: (requestId: string) => void;
  className?: string;
}

type FilterTab = 'ALL' | 'PENDING' | 'CONFIRMED' | 'TERMINAL';

function formatRemainingHours(expiresAtStr: string, isExpired: boolean): { text: string; urgent: boolean } {
  if (isExpired) return { text: 'Đã hết hạn', urgent: false };
  const diffMs = new Date(expiresAtStr).getTime() - Date.now();
  if (diffMs <= 0) return { text: 'Đã hết hạn', urgent: false };

  const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
  const remainingMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  if (totalHours < 6) {
    return {
      text: `Còn ${totalHours}h ${remainingMinutes}m (Sắp hết hạn)`,
      urgent: true,
    };
  }
  return {
    text: `Còn ~${totalHours} giờ`,
    urgent: false,
  };
}

function formatDate(isoDate: string): string {
  try {
    const d = new Date(isoDate);
    return d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoDate;
  }
}

export const BuyerRequestList: React.FC<BuyerRequestListProps> = ({
  adapter,
  buyerId = 'buyer-synth-01',
  onSelectRequest,
  className = '',
}) => {
  const effectiveAdapter = useMemo(() => adapter ?? defaultMockAdapter, [adapter]);

  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterTab>('ALL');

  // Cancel dialog state
  const [requestToCancel, setRequestToCancel] = useState<PurchaseRequest | null>(null);
  const [isCanceling, setIsCanceling] = useState<boolean>(false);

  const loadRequests = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);
    try {
      const res = await effectiveAdapter.getBuyerRequests(buyerId);
      setRequests(res.items);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Không thể tải danh sách yêu cầu mua';
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [effectiveAdapter, buyerId]);

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const res = await effectiveAdapter.getBuyerRequests(buyerId);
        if (!ignore) {
          setRequests(res.items);
          setIsLoading(false);
        }
      } catch (err: unknown) {
        if (!ignore) {
          const message = err instanceof Error ? err.message : 'Không thể tải danh sách yêu cầu mua';
          setError(message);
          toast.error(message);
          setIsLoading(false);
        }
      }
    })();
    return () => {
      ignore = true;
    };
  }, [effectiveAdapter, buyerId]);

  const handleConfirmCancel = async () => {
    if (!requestToCancel) return;
    setIsCanceling(true);
    try {
      await effectiveAdapter.cancelBuyerRequest(buyerId, requestToCancel.id);
      toast.success('Đã hủy yêu cầu mua hàng thành công.');
      setRequestToCancel(null);
      await loadRequests(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Không thể hủy yêu cầu mua';
      toast.error(message);
    } finally {
      setIsCanceling(false);
    }
  };

  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      const isTerminal =
        req.status === 'REJECTED' ||
        req.status === 'CANCELLED' ||
        req.status === 'EXPIRED' ||
        req.effectiveExpired;

      if (activeFilter === 'PENDING') {
        return req.status === 'PENDING' && !req.effectiveExpired;
      }
      if (activeFilter === 'CONFIRMED') {
        return (
          (req.status === 'PENDING' && req.buyerConfirmed) ||
          req.status === 'ACCEPTED'
        );
      }
      if (activeFilter === 'TERMINAL') {
        return isTerminal;
      }
      return true;
    });
  }, [requests, activeFilter]);

  const counts = useMemo(() => {
    const all = requests.length;
    const pending = requests.filter((r) => r.status === 'PENDING' && !r.effectiveExpired).length;
    const confirmed = requests.filter(
      (r) => (r.status === 'PENDING' && r.buyerConfirmed) || r.status === 'ACCEPTED'
    ).length;
    const terminal = requests.filter(
      (r) =>
        r.status === 'REJECTED' ||
        r.status === 'CANCELLED' ||
        r.status === 'EXPIRED' ||
        r.effectiveExpired
    ).length;
    return { all, pending, confirmed, terminal };
  }, [requests]);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-['Baloo_Bhaijaan_2'] tracking-normal">
            Yêu cầu mua hàng của bạn
          </h2>
          <p className="text-sm text-slate-600 mt-1 font-sans">
            Theo dõi trạng thái thương lượng, xác nhận báo giá vận chuyển và quản lý đơn hàng trao đổi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadRequests(true)}
          disabled={isRefreshing || isLoading}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 pb-1 border-b border-slate-100">
        <button
          type="button"
          onClick={() => setActiveFilter('ALL')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeFilter === 'ALL'
              ? 'bg-[#c7446b] text-white shadow-xs'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          Tất cả ({counts.all})
        </button>
        <button
          type="button"
          onClick={() => setActiveFilter('PENDING')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeFilter === 'PENDING'
              ? 'bg-[#c7446b] text-white shadow-xs'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          Đang chờ xử lý ({counts.pending})
        </button>
        <button
          type="button"
          onClick={() => setActiveFilter('CONFIRMED')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeFilter === 'CONFIRMED'
              ? 'bg-[#c7446b] text-white shadow-xs'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          Đã xác nhận ({counts.confirmed})
        </button>
        <button
          type="button"
          onClick={() => setActiveFilter('TERMINAL')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeFilter === 'TERMINAL'
              ? 'bg-[#c7446b] text-white shadow-xs'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          Đã từ chối / Hủy / Quá hạn ({counts.terminal})
        </button>
      </div>

      {/* Error state */}
      {error && !isLoading && (
        <div className="p-4 rounded-xl border border-red-200 bg-red-50 text-red-800 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-semibold">Đã xảy ra lỗi khi tải dữ liệu</p>
            <p className="text-xs text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => loadRequests(false)}
              className="text-xs font-medium text-red-800 underline hover:no-underline mt-2 inline-block cursor-pointer"
            >
              Thử lại ngay
            </button>
          </div>
        </div>
      )}

      {/* Loading Skeletons */}
      {isLoading && (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs animate-pulse space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="h-4 w-28 bg-slate-200 rounded" />
                <div className="h-6 w-24 bg-slate-200 rounded-full" />
              </div>
              <div className="flex gap-4">
                <div className="w-20 h-20 bg-slate-200 rounded-xl shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 bg-slate-200 rounded" />
                  <div className="h-3 w-1/3 bg-slate-200 rounded" />
                  <div className="h-4 w-1/4 bg-slate-200 rounded" />
                </div>
              </div>
              <div className="h-8 bg-slate-100 rounded-lg" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && filteredRequests.length === 0 && (
        <div className="p-10 rounded-2xl border border-dashed border-[#fbd8e0] bg-[#fff7f9] text-center space-y-4 my-8">
          <div className="w-16 h-16 rounded-full bg-[#fbd8e0] text-[#c7446b] flex items-center justify-center mx-auto shadow-xs">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h3 className="text-lg font-bold text-slate-800 font-['Baloo_Bhaijaan_2']">
              {requests.length === 0
                ? 'Bạn chưa có yêu cầu mua hàng nào'
                : 'Không có yêu cầu phù hợp với bộ lọc'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 font-sans">
              {requests.length === 0
                ? 'Khi bạn gửi đề nghị mua sản phẩm mẹ & bé, yêu cầu sẽ được hiển thị tại đây để bạn thương lượng phương thức giao hàng và xác nhận báo giá.'
                : 'Thử chuyển sang bộ lọc khác hoặc nhấn xem tất cả để kiểm tra danh sách đầy đủ.'}
            </p>
          </div>
          {requests.length > 0 && activeFilter !== 'ALL' && (
            <button
              type="button"
              onClick={() => setActiveFilter('ALL')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#c7446b] text-white hover:bg-[#b8325b] transition-colors cursor-pointer"
            >
              Xem tất cả yêu cầu
            </button>
          )}
        </div>
      )}

      {/* Request Items List */}
      {!isLoading && !error && filteredRequests.length > 0 && (
        <div className="space-y-4">
          {filteredRequests.map((req) => {
            const expiryInfo = formatRemainingHours(req.expiresAt, req.effectiveExpired || req.status === 'EXPIRED');
            const totalDisplay = req.quote
              ? req.quote.total
              : req.unitPrice * req.quantity;
            const hasQuote = req.quoteRevision > 0 && req.quote !== null;
            const canCancel = req.status === 'PENDING' && !req.effectiveExpired;

            return (
              <div
                key={req.id}
                onClick={() => onSelectRequest?.(req.id)}
                className="group relative p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white hover:border-[#f17899] hover:shadow-md transition-all cursor-pointer overflow-hidden"
              >
                {/* Top bar: ID, Date, Status */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 text-xs">
                  <div className="flex items-center gap-2 text-slate-500 font-mono">
                    <FileText className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-semibold text-slate-800">#{req.id}</span>
                    <span className="text-slate-300">•</span>
                    <span className="flex items-center gap-1 font-sans text-slate-500">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      {formatDate(req.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <RequestStatusBadge
                      status={req.status as PurchaseRequestStatus}
                      effectiveExpired={req.effectiveExpired}
                    />
                  </div>
                </div>

                {/* Middle content: Product & Pricing */}
                <div className="py-3.5 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                  {/* Product block */}
                  <div className="flex items-center gap-3.5 flex-1 min-w-0">
                    <img
                      src={req.product.image}
                      alt={req.product.name}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover border border-slate-100 bg-slate-50 shrink-0"
                      loading="lazy"
                    />
                    <div className="min-w-0 space-y-1">
                      <h4 className="text-sm font-semibold text-slate-900 group-hover:text-[#c7446b] transition-colors truncate">
                        {req.product.name}
                      </h4>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span>
                          Số lượng: <strong className="text-slate-700">{req.quantity}</strong>
                        </span>
                        <span>•</span>
                        <span>
                          Đơn giá: <strong className="text-slate-700">{formatCurrency(req.unitPrice)}</strong>
                        </span>
                      </div>
                      {hasQuote && (
                        <div className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          <span>Đã có báo giá vận chuyển (#{req.quoteRevision})</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Financial calculation */}
                  <div className="sm:text-right shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 w-full sm:w-auto">
                    <span className="text-[11px] text-slate-500 block">
                      {req.quote ? 'Tổng thanh toán (gồm ship)' : 'Tổng tiền hàng tạm tính'}
                    </span>
                    <span className="text-base sm:text-lg font-bold text-[#c7446b] block">
                      {formatCurrency(totalDisplay)}
                    </span>
                    {req.quote?.shippingFee !== undefined && (
                      <span className="text-[11px] text-slate-500 block">
                        Phí ship: {req.quote.shippingFee > 0 ? formatCurrency(req.quote.shippingFee) : '0 đ'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Expiration bar & action buttons */}
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  {/* 48h Countdown hint */}
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <Clock
                      className={`w-3.5 h-3.5 ${
                        expiryInfo.urgent ? 'text-amber-600 animate-pulse' : 'text-slate-400'
                      }`}
                    />
                    <span className="text-slate-500">Hiệu lực 48h:</span>
                    <span
                      className={`font-medium ${
                        expiryInfo.urgent
                          ? 'text-amber-700 font-semibold'
                          : 'text-slate-700'
                      }`}
                    >
                      {expiryInfo.text}
                    </span>
                  </div>

                  {/* Action buttons */}
                  <div
                    className="flex items-center gap-2 self-end sm:self-auto"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => setRequestToCancel(req)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg border border-slate-200 hover:border-red-200 transition-colors cursor-pointer"
                      >
                        Hủy yêu cầu
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onSelectRequest?.(req.id)}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#c7446b] text-white hover:bg-[#b8325b] transition-colors cursor-pointer shadow-xs"
                    >
                      <span>Xem chi tiết</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Dialog for Cancel Request */}
      <Dialog
        open={Boolean(requestToCancel)}
        onOpenChange={(open: boolean) => {
          if (!open) setRequestToCancel(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-2 mx-auto sm:mx-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <DialogTitle className="font-['Baloo_Bhaijaan_2'] text-xl text-slate-900">
              Xác nhận hủy yêu cầu mua hàng
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm text-slate-600">
              Bạn có chắc chắn muốn hủy yêu cầu mua hàng{' '}
              <strong className="text-slate-900">#{requestToCancel?.id}</strong> cho sản phẩm{' '}
              <strong className="text-slate-900">{requestToCancel?.product.name}</strong> không?
            </DialogDescription>
          </DialogHeader>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 space-y-1">
            <p className="font-semibold text-amber-900">Lưu ý quan trọng:</p>
            <p>
              • Thao tác này <strong>không thể hoàn tác</strong>.
            </p>
            <p>
              • Giao dịch thương lượng cho sản phẩm này sẽ dừng lại ngay lập tức và người bán sẽ được thông báo.
            </p>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <button
              type="button"
              onClick={() => setRequestToCancel(null)}
              disabled={isCanceling}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Giữ lại yêu cầu
            </button>
            <button
              type="button"
              onClick={handleConfirmCancel}
              disabled={isCanceling}
              className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
            >
              {isCanceling ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang hủy...</span>
                </>
              ) : (
                <>
                  <X className="w-3.5 h-3.5" />
                  <span>Xác nhận hủy</span>
                </>
              )}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
