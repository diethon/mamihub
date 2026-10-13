import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  type PurchaseRequest,
  type SellerRejectInput,
} from '../types';
import {
  defaultMockAdapter,
  PurchaseRequestConflictError,
} from '../mock/purchaseRequestMockAdapter';
import { formatCurrency } from '../../../utils/formatCurrency';
import {
  RequestStatusBadge,
  DeliveryMethodBadge,
} from '../components';
import { SellerQuoteForm } from './SellerQuoteForm';
import {
  Clock,
  Inbox,
  CheckCircle2,
  AlertTriangle,
  FileEdit,
  XCircle,
  Eye,
  RefreshCw,
  Archive,
  ChevronRight,
  Loader2,
  X,
  PackageCheck,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';

export type TabKey = 'NEEDS_QUOTE' | 'WAITING_BUYER' | 'BUYER_CONFIRMED' | 'CLOSED';

export interface SellerRequestListProps {
  onSelectRequest: (id: string) => void;
  adapter?: typeof defaultMockAdapter;
  resetKey?: number;
  sellerId?: string;
  className?: string;
}

export const SellerRequestList: React.FC<SellerRequestListProps> = ({
  onSelectRequest,
  adapter = defaultMockAdapter,
  resetKey = 0,
  sellerId = 'seller-synth-01',
  className = '',
}) => {
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('NEEDS_QUOTE');

  // Quick Action Modal states
  const [quoteTargetRequest, setQuoteTargetRequest] = useState<PurchaseRequest | null>(null);
  const [rejectTargetRequest, setRejectTargetRequest] = useState<PurchaseRequest | null>(null);
  const [isRejecting, setIsRejecting] = useState<boolean>(false);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adapter.getSellerRequests(sellerId, 1, 50);
      setRequests(res.items);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Không thể tải danh sách yêu cầu mua hàng.');
      }
    } finally {
      setLoading(false);
    }
  }, [adapter, sellerId]);

  const [currentTime] = useState(() => Date.now());

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const res = await adapter.getSellerRequests(sellerId);
        if (!ignore) {
          setRequests(res.items);
          setLoading(false);
        }
      } catch (err: unknown) {
        if (!ignore) {
          if (err instanceof Error) {
            setError(err.message);
          } else {
            setError('Không thể tải danh sách yêu cầu mua hàng.');
          }
          setLoading(false);
        }
      }
    })();
    return () => {
      ignore = true;
    };
  }, [adapter, sellerId, resetKey]);

  // Tab Filtering & Counts
  const { categorized, counts } = useMemo(() => {
    const needsQuote: PurchaseRequest[] = [];
    const waitingBuyer: PurchaseRequest[] = [];
    const buyerConfirmed: PurchaseRequest[] = [];
    const closed: PurchaseRequest[] = [];

    requests.forEach((req) => {
      const isClosed =
        ['REJECTED', 'CANCELLED', 'EXPIRED'].includes(req.status) || req.effectiveExpired;

      if (isClosed) {
        closed.push(req);
      } else if (req.status === 'PENDING') {
        if (req.buyerConfirmed) {
          buyerConfirmed.push(req);
        } else if (req.quoteRevision > 0) {
          waitingBuyer.push(req);
        } else {
          needsQuote.push(req);
        }
      }
    });

    return {
      categorized: {
        NEEDS_QUOTE: needsQuote,
        WAITING_BUYER: waitingBuyer,
        BUYER_CONFIRMED: buyerConfirmed,
        CLOSED: closed,
      },
      counts: {
        NEEDS_QUOTE: needsQuote.length,
        WAITING_BUYER: waitingBuyer.length,
        BUYER_CONFIRMED: buyerConfirmed.length,
        CLOSED: closed.length,
      },
    };
  }, [requests]);

  const currentList = categorized[activeTab];

  // Helper remaining hours
  const getRemainingTimeText = (expiresAt: string, effectiveExpired: boolean) => {
    if (effectiveExpired) return 'Đã hết hạn';
    const diff = new Date(expiresAt).getTime() - currentTime;
    if (diff <= 0) return 'Đã hết hạn';
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    if (hours > 0) {
      return `Còn ${hours}h`;
    }
    return `Còn ${mins}p`;
  };

  // Reject action
  const handleConfirmReject = async () => {
    if (!rejectTargetRequest) return;
    setIsRejecting(true);
    try {
      const rejectInput: SellerRejectInput = {
        expectedVersion: rejectTargetRequest.version,
        expectedQuoteRevision: rejectTargetRequest.quoteRevision,
      };
      await adapter.rejectSellerRequest(sellerId, rejectTargetRequest.id, rejectInput);
      toast.success('Đã từ chối yêu cầu mua hàng.');
      setRejectTargetRequest(null);
      await fetchRequests();
    } catch (err: unknown) {
      if (err instanceof PurchaseRequestConflictError) {
        toast.error('Yêu cầu đã thay đổi trạng thái trước đó. Đang làm mới dữ liệu...');
        setRejectTargetRequest(null);
        await fetchRequests();
      } else if (err instanceof Error) {
        toast.error(err.message);
      } else {
        toast.error('Có lỗi xảy ra khi từ chối yêu cầu.');
      }
    } finally {
      setIsRejecting(false);
    }
  };

  // Quote Success callback
  const handleQuoteSuccess = async () => {
    setQuoteTargetRequest(null);
    await fetchRequests();
  };

  return (
    <div className={`space-y-6 font-sans ${className}`}>
      {/* Header Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display font-semibold text-xl text-slate-900">
            Yêu cầu mua hàng nhận được
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Quản lý và thiết lập báo giá chi phí giao hàng cho các cam kết mua hàng từ người mua (Model B).
          </p>
        </div>

        <button
          onClick={fetchRequests}
          disabled={loading}
          className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold flex items-center gap-1.5 self-start sm:self-auto transition-colors disabled:opacity-50"
          title="Làm mới danh sách"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab('NEEDS_QUOTE')}
          className={`px-4 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === 'NEEDS_QUOTE'
              ? 'border-[#c7446b] text-[#c7446b]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>Cần báo giá</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] ${
              activeTab === 'NEEDS_QUOTE'
                ? 'bg-pink-100 text-[#c7446b]'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {counts.NEEDS_QUOTE}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('WAITING_BUYER')}
          className={`px-4 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === 'WAITING_BUYER'
              ? 'border-[#c7446b] text-[#c7446b]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>Chờ người mua xác nhận</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] ${
              activeTab === 'WAITING_BUYER'
                ? 'bg-pink-100 text-[#c7446b]'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {counts.WAITING_BUYER}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('BUYER_CONFIRMED')}
          className={`px-4 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === 'BUYER_CONFIRMED'
              ? 'border-[#c7446b] text-[#c7446b]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>Người mua đã xác nhận</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] ${
              activeTab === 'BUYER_CONFIRMED'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {counts.BUYER_CONFIRMED}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('CLOSED')}
          className={`px-4 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === 'CLOSED'
              ? 'border-[#c7446b] text-[#c7446b]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>Đã đóng</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] ${
              activeTab === 'CLOSED'
                ? 'bg-slate-200 text-slate-800'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {counts.CLOSED}
          </span>
        </button>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchRequests}
            className="px-3 py-1 bg-red-600 text-white rounded-lg text-xs font-medium"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs animate-pulse flex flex-col md:flex-row gap-4 items-center justify-between"
            >
              <div className="flex items-center gap-4 w-full md:w-auto">
                <div className="w-16 h-16 rounded-xl bg-slate-200 shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-slate-200 rounded w-48" />
                  <div className="h-3 bg-slate-200 rounded w-32" />
                  <div className="h-3 bg-slate-200 rounded w-24" />
                </div>
              </div>
              <div className="h-8 bg-slate-200 rounded w-28 self-end md:self-center" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && currentList.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-pink-50 text-[#c7446b] flex items-center justify-center mx-auto">
            {activeTab === 'NEEDS_QUOTE' && <Inbox className="w-6 h-6" />}
            {activeTab === 'WAITING_BUYER' && <Clock className="w-6 h-6" />}
            {activeTab === 'BUYER_CONFIRMED' && <CheckCircle2 className="w-6 h-6 text-emerald-600" />}
            {activeTab === 'CLOSED' && <Archive className="w-6 h-6 text-slate-500" />}
          </div>

          <h3 className="font-semibold text-base text-slate-900">
            {activeTab === 'NEEDS_QUOTE' && 'Không có yêu cầu nào cần báo giá'}
            {activeTab === 'WAITING_BUYER' && 'Không có yêu cầu nào đang chờ người mua xác nhận'}
            {activeTab === 'BUYER_CONFIRMED' && 'Chưa có yêu cầu nào được người mua xác nhận'}
            {activeTab === 'CLOSED' && 'Chưa có yêu cầu nào đã đóng'}
          </h3>

          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            {activeTab === 'NEEDS_QUOTE' &&
              'Tuyệt vời! Bạn đã phản hồi tất cả các yêu cầu mua hàng mới từ khách hàng.'}
            {activeTab === 'WAITING_BUYER' &&
              'Hiện không có yêu cầu nào đang chờ người mua phản hồi điều khoản báo giá.'}
            {activeTab === 'BUYER_CONFIRMED' &&
              'Khi người mua đồng ý với báo giá vận chuyển, yêu cầu sẽ chuyển sang đây để bạn chấp nhận đơn.'}
            {activeTab === 'CLOSED' &&
              'Các yêu cầu đã hoàn tất, bị từ chối hoặc hết hạn hiệu lực sẽ được hiển thị tại đây.'}
          </p>
        </div>
      )}

      {/* List of Request Cards */}
      {!loading && !error && currentList.length > 0 && (
        <div className="space-y-4">
          {currentList.map((req) => {
            const subtotal = req.unitPrice * req.quantity;
            const quote = req.quote;
            const isPending = req.status === 'PENDING' && !req.effectiveExpired;

            return (
              <div
                key={req.id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-pink-200 hover:shadow-xs transition-all p-4 sm:p-5 flex flex-col gap-4"
              >
                {/* Top meta row */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                      #{req.id}
                    </span>
                    <span>Tạo: {new Date(req.createdAt).toLocaleDateString('vi-VN')}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1 text-slate-600 font-medium">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {getRemainingTimeText(req.expiresAt, req.effectiveExpired)}
                    </span>
                    <RequestStatusBadge status={req.status} effectiveExpired={req.effectiveExpired} />
                  </div>
                </div>

                {/* Main Body */}
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  {/* Product Info */}
                  <div
                    onClick={() => onSelectRequest(req.id)}
                    className="flex items-center gap-3.5 cursor-pointer flex-1 group"
                  >
                    <img
                      src={req.product.image}
                      alt={req.product.name}
                      className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0 group-hover:opacity-90 transition-opacity bg-slate-50"
                    />
                    <div className="space-y-1">
                      <h4 className="font-semibold text-sm text-slate-900 group-hover:text-[#c7446b] transition-colors leading-snug">
                        {req.product.name}
                      </h4>
                      <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                        <span>
                          Số lượng: <strong className="text-slate-800">{req.quantity}</strong>
                        </span>
                        <span>•</span>
                        <span>
                          Đơn giá: <strong className="text-slate-800">{formatCurrency(req.unitPrice)}</strong>
                        </span>
                        <span>•</span>
                        <span>
                          Tiền hàng: <strong className="text-slate-900 font-semibold">{formatCurrency(subtotal)}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Quote info if available */}
                  {quote ? (
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex flex-col gap-1.5 min-w-[200px] text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 text-[11px]">Vận chuyển:</span>
                        <DeliveryMethodBadge
                          method={quote.deliveryMethod}
                          requiresDeliveryAddress={quote.requiresDeliveryAddress}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 text-[11px]">Phí ship:</span>
                        <span className="font-medium text-slate-800">
                          {quote.shippingFee > 0 ? formatCurrency(quote.shippingFee) : '0 đ (Miễn phí)'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-200 font-semibold">
                        <span className="text-slate-900 text-[11px]">Tổng COD:</span>
                        <span className="text-[#c7446b]">{formatCurrency(quote.total)}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-amber-700 bg-amber-50 px-3 py-2 rounded-xl border border-amber-200/60 flex items-center gap-1.5 self-start md:self-auto">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>Chưa có báo giá chi phí giao hàng</span>
                    </div>
                  )}
                </div>

                {/* Buyer confirmed highlight tag if true */}
                {req.buyerConfirmed && isPending && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Người mua đã đồng ý báo giá. Sẵn sàng tạo đơn hàng!
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-700">PR-3A.2 Ready</span>
                  </div>
                )}

                {/* Action Buttons Row */}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  {/* Reject Quick Action */}
                  {isPending && (
                    <button
                      type="button"
                      onClick={() => setRejectTargetRequest(req)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-red-200 hover:bg-red-50 text-slate-600 hover:text-red-600 text-xs font-semibold transition-colors flex items-center gap-1.5"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Từ chối</span>
                    </button>
                  )}

                  {/* Quote action button */}
                  {isPending && req.quoteRevision === 0 && (
                    <button
                      type="button"
                      onClick={() => setQuoteTargetRequest(req)}
                      className="px-4 py-1.5 rounded-lg bg-[#c7446b] hover:bg-[#b8325b] text-white text-xs font-semibold transition-colors shadow-2xs flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Gửi báo giá</span>
                    </button>
                  )}

                  {/* Update Quote button */}
                  {isPending && req.quoteRevision > 0 && !req.buyerConfirmed && (
                    <button
                      type="button"
                      onClick={() => setQuoteTargetRequest(req)}
                      className="px-3.5 py-1.5 rounded-lg bg-pink-50 hover:bg-pink-100 text-[#c7446b] border border-[#fbd8e0] text-xs font-semibold transition-colors flex items-center gap-1.5"
                    >
                      <FileEdit className="w-3.5 h-3.5" />
                      <span>Cập nhật báo giá</span>
                    </button>
                  )}

                  {/* Accept action button for buyerConfirmed */}
                  {isPending && req.buyerConfirmed && (
                    <button
                      type="button"
                      onClick={() => onSelectRequest(req.id)}
                      className="px-4 py-1.5 rounded-lg bg-[#c7446b] hover:bg-[#b8325b] text-white text-xs font-semibold transition-colors shadow-2xs flex items-center gap-1.5"
                    >
                      <PackageCheck className="w-3.5 h-3.5" />
                      <span>Xem & Chấp nhận</span>
                    </button>
                  )}

                  {/* View Detail button */}
                  <button
                    type="button"
                    onClick={() => onSelectRequest(req.id)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Chi tiết</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Quote Modal */}
      {quoteTargetRequest && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in-50">
          <div className="max-w-2xl w-full my-8">
            <div className="relative">
              <button
                type="button"
                onClick={() => setQuoteTargetRequest(null)}
                className="absolute top-4 right-4 z-10 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition-colors"
                title="Đóng modal"
              >
                <X className="w-4 h-4" />
              </button>
              <SellerQuoteForm
                request={quoteTargetRequest}
                sellerId={sellerId}
                adapter={adapter}
                onSuccess={handleQuoteSuccess}
                onCancel={() => setQuoteTargetRequest(null)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Quick Reject Dialog */}
      {rejectTargetRequest && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in-50">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-900">
                  Từ chối yêu cầu #{rejectTargetRequest.id}?
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Bạn có chắc chắn muốn từ chối yêu cầu mua sản phẩm{' '}
                  <strong className="text-slate-900">{rejectTargetRequest.product.name}</strong>? Thao tác này sẽ đóng yêu cầu và không thể hoàn tác.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRejectTargetRequest(null)}
                disabled={isRejecting}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                disabled={isRejecting}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs"
              >
                {isRejecting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Đang xử lý...
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4" />
                    Xác nhận từ chối
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
