import React, { useEffect, useState, useCallback } from 'react';
import {
  type PurchaseRequest,
  type SellerRejectInput,
} from '../types';
import {
  defaultMockAdapter,
  PurchaseRequestConflictError,
  PurchaseRequestNotFoundError,
} from '../mock/purchaseRequestMockAdapter';
import { formatCurrency } from '../../../utils/formatCurrency';
import {
  RequestStatusBadge,
  TimelineStatus,
  QuoteSummaryCard,
  ConsentDisclaimer,
} from '../components';
import { SellerQuoteForm } from './SellerQuoteForm';
import {
  ArrowLeft,
  Clock,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  PackageCheck,
  FileEdit,
  XCircle,
  RefreshCw,
  Loader2,
  Receipt,
  Store,
  Info,
} from 'lucide-react';
import { toast } from 'sonner';

export interface SellerRequestDetailProps {
  requestId: string;
  onBack: () => void;
  adapter?: typeof defaultMockAdapter;
  onStateChange?: () => void;
  sellerId?: string;
  className?: string;
}

export const SellerRequestDetail: React.FC<SellerRequestDetailProps> = ({
  requestId,
  onBack,
  adapter = defaultMockAdapter,
  onStateChange,
  sellerId = 'seller-synth-01',
  className = '',
}) => {
  const [request, setRequest] = useState<PurchaseRequest | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Quote form state
  const [isQuoteFormOpen, setIsQuoteFormOpen] = useState<boolean>(false);

  // Reject confirmation dialog state
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState<boolean>(false);
  const [isRejecting, setIsRejecting] = useState<boolean>(false);

  // Order accept preview dialog state (PR-3A.2 mock-only preview)
  const [isAcceptPreviewOpen, setIsAcceptPreviewOpen] = useState<boolean>(false);

  // 409 Conflict warning banner state
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);

  const fetchRequest = useCallback(async () => {
    setLoading(true);
    setError(null);
    setConflictMessage(null);
    try {
      const data = await adapter.getSellerRequestDetail(sellerId, requestId);
      setRequest(data);
    } catch (err: unknown) {
      if (err instanceof PurchaseRequestNotFoundError) {
        setError('Không tìm thấy yêu cầu mua hàng này hoặc yêu cầu đã bị xóa.');
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Không thể tải chi tiết yêu cầu mua hàng.');
      }
    } finally {
      setLoading(false);
    }
  }, [adapter, sellerId, requestId]);

  const [currentTime] = useState(() => Date.now());

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const data = await adapter.getSellerRequestDetail(sellerId, requestId);
        if (!ignore) {
          setRequest(data);
          setLoading(false);
        }
      } catch (err: unknown) {
        if (!ignore) {
          if (err instanceof PurchaseRequestNotFoundError) {
            setError('Không tìm thấy yêu cầu mua hàng này hoặc yêu cầu đã bị xóa.');
          } else if (err instanceof Error) {
            setError(err.message);
          } else {
            setError('Không thể tải chi tiết yêu cầu mua hàng.');
          }
          setLoading(false);
        }
      }
    })();
    return () => {
      ignore = true;
    };
  }, [adapter, sellerId, requestId]);

  // Handle seller reject
  const handleConfirmReject = async () => {
    if (!request) return;
    setIsRejecting(true);
    try {
      const rejectInput: SellerRejectInput = {
        expectedVersion: request.version,
        expectedQuoteRevision: request.quoteRevision,
      };
      const updated = await adapter.rejectSellerRequest(sellerId, request.id, rejectInput);
      setRequest(updated);
      setIsRejectDialogOpen(false);
      toast.success('Đã từ chối yêu cầu mua hàng.');
      if (onStateChange) onStateChange();
    } catch (err: unknown) {
      if (err instanceof PurchaseRequestConflictError) {
        setConflictMessage('Yêu cầu đã thay đổi trạng thái hoặc người mua đã hủy trước đó.');
        toast.error('Không thể từ chối: Dữ liệu yêu cầu đã thay đổi.');
        fetchRequest();
      } else if (err instanceof Error) {
        toast.error(err.message);
      } else {
        toast.error('Có lỗi xảy ra khi từ chối yêu cầu.');
      }
    } finally {
      setIsRejecting(false);
    }
  };

  // Callback when quote form succeeds
  const handleQuoteSuccess = (updated: PurchaseRequest) => {
    setRequest(updated);
    setIsQuoteFormOpen(false);
    if (onStateChange) onStateChange();
  };

  // Helper formatting remaining hours
  const getRemainingTimeText = (expiresAt: string, effectiveExpired: boolean) => {
    if (effectiveExpired) return 'Đã hết hạn';
    const diff = new Date(expiresAt).getTime() - currentTime;
    if (diff <= 0) return 'Đã hết hạn';
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    if (hours > 0) {
      return `Còn ${hours} giờ ${mins} phút`;
    }
    return `Còn ${mins} phút`;
  };

  if (loading) {
    return (
      <div className={`space-y-6 font-sans ${className}`}>
        {/* Skeleton Header */}
        <div className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-slate-200 animate-pulse">
          <div className="w-9 h-9 rounded-xl bg-slate-200" />
          <div className="space-y-2 flex-1">
            <div className="h-5 bg-slate-200 rounded w-1/3" />
            <div className="h-3 bg-slate-200 rounded w-1/4" />
          </div>
        </div>

        {/* Skeleton Content */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <div className="h-44 bg-slate-100 rounded-2xl border border-slate-200 animate-pulse" />
            <div className="h-56 bg-slate-100 rounded-2xl border border-slate-200 animate-pulse" />
          </div>
          <div className="space-y-6">
            <div className="h-64 bg-slate-100 rounded-2xl border border-slate-200 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className={`p-8 text-center bg-white rounded-2xl border border-slate-200 space-y-4 font-sans ${className}`}>
        <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
        <h3 className="text-base font-semibold text-slate-800">Không thể tải thông tin</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">{error || 'Yêu cầu không tồn tại.'}</p>
        <div className="pt-2 flex justify-center gap-3">
          <button
            onClick={onBack}
            className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Quay lại danh sách
          </button>
          <button
            onClick={fetchRequest}
            className="px-4 py-2 rounded-xl bg-[#c7446b] text-white text-xs font-semibold hover:bg-[#b8325b]"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  const isTerminal = ['REJECTED', 'CANCELLED', 'EXPIRED'].includes(request.status) || request.effectiveExpired;
  const isPending = request.status === 'PENDING' && !request.effectiveExpired;
  const needsQuote = isPending && request.quoteRevision === 0;
  const waitingBuyerConfirm = isPending && request.quoteRevision > 0 && !request.buyerConfirmed;
  const isBuyerConfirmed = isPending && request.buyerConfirmed;

  return (
    <div className={`space-y-6 font-sans ${className}`}>
      {/* Top Navigation & Status Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="w-9 h-9 rounded-xl border border-slate-200 hover:border-slate-300 flex items-center justify-center text-slate-600 hover:text-slate-900 transition-colors bg-white shrink-0"
            title="Quay lại danh sách"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display font-semibold text-lg sm:text-xl text-slate-900">
                Chi tiết yêu cầu mua hàng
              </h2>
              <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                #{request.id}
              </span>
              <RequestStatusBadge status={request.status} effectiveExpired={request.effectiveExpired} />
            </div>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-3">
              <span>Tạo lúc: {new Date(request.createdAt).toLocaleString('vi-VN')}</span>
              <span>•</span>
              <span className="flex items-center gap-1 text-slate-600">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {getRemainingTimeText(request.expiresAt, request.effectiveExpired)}
              </span>
            </p>
          </div>
        </div>

        {/* Quick Top Actions */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            onClick={fetchRequest}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs flex items-center gap-1.5 transition-colors"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Làm mới</span>
          </button>

          {isPending && (
            <button
              onClick={() => setIsRejectDialogOpen(true)}
              className="px-3 py-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-600 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Từ chối yêu cầu</span>
            </button>
          )}
        </div>
      </div>

      {/* 409 Conflict Banner if any */}
      {conflictMessage && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{conflictMessage}</span>
          </div>
          <button
            onClick={fetchRequest}
            className="px-3 py-1 rounded-lg bg-amber-600 text-white font-medium hover:bg-amber-700 text-xs shrink-0"
          >
            Đồng bộ dữ liệu
          </button>
        </div>
      )}

      {/* Buyer Confirmation Alert Banner (Green Highlight) */}
      {isBuyerConfirmed && (
        <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-2xs animate-in fade-in-50">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm sm:text-base font-semibold text-emerald-950">
                Người mua đã đồng ý báo giá! Sẵn sàng chấp nhận đơn hàng.
              </h4>
              <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                Người mua đã xác nhận phương thức vận chuyển và tổng số tiền COD{' '}
                <strong className="text-emerald-950 font-bold">{formatCurrency(request.quote?.total || 0)}</strong>.
                Bây giờ bạn có thể chấp nhận để tạo đơn hàng chính thức.
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsAcceptPreviewOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-[#c7446b] hover:bg-[#b8325b] text-white text-xs font-semibold transition-all shadow-xs shrink-0 flex items-center justify-center gap-2"
          >
            <PackageCheck className="w-4 h-4" />
            <span>Chấp nhận đơn hàng (PR-3A.2 Preview)</span>
          </button>
        </div>
      )}

      {/* Waiting Buyer Confirmation Alert */}
      {waitingBuyerConfirm && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <div>
              <span className="font-semibold text-amber-950">Đang chờ người mua duyệt báo giá (#rev {request.quoteRevision}).</span>
              <p className="text-[11px] text-amber-800">
                Báo giá đã được gửi. Bạn có thể cập nhật lại báo giá nếu có thỏa thuận phát sinh.
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsQuoteFormOpen(true)}
            className="px-3.5 py-1.5 rounded-lg border border-amber-300 bg-white hover:bg-amber-100/60 font-semibold text-amber-900 text-xs shrink-0 flex items-center gap-1.5"
          >
            <FileEdit className="w-3.5 h-3.5" />
            <span>Sửa báo giá</span>
          </button>
        </div>
      )}

      {/* Needs Quote Alert */}
      {needsQuote && !isQuoteFormOpen && (
        <div className="p-4 sm:p-5 rounded-2xl bg-pink-50/70 border border-[#fbd8e0] text-[#0f172a] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#c7446b] text-white flex items-center justify-center shrink-0">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                Yêu cầu mới cần bạn báo giá vận chuyển
              </h4>
              <p className="text-xs text-slate-600 mt-0.5">
                Hãy lựa chọn phương thức giao nhận và chi phí vận chuyển phù hợp để gửi tới người mua.
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsQuoteFormOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-[#c7446b] hover:bg-[#b8325b] text-white text-xs font-semibold transition-all shadow-xs shrink-0 flex items-center justify-center gap-2"
          >
            <FileEdit className="w-4 h-4" />
            <span>Thiết lập báo giá ngay</span>
          </button>
        </div>
      )}

      {/* Timeline Status */}
      <TimelineStatus request={request} />

      {/* Main Grid: Product & Delivery Details / Quote */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Product & Buyer Request Details (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Product Information Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Store className="w-4 h-4 text-slate-600" />
              <h3 className="font-semibold text-sm text-slate-900">Thông tin sản phẩm yêu cầu</h3>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <img
                src={request.product.image}
                alt={request.product.name}
                className="w-20 h-20 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-50"
              />
              <div className="space-y-1.5 flex-1">
                <h4 className="font-semibold text-sm sm:text-base text-slate-900 leading-snug">
                  {request.product.name}
                </h4>
                <div className="text-xs text-slate-500">
                  Mã tin niêm yết: <code className="bg-slate-100 px-1 py-0.5 rounded text-[11px]">{request.product.id}</code>
                </div>
                <div className="flex items-baseline gap-4 pt-1">
                  <div className="text-xs text-slate-600">
                    Đơn giá: <strong className="text-slate-900">{formatCurrency(request.unitPrice)}</strong>
                  </div>
                  <div className="text-xs text-slate-600">
                    Số lượng mua: <strong className="text-slate-900">{request.quantity}</strong>
                  </div>
                  <div className="text-xs text-slate-600">
                    Tiền hàng tạm tính: <strong className="text-[#c7446b] font-bold">{formatCurrency(request.unitPrice * request.quantity)}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Buyer Delivery Area & Privacy-L2 Compliance Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-slate-600" />
                <h3 className="font-semibold text-sm text-slate-900">Khu vực nhận hàng người mua</h3>
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium border border-blue-100 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Privacy-L2 Protected
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 block">Mã Tỉnh / Thành phố:</span>
                  <span className="font-semibold text-slate-800">
                    {request.deliveryArea.provinceCode ? `Mã ${request.deliveryArea.provinceCode}` : 'Chưa cung cấp'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Mã Phường / Xã:</span>
                  <span className="font-semibold text-slate-800">
                    {request.deliveryArea.wardCode ? `Mã ${request.deliveryArea.wardCode}` : 'Chưa cung cấp'}
                  </span>
                </div>
              </div>

              {/* Strict Privacy Notice */}
              <div className="pt-2 border-t border-slate-200 text-xs text-slate-600 leading-relaxed flex items-start gap-2">
                <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <p>
                  <strong>Quy tắc bảo mật riêng tư:</strong> Số điện thoại và địa chỉ nhà chi tiết của người mua{' '}
                  <strong className="text-slate-900">được ẩn an toàn</strong> trong suốt giai đoạn báo giá. Thông tin giao nhận chi tiết sẽ được tự động mở sau khi bạn chính thức chấp nhận đơn hàng.
                </p>
              </div>
            </div>

            <ConsentDisclaimer variant="compact" />
          </div>

          {/* Inline Quote Form (if opened) */}
          {isQuoteFormOpen && (
            <div className="animate-in fade-in-50">
              <SellerQuoteForm
                request={request}
                sellerId={sellerId}
                adapter={adapter}
                onSuccess={handleQuoteSuccess}
                onCancel={() => setIsQuoteFormOpen(false)}
              />
            </div>
          )}
        </div>

        {/* Right Column: Quote Summary & Actions (1 Col) */}
        <div className="space-y-6">
          {/* Quote Summary Card */}
          <QuoteSummaryCard request={request} />

          {/* Quote Action Box */}
          {isPending && !isQuoteFormOpen && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Thao tác báo giá
              </h4>

              {needsQuote ? (
                <button
                  onClick={() => setIsQuoteFormOpen(true)}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#c7446b] hover:bg-[#b8325b] text-white text-xs font-semibold transition-colors shadow-xs flex items-center justify-center gap-2"
                >
                  <FileEdit className="w-4 h-4" />
                  <span>Gửi báo giá cho người mua</span>
                </button>
              ) : (
                <button
                  onClick={() => setIsQuoteFormOpen(true)}
                  className="w-full py-2.5 px-4 rounded-xl bg-pink-50 hover:bg-pink-100 text-[#c7446b] border border-[#fbd8e0] text-xs font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <FileEdit className="w-4 h-4" />
                  <span>Cập nhật / Sửa báo giá</span>
                </button>
              )}

              <p className="text-[11px] text-slate-500 text-center leading-tight">
                Mỗi lần cập nhật báo giá sẽ tăng số phiên bản và yêu cầu người mua xác nhận lại.
              </p>
            </div>
          )}

          {/* Terminal status notice */}
          {isTerminal && (
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 text-center text-xs text-slate-500">
              Yêu cầu này đã kết thúc. Không thể gửi thêm báo giá hoặc thay đổi trạng thái.
            </div>
          )}
        </div>
      </div>

      {/* Reject Confirmation Dialog */}
      {isRejectDialogOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in-50">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-900">
                  Từ chối yêu cầu mua hàng?
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Bạn có chắc chắn muốn từ chối yêu cầu này từ người mua? Thao tác này sẽ đóng yêu cầu ngay lập tức và không thể hoàn tác.
                </p>
              </div>
            </div>

            <div className="p-3 bg-red-50/60 rounded-xl border border-red-100 text-[11px] text-red-800">
              Người mua sẽ nhận được thông báo yêu cầu đã bị từ chối và sản phẩm sẽ không bị trừ số lượng tồn kho.
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsRejectDialogOpen(false)}
                disabled={isRejecting}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Quay lại
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                disabled={isRejecting}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-xs"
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

      {/* Order Acceptance Preview Modal (PR-3A.2 Mock-only) */}
      {isAcceptPreviewOpen && request && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in-50">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-5 shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <PackageCheck className="w-5 h-5 text-[#c7446b]" />
                <h3 className="font-display font-semibold text-lg text-slate-900">
                  Xác nhận đơn hàng (Bản xem trước)
                </h3>
              </div>
              <button
                onClick={() => setIsAcceptPreviewOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            {/* Notice Codex PR-3A.2 banner */}
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-950 text-xs flex items-start gap-2.5">
              <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong>Thông báo tích hợp hệ thống:</strong> Backend PR-3A.2 đã có trong sandbox cô lập. Giao diện này vẫn là bản xem trước, không gọi API chấp nhận, tạo Order hoặc cấp quyền xem liên lạc.
              </div>
            </div>

            {/* Summary preview */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Sản phẩm:</span>
                <span className="font-semibold text-slate-900 text-right">{request.product.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Số lượng:</span>
                <span className="font-semibold text-slate-900">{request.quantity}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Tiền hàng:</span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(request.unitPrice * request.quantity)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Phí vận chuyển thỏa thuận:</span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(request.quote?.shippingFee || 0)}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline">
                <span className="font-bold text-slate-900">Tổng thanh toán COD:</span>
                <span className="text-base font-bold text-[#c7446b]">
                  {formatCurrency(request.quote?.total || 0)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsAcceptPreviewOpen(false)}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#c7446b] hover:bg-[#b8325b] text-white text-xs font-semibold transition-colors shadow-xs"
              >
                Đã hiểu & Đóng xem trước
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
