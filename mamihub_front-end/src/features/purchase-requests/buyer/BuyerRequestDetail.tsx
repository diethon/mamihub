import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CONTACT_POLICY_VERSION,
  type PurchaseRequest,
  type PurchaseRequestStatus,
  type ContactPayload,
} from '../types';
import {
  PurchaseRequestMockAdapter,
  PurchaseRequestConflictError,
  defaultMockAdapter,
} from '../mock/purchaseRequestMockAdapter';
import { RequestStatusBadge } from '../components/RequestStatusBadge';
import { QuoteSummaryCard } from '../components/QuoteSummaryCard';
import { TimelineStatus } from '../components/TimelineStatus';
import { ConsentDisclaimer } from '../components/ConsentDisclaimer';
import { formatCurrency } from '../../../utils/formatCurrency';
import {
  ArrowLeft,
  Clock,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  MapPin,
  Shield,
  ShieldAlert,
  Undo2,
  RefreshCw,
  AlertCircle,
  Check,
  X,
  Lock,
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

export interface BuyerRequestDetailProps {
  requestId: string;
  adapter?: PurchaseRequestMockAdapter;
  buyerId?: string;
  onBack?: () => void;
  onUpdated?: (updated: PurchaseRequest) => void;
  className?: string;
}

function formatCountdown(expiresAtStr: string, isExpired: boolean): {
  text: string;
  urgent: boolean;
  isOver: boolean;
} {
  if (isExpired) return { text: 'Đã hết hạn 48 giờ', urgent: false, isOver: true };
  const diffMs = new Date(expiresAtStr).getTime() - Date.now();
  if (diffMs <= 0) return { text: 'Đã hết hạn 48 giờ', urgent: false, isOver: true };

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

  if (hours < 6) {
    return {
      text: `${hours} giờ ${minutes} phút ${seconds} giây (Khẩn cấp)`,
      urgent: true,
      isOver: false,
    };
  }
  return {
    text: `${hours} giờ ${minutes} phút`,
    urgent: false,
    isOver: false,
  };
}

function formatFullDate(isoDate: string): string {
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

export const BuyerRequestDetail: React.FC<BuyerRequestDetailProps> = ({
  requestId,
  adapter,
  buyerId = 'buyer-synth-01',
  onBack,
  onUpdated,
  className = '',
}) => {
  const effectiveAdapter = useMemo(() => adapter ?? defaultMockAdapter, [adapter]);

  const [request, setRequest] = useState<PurchaseRequest | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [conflictError, setConflictError] = useState<string | null>(null);

  // Countdown timer trigger
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Modal states
  const [showConfirmQuoteDialog, setShowConfirmQuoteDialog] = useState<boolean>(false);
  const [isConfirmingQuote, setIsConfirmingQuote] = useState<boolean>(false);
  const [hasAgreedTerms, setHasAgreedTerms] = useState<boolean>(false);

  const [showCancelDialog, setShowCancelDialog] = useState<boolean>(false);
  const [isCanceling, setIsCanceling] = useState<boolean>(false);

  const [showDeliveryModal, setShowDeliveryModal] = useState<boolean>(false);
  const [isUpdatingDelivery, setIsUpdatingDelivery] = useState<boolean>(false);
  const [deliveryFormData, setDeliveryFormData] = useState<{
    requiresDeliveryAddress: boolean;
    name: string;
    phone: string;
    deliveryAddress: string;
    instructions: string;
  }>({
    requiresDeliveryAddress: true,
    name: 'Nguyễn Thị Hương',
    phone: '0901234567',
    deliveryAddress: 'Số 123 Đường Cầu Giấy, Phường Quan Hoa, Cầu Giấy, Hà Nội',
    instructions: '',
  });

  const [withdrawTarget, setWithdrawTarget] = useState<'CONFIRMATION' | 'CONTACT' | null>(null);
  const [isWithdrawing, setIsWithdrawing] = useState<boolean>(false);

  // Load details
  const loadDetail = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setConflictError(null);
    try {
      const data = await effectiveAdapter.getBuyerRequestDetail(buyerId, requestId);
      setRequest(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Không thể tải chi tiết yêu cầu';
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [effectiveAdapter, buyerId, requestId]);

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const data = await effectiveAdapter.getBuyerRequestDetail(buyerId, requestId);
        if (!ignore) {
          setRequest(data);
          setIsLoading(false);
        }
      } catch (err: unknown) {
        if (!ignore) {
          const message = err instanceof Error ? err.message : 'Không thể tải chi tiết yêu cầu';
          setError(message);
          toast.error(message);
          setIsLoading(false);
        }
      }
    })();
    return () => {
      ignore = true;
    };
  }, [effectiveAdapter, buyerId, requestId]);

  // Handle Confirm Quote
  const handleConfirmQuote = async () => {
    if (!request || !request.quote) return;
    if (!hasAgreedTerms) {
      toast.warning('Vui lòng đánh dấu đồng ý với điều khoản giao dịch trước khi xác nhận.');
      return;
    }

    setIsConfirmingQuote(true);
    setConflictError(null);
    try {
      const selection = await effectiveAdapter.getBuyerConfirmationSelection(buyerId, request.id);
      if (!selection || !request.quoteFingerprint) {
        throw new PurchaseRequestConflictError('Cần lựa chọn giao nhận và báo giá hiện tại trước khi xác nhận.');
      }
      const updated = await effectiveAdapter.confirmBuyerQuote(buyerId, request.id, {
        expectedVersion: request.version,
        expectedQuoteRevision: request.quoteRevision,
        expectedQuoteFingerprint: request.quoteFingerprint,
        expectedSelectionId: selection.id,
        expectedSelectionVersion: selection.version,
        confirmationGiven: true,
        policyVersion: CONTACT_POLICY_VERSION,
      });
      setRequest(updated);
      setShowConfirmQuoteDialog(false);
      onUpdated?.(updated);
      toast.success('Đã xác nhận báo giá thành công! Đang chờ người bán chuẩn bị hàng.');
    } catch (err: unknown) {
      if (err instanceof PurchaseRequestConflictError) {
        setConflictError(
          'Báo giá hoặc phiên bản yêu cầu vừa được người bán cập nhật. Vui lòng tải lại dữ liệu mới nhất trước khi xác nhận.'
        );
        setShowConfirmQuoteDialog(false);
        toast.error('Báo giá đã thay đổi bởi người bán. Vui lòng xem lại điều khoản mới.');
      } else {
        const msg = err instanceof Error ? err.message : 'Không thể xác nhận báo giá';
        toast.error(msg);
      }
    } finally {
      setIsConfirmingQuote(false);
    }
  };

  // Handle Cancel Request
  const handleCancelRequest = async () => {
    if (!request) return;
    setIsCanceling(true);
    try {
      const updated = await effectiveAdapter.cancelBuyerRequest(buyerId, request.id);
      setRequest(updated);
      setShowCancelDialog(false);
      onUpdated?.(updated);
      toast.success('Đã hủy yêu cầu mua hàng thành công.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể hủy yêu cầu mua';
      toast.error(msg);
    } finally {
      setIsCanceling(false);
    }
  };

  // Handle Update Delivery Selection
  const handleUpdateDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!request) return;

    if (deliveryFormData.requiresDeliveryAddress && !deliveryFormData.deliveryAddress.trim()) {
      toast.warning('Vui lòng nhập địa chỉ giao hàng cụ thể.');
      return;
    }
    if (!deliveryFormData.name.trim() || !deliveryFormData.phone.trim()) {
      toast.warning('Vui lòng nhập họ tên và số điện thoại liên hệ.');
      return;
    }

    setIsUpdatingDelivery(true);
    setConflictError(null);
    try {
      // 1. Stage selection securely
      const payload: ContactPayload = {
        name: deliveryFormData.name.trim(),
        phone: deliveryFormData.phone.trim(),
        requiresDeliveryAddress: deliveryFormData.requiresDeliveryAddress,
        deliveryAddress: deliveryFormData.requiresDeliveryAddress
          ? deliveryFormData.deliveryAddress.trim()
          : undefined,
        instructions: deliveryFormData.instructions.trim() || undefined,
      };

      const staged = await effectiveAdapter.stageSelection(
        buyerId,
        request.id,
        'buyer',
        payload
      );

      // 2. Update buyer delivery selection on request
      const updated = await effectiveAdapter.updateBuyerDeliverySelection(
        buyerId,
        request.id,
        {
          expectedVersion: request.version,
          expectedQuoteRevision: request.quoteRevision,
          selectionId: staged.id,
          selectionVersion: staged.version,
          recipientKind: 'SELF',
          selfDeclared: true,
          consentGiven: true,
          policyVersion: CONTACT_POLICY_VERSION,
        }
      );

      setRequest(updated);
      setShowDeliveryModal(false);
      onUpdated?.(updated);
      toast.success(
        'Đã cập nhật thông tin nhận hàng! Báo giá cũ đã được đặt lại để người bán tính lại phí.'
      );
    } catch (err: unknown) {
      if (err instanceof PurchaseRequestConflictError) {
        setConflictError(
          'Yêu cầu mua hàng đã được cập nhật bởi phiên làm việc khác. Vui lòng tải lại trang.'
        );
        setShowDeliveryModal(false);
        toast.error('Dữ liệu phiên bản không khớp. Vui lòng tải lại.');
      } else {
        const msg = err instanceof Error ? err.message : 'Không thể cập nhật thông tin nhận hàng';
        toast.error(msg);
      }
    } finally {
      setIsUpdatingDelivery(false);
    }
  };

  // Handle Withdraw Consent
  const handleWithdrawConsent = async () => {
    if (!request || !withdrawTarget) return;
    setIsWithdrawing(true);
    setConflictError(null);
    try {
      const updated = await effectiveAdapter.withdrawConsent(
        buyerId,
        request.id,
        {
          expectedVersion: request.version,
          expectedQuoteRevision: request.quoteRevision,
          target: withdrawTarget,
        },
        'buyer'
      );
      setRequest(updated);
      setWithdrawTarget(null);
      onUpdated?.(updated);
      if (withdrawTarget === 'CONFIRMATION') {
        toast.success('Đã rút lại xác nhận báo giá. Yêu cầu trở về trạng thái chờ bạn xác nhận.');
      } else {
        toast.success('Đã rút lại quyền liên lạc. Toàn bộ báo giá hiện tại đã bị hủy hiệu lực.');
      }
    } catch (err: unknown) {
      if (err instanceof PurchaseRequestConflictError) {
        setConflictError('Phiên bản yêu cầu đã thay đổi. Vui lòng tải lại báo giá mới.');
        setWithdrawTarget(null);
        toast.error('Phiên bản yêu cầu đã thay đổi.');
      } else {
        const msg = err instanceof Error ? err.message : 'Không thể rút lại sự đồng ý';
        toast.error(msg);
      }
    } finally {
      setIsWithdrawing(false);
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className={`space-y-6 ${className}`}>
        <div className="flex items-center gap-3">
          <div className="h-9 w-24 bg-slate-200 rounded-lg animate-pulse" />
          <div className="h-6 w-48 bg-slate-200 rounded animate-pulse" />
        </div>
        <div className="p-6 rounded-2xl border border-slate-200 bg-white space-y-4 animate-pulse">
          <div className="h-6 w-1/3 bg-slate-200 rounded" />
          <div className="h-20 bg-slate-100 rounded-xl" />
          <div className="h-40 bg-slate-100 rounded-xl" />
        </div>
      </div>
    );
  }

  // Error state
  if (error || !request) {
    return (
      <div className={`p-8 rounded-2xl border border-red-200 bg-red-50 text-center space-y-4 ${className}`}>
        <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-red-900 font-['Baloo_Bhaijaan_2']">
            Không thể tải thông tin yêu cầu mua
          </h3>
          <p className="text-sm text-red-700 font-sans">
            {error ?? 'Yêu cầu không tồn tại hoặc bạn không có quyền xem thông tin này.'}
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Quay lại danh sách
            </button>
          )}
          <button
            type="button"
            onClick={loadDetail}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#c7446b] hover:bg-[#b8325b] rounded-lg transition-colors cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  // Dependent computations
  void nowTick; // Keep timer active
  const countdown = formatCountdown(request.expiresAt, request.effectiveExpired || request.status === 'EXPIRED');
  const isTerminal = ['REJECTED', 'CANCELLED', 'EXPIRED'].includes(request.status) || request.effectiveExpired;
  const isPending = request.status === 'PENDING' && !request.effectiveExpired;
  const hasNewQuoteWaitingConfirm =
    isPending &&
    request.quoteRevision > 0 &&
    request.quote !== null &&
    !request.buyerConfirmed;
  const canCancel = isPending;

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Top Navigation & Header */}
      <div className="space-y-3">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#c7446b] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại danh sách yêu cầu</span>
          </button>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold text-slate-900 font-['Baloo_Bhaijaan_2'] tracking-normal">
                Yêu cầu mua hàng #{request.id}
              </h2>
              <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                v{request.version}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5 font-sans">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Khởi tạo lúc: {formatFullDate(request.createdAt)}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <RequestStatusBadge
              status={request.status as PurchaseRequestStatus}
              effectiveExpired={request.effectiveExpired}
            />
            <button
              type="button"
              onClick={loadDetail}
              title="Tải lại chi tiết"
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 409 Conflict Banner */}
      {conflictError && (
        <div className="p-4 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold">Cảnh báo đồng bộ báo giá (409 Conflict)</p>
              <p className="text-xs text-amber-800 mt-0.5">{conflictError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadDetail}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-600 text-white hover:bg-amber-700 transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Tải lại báo giá mới</span>
          </button>
        </div>
      )}

      {/* 48h Expiration Countdown Card */}
      <div className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        countdown.isOver
          ? 'bg-gray-50 border-gray-200 text-gray-700'
          : countdown.urgent
          ? 'bg-amber-50 border-amber-300 text-amber-900'
          : 'bg-[#fff7f9] border-[#fbd8e0] text-slate-800'
      }`}>
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            countdown.isOver
              ? 'bg-gray-200 text-gray-600'
              : countdown.urgent
              ? 'bg-amber-200 text-amber-800 animate-pulse'
              : 'bg-[#fbd8e0] text-[#c7446b]'
          }`}>
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Thời hạn hiệu lực thương lượng 48h:</div>
            <div className="text-sm font-semibold flex items-center gap-2">
              <span>{countdown.text}</span>
              <span className="text-xs font-normal text-slate-400">
                (Hạn chót: {formatFullDate(request.expiresAt)})
              </span>
            </div>
          </div>
        </div>

        {isPending && !countdown.isOver && (
          <span className="text-xs px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600 self-start sm:self-auto">
            Tự động hủy nếu hai bên không chốt trong 48h
          </span>
        )}
      </div>

      {/* Terminal state banners with guidance */}
      {isTerminal && (
        <div className="rounded-xl border p-4.5 space-y-2">
          {request.status === 'REJECTED' && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <XCircle className="w-5 h-5 text-red-600" />
                <span>Người bán đã từ chối yêu cầu mua này</span>
              </div>
              <p className="text-xs text-red-800 leading-relaxed font-sans">
                Người bán không thể cung cấp sản phẩm hoặc không thỏa thuận được phương thức vận chuyển phù hợp. Bạn không bị mất bất kỳ chi phí nào.
              </p>
              <div className="pt-2 text-xs text-slate-600">
                Gợi ý: Bạn có thể tìm kiếm sản phẩm tương tự từ các người bán khác trên Mamihub.
              </div>
            </div>
          )}

          {request.status === 'CANCELLED' && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <X className="w-5 h-5 text-slate-600" />
                <span>Yêu cầu mua hàng đã được bạn hủy bỏ</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed font-sans">
                Giao dịch thương lượng đã kết thúc theo quyết định của bạn. Toàn bộ thông tin liên lạc được bảo vệ an toàn.
              </p>
            </div>
          )}

          {(request.status === 'EXPIRED' || request.effectiveExpired) && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Clock className="w-5 h-5 text-amber-600" />
                <span>Yêu cầu đã quá hạn thời gian hiệu lực (48 giờ)</span>
              </div>
              <p className="text-xs text-amber-800 leading-relaxed font-sans">
                Do quá 48 giờ mà thỏa thuận chưa hoàn tất, hệ thống đã tự động đóng yêu cầu để bảo đảm quyền lợi đôi bên. Bạn có thể gửi lại yêu cầu mới nếu người bán vẫn còn sản phẩm.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Progress Timeline */}
      <TimelineStatus request={request} />

      {/* Product Summary Card */}
      <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
          Thông tin sản phẩm đăng ký mua
        </h4>

        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-4">
            <img
              src={request.product.image}
              alt={request.product.name}
              className="w-20 h-20 rounded-xl object-cover border border-slate-100 bg-slate-50 shrink-0"
            />
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-slate-900">
                {request.product.name}
              </h3>
              <p className="text-xs text-slate-500">Mã sản phẩm: #{request.product.id}</p>
              <div className="text-xs text-slate-600 flex items-center gap-3 pt-1">
                <span>Số lượng: <strong className="text-slate-900">{request.quantity}</strong></span>
                <span>•</span>
                <span>Đơn giá: <strong className="text-slate-900">{formatCurrency(request.unitPrice)}</strong></span>
              </div>
            </div>
          </div>

          <div className="sm:text-right shrink-0">
            <span className="text-xs text-slate-500 block">Tiền hàng (tạm tính):</span>
            <span className="text-lg font-bold text-slate-900">
              {formatCurrency(request.unitPrice * request.quantity)}
            </span>
          </div>
        </div>

        {/* Delivery Area */}
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
          <span>Khu vực giao dịch đã chọn:</span>
          <span className="font-medium text-slate-800">
            Tỉnh/TP mã {request.deliveryArea.provinceCode ?? 'N/A'}, Phường/Xã mã {request.deliveryArea.wardCode ?? 'N/A'}
          </span>
        </div>
      </div>

      {/* Quote Summary Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 font-['Baloo_Bhaijaan_2']">
            Báo giá và điều khoản vận chuyển từ người bán
          </h3>
        </div>

        <QuoteSummaryCard request={request} />

        {/* Prominent CTA for Confirming New Quote */}
        {hasNewQuoteWaitingConfirm && (
          <div className="p-4 sm:p-5 rounded-2xl border-2 border-[#f17899] bg-[#fff7f9] shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#fbd8e0] text-[#c7446b] flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-base font-bold text-slate-900 font-['Baloo_Bhaijaan_2']">
                  Người bán đã gửi báo giá (Phiên bản #{request.quoteRevision})
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 font-sans leading-relaxed">
                  Vui lòng kiểm tra kỹ phương thức giao hàng, phí vận chuyển thỏa thuận và điều khoản thu tiền COD trước khi xác nhận. Sau khi bạn xác nhận, người bán sẽ chuẩn bị hàng.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
              {canCancel && (
                <button
                  type="button"
                  onClick={() => setShowCancelDialog(true)}
                  className="px-4 py-2.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-xl border border-slate-200 transition-colors cursor-pointer"
                >
                  Không đồng ý & Hủy yêu cầu
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setHasAgreedTerms(false);
                  setShowConfirmQuoteDialog(true);
                }}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold rounded-xl bg-[#c7446b] hover:bg-[#b8325b] text-white shadow-md transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Xác nhận báo giá & Điều khoản COD</span>
              </button>
            </div>
          </div>
        )}

        {/* Note if buyer already confirmed quote */}
        {request.buyerConfirmed && isPending && (
          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-semibold text-emerald-950">
                  Bạn đã xác nhận điều khoản báo giá COD (#{request.quoteRevision})
                </p>
                <p className="text-emerald-800">
                  Đang chờ người bán chấp nhận chính thức và chuẩn bị hàng theo thỏa thuận. Bạn có quyền rút lại xác nhận nếu cần thay đổi kế hoạch.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Own Delivery Information Management Card */}
      <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h4 className="text-sm font-bold text-slate-900 font-['Baloo_Bhaijaan_2'] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#c7446b]" />
              <span>Thông tin nhận hàng của bạn</span>
            </h4>
            <p className="text-xs text-slate-500 font-sans mt-0.5">
              Bảo mật theo tiêu chuẩn Privacy-L2 (Đối tác chỉ xem được thông tin liên lạc khi đơn được chấp nhận chính thức).
            </p>
          </div>

          {isPending && (
            <button
              type="button"
              onClick={() => setShowDeliveryModal(true)}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#fbd8e0] hover:bg-[#f7b0c2] text-[#0f172a] transition-colors cursor-pointer self-start sm:self-auto"
            >
              Cập nhật thông tin nhận hàng
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-100">
            <span className="text-slate-500 font-medium">Hình thức nhận hàng mong muốn:</span>
            <p className="font-semibold text-slate-800">
              {deliveryFormData.requiresDeliveryAddress
                ? 'Giao hàng tận nhà (Cần địa chỉ cụ thể)'
                : 'Gặp mặt trực tiếp tại điểm hẹn (Không cần địa chỉ nhà)'}
            </p>
          </div>

          <div className="space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-100">
            <span className="text-slate-500 font-medium">Trạng thái bảo mật thông tin liên lạc:</span>
            <p className="font-semibold text-emerald-700 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              <span>Được mã hóa an toàn • Đã cấp quyền staging</span>
            </p>
          </div>
        </div>
      </div>

      {/* Consent Withdrawal Controls Card */}
      {isPending && (
        <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
          <div className="pb-2 border-b border-slate-100">
            <h4 className="text-sm font-bold text-slate-900 font-['Baloo_Bhaijaan_2'] flex items-center gap-2">
              <Lock className="w-4 h-4 text-slate-600" />
              <span>Quyền riêng tư & Quản lý sự đồng ý (Consent Controls)</span>
            </h4>
            <p className="text-xs text-slate-500 font-sans mt-0.5">
              Bạn có toàn quyền kiểm soát và rút lại sự đồng ý trước khi đơn hàng chuyển sang trạng thái chấp nhận chính thức.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {request.buyerConfirmed && (
              <button
                type="button"
                onClick={() => setWithdrawTarget('CONFIRMATION')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5 text-slate-500" />
                <span>Rút lại xác nhận báo giá (Giữ yêu cầu PENDING)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setWithdrawTarget('CONTACT')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
              <span>Rút lại quyền liên lạc (Hủy hiệu lực báo giá)</span>
            </button>

            {canCancel && (
              <button
                type="button"
                onClick={() => setShowCancelDialog(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors cursor-pointer ml-auto"
              >
                <X className="w-3.5 h-3.5" />
                <span>Hủy yêu cầu mua hàng</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Privacy Disclaimer */}
      <ConsentDisclaimer variant="full" />

      {/* DIALOG 1: Confirm Quote Modal */}
      <Dialog open={showConfirmQuoteDialog} onOpenChange={setShowConfirmQuoteDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-['Baloo_Bhaijaan_2'] text-xl text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#c7446b]" />
              <span>Xác nhận báo giá & Điều khoản giao dịch</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Vui lòng xem lại thông tin chi phí và phương thức giao nhận trước khi đồng ý.
            </DialogDescription>
          </DialogHeader>

          {request.quote && (
            <div className="space-y-4 py-2 text-xs">
              {/* Cost breakdown */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex justify-between text-slate-600">
                  <span>Tiền sản phẩm ({request.quantity} x {formatCurrency(request.unitPrice)}):</span>
                  <span className="font-medium text-slate-900">{formatCurrency(request.quote.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Phí vận chuyển thỏa thuận:</span>
                  <span className="font-medium text-slate-900">
                    {request.quote.shippingFee > 0 ? formatCurrency(request.quote.shippingFee) : '0 đ'}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline text-sm">
                  <span className="font-bold text-slate-900">Tổng thanh toán dự kiến (COD):</span>
                  <span className="text-base font-bold text-[#c7446b]">
                    {formatCurrency(request.quote.total)}
                  </span>
                </div>
              </div>

              {/* Delivery & Collection Notes */}
              <div className="bg-amber-50 p-3.5 rounded-xl border border-amber-200 text-amber-900 space-y-2">
                <div className="font-semibold flex items-center gap-1.5 text-amber-950">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Hình thức thu tiền: COD khi nhận hàng</span>
                </div>
                <p className="leading-relaxed">
                  {request.quote.collectionTerms?.collector === 'CARRIER'
                    ? 'Bưu tá/shipper của đơn vị vận chuyển sẽ thu hộ toàn bộ tổng tiền khi giao hàng đến tay bạn. Bạn KHÔNG phải chuyển khoản trước.'
                    : 'Người bán sẽ trực tiếp giao sản phẩm và thu tiền mặt/chuyển khoản tại điểm hẹn.'}
                </p>
                <p className="font-semibold text-amber-950 pt-1 border-t border-amber-200/80">
                  Lưu ý: Xác nhận báo giá chưa phải là đã thanh toán. Bạn chỉ thanh toán tiền sau khi kiểm tra hàng hóa thực tế.
                </p>
              </div>

              {/* Checkbox agreement */}
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasAgreedTerms}
                  onChange={(e) => setHasAgreedTerms(e.target.checked)}
                  className="mt-0.5 rounded text-[#c7446b] focus:ring-[#c7446b]"
                />
                <span className="text-xs text-slate-700 leading-relaxed select-none">
                  Tôi đã đọc kỹ chi phí, đồng ý với phương thức giao hàng và điều khoản thu tiền COD theo chính sách{' '}
                  <span className="font-mono font-medium text-slate-900">{CONTACT_POLICY_VERSION}</span>.
                </span>
              </label>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <button
              type="button"
              onClick={() => setShowConfirmQuoteDialog(false)}
              disabled={isConfirmingQuote}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Xem lại sau
            </button>
            <button
              type="button"
              onClick={handleConfirmQuote}
              disabled={isConfirmingQuote || !hasAgreedTerms}
              className="px-5 py-2 text-xs font-semibold rounded-lg bg-[#c7446b] hover:bg-[#b8325b] text-white transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5 shadow-sm"
            >
              {isConfirmingQuote ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang ghi nhận...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Đồng ý xác nhận báo giá</span>
                </>
              )}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG 2: Cancel Request Modal */}
      <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-2 mx-auto sm:mx-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <DialogTitle className="font-['Baloo_Bhaijaan_2'] text-xl text-slate-900">
              Hủy yêu cầu mua hàng #{request.id}
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm text-slate-600">
              Bạn có chắc chắn muốn hủy yêu cầu mua sản phẩm <strong className="text-slate-900">{request.product.name}</strong> không?
            </DialogDescription>
          </DialogHeader>

          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-800 space-y-1">
            <p className="font-semibold text-red-900">Cảnh báo:</p>
            <p>• Thao tác hủy yêu cầu không thể hoàn tác.</p>
            <p>• Tiến trình thương lượng cho sản phẩm này sẽ kết thúc ngay lập tức.</p>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <button
              type="button"
              onClick={() => setShowCancelDialog(false)}
              disabled={isCanceling}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Giữ lại yêu cầu
            </button>
            <button
              type="button"
              onClick={handleCancelRequest}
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
                  <span>Xác nhận hủy yêu cầu</span>
                </>
              )}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG 3: Update Delivery Selection Modal */}
      <Dialog open={showDeliveryModal} onOpenChange={setShowDeliveryModal}>
        <DialogContent className="sm:max-w-lg">
          <form onSubmit={handleUpdateDelivery} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="font-['Baloo_Bhaijaan_2'] text-xl text-slate-900 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#c7446b]" />
                <span>Cập nhật thông tin nhận hàng</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-600">
                Lựa chọn phương thức nhận hàng và cập nhật thông tin liên hệ nhận hàng của bạn.
              </DialogDescription>
            </DialogHeader>

            {/* Crucial Warning Box */}
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 text-xs text-amber-900 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-amber-950">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>CẢNH BÁO THAY ĐỔI ĐỊA CHỈ:</span>
              </div>
              <p className="leading-relaxed">
                Khi bạn thay đổi địa chỉ hoặc hình thức nhận hàng, <strong>báo giá trước đó của người bán sẽ bị hủy hiệu lực ngay lập tức</strong>. Người bán sẽ cần tính toán lại chi phí vận chuyển để gửi lại báo giá mới.
              </p>
            </div>

            {/* Delivery Method Choice */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-800 block">
                Hình thức nhận hàng mong muốn:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <label className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-colors ${
                  deliveryFormData.requiresDeliveryAddress
                    ? 'border-[#c7446b] bg-[#fff7f9] text-slate-900'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}>
                  <input
                    type="radio"
                    name="deliveryMethod"
                    checked={deliveryFormData.requiresDeliveryAddress}
                    onChange={() =>
                      setDeliveryFormData((prev) => ({
                        ...prev,
                        requiresDeliveryAddress: true,
                      }))
                    }
                    className="mt-0.5 text-[#c7446b] focus:ring-[#c7446b]"
                  />
                  <div>
                    <span className="font-semibold block">Giao hàng tận nhà</span>
                    <span className="text-[11px] text-slate-500">Người bán hoặc bưu tá giao đến địa chỉ</span>
                  </div>
                </label>

                <label className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-colors ${
                  !deliveryFormData.requiresDeliveryAddress
                    ? 'border-[#c7446b] bg-[#fff7f9] text-slate-900'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}>
                  <input
                    type="radio"
                    name="deliveryMethod"
                    checked={!deliveryFormData.requiresDeliveryAddress}
                    onChange={() =>
                      setDeliveryFormData((prev) => ({
                        ...prev,
                        requiresDeliveryAddress: false,
                      }))
                    }
                    className="mt-0.5 text-[#c7446b] focus:ring-[#c7446b]"
                  />
                  <div>
                    <span className="font-semibold block">Gặp mặt trực tiếp</span>
                    <span className="text-[11px] text-slate-500">Hẹn gặp trao đổi trực tiếp</span>
                  </div>
                </label>
              </div>
            </div>

            {/* Fields */}
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-medium text-slate-700">Họ và tên người nhận *</label>
                  <input
                    type="text"
                    required
                    value={deliveryFormData.name}
                    onChange={(e) =>
                      setDeliveryFormData((prev) => ({ ...prev, name: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:border-[#f17899] focus:outline-hidden text-xs"
                    placeholder="Ví dụ: Nguyễn Thị Hương"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-slate-700">Số điện thoại liên hệ *</label>
                  <input
                    type="tel"
                    required
                    value={deliveryFormData.phone}
                    onChange={(e) =>
                      setDeliveryFormData((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:border-[#f17899] focus:outline-hidden text-xs"
                    placeholder="Ví dụ: 0901234567"
                  />
                </div>
              </div>

              {deliveryFormData.requiresDeliveryAddress && (
                <div className="space-y-1">
                  <label className="font-medium text-slate-700">Địa chỉ giao hàng chi tiết *</label>
                  <textarea
                    rows={2}
                    required
                    value={deliveryFormData.deliveryAddress}
                    onChange={(e) =>
                      setDeliveryFormData((prev) => ({ ...prev, deliveryAddress: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:border-[#f17899] focus:outline-hidden text-xs"
                    placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố..."
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="font-medium text-slate-700">Ghi chú cho người bán (nếu có)</label>
                <input
                  type="text"
                  value={deliveryFormData.instructions}
                  onChange={(e) =>
                    setDeliveryFormData((prev) => ({ ...prev, instructions: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:border-[#f17899] focus:outline-hidden text-xs"
                  placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi đến..."
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <button
                type="button"
                onClick={() => setShowDeliveryModal(false)}
                disabled={isUpdatingDelivery}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={isUpdatingDelivery}
                className="px-5 py-2 text-xs font-semibold rounded-lg bg-[#c7446b] hover:bg-[#b8325b] text-white transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5 shadow-sm"
              >
                {isUpdatingDelivery ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <span>Lưu & Yêu cầu báo giá lại</span>
                )}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG 4: Withdraw Consent Modal */}
      <Dialog
        open={Boolean(withdrawTarget)}
        onOpenChange={(open: boolean) => {
          if (!open) setWithdrawTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mb-2 mx-auto sm:mx-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <DialogTitle className="font-['Baloo_Bhaijaan_2'] text-xl text-slate-900">
              {withdrawTarget === 'CONFIRMATION'
                ? 'Rút lại xác nhận báo giá'
                : 'Rút lại quyền liên lạc (Privacy Consent)'}
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm text-slate-600">
              {withdrawTarget === 'CONFIRMATION'
                ? 'Hành động này sẽ hủy bỏ trạng thái xác nhận của bạn và giữ yêu cầu mua ở trạng thái PENDING để xem xét lại.'
                : 'Hành động này sẽ rút lại sự đồng ý chia sẻ thông tin liên lạc và làm mất hiệu lực toàn bộ báo giá hiện tại.'}
            </DialogDescription>
          </DialogHeader>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 space-y-1">
            <p className="font-semibold text-amber-950">Ảnh hưởng sau khi rút lại:</p>
            {withdrawTarget === 'CONFIRMATION' ? (
              <p>
                • Bạn có thể xác nhận lại sau hoặc thương lượng thêm với người bán. Người bán sẽ chưa thể chốt đơn.
              </p>
            ) : (
              <p>
                • Người bán sẽ không thể xem báo giá cũ và cần lập báo giá mới nếu hai bên muốn tiếp tục.
              </p>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <button
              type="button"
              onClick={() => setWithdrawTarget(null)}
              disabled={isWithdrawing}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              onClick={handleWithdrawConsent}
              disabled={isWithdrawing}
              className="px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
            >
              {isWithdrawing ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang thực hiện...</span>
                </>
              ) : (
                <span>Xác nhận rút lại</span>
              )}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
