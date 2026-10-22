import { LoadingMark } from '../../../components/common/LoadingIndicator';
import { useState, useRef } from 'react';
import { useDemo } from '../../../context/DemoContext';
import type { CheckoutSummaryData } from '../../../types/screens';
import { Button } from '../../../components/ui/button';
import { OrderTotalsSummary } from '../../../components/common/OrderTotalsSummary';
import { Link } from 'react-router';
import { LockKeyhole, AlertCircle, AlertTriangle, ShieldCheck } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatCurrency';

export function CheckoutSummary({ data }: { data: CheckoutSummaryData }) {
  const { placeOrder, account, pending, quoteError, state, mode } = useDemo();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const inFlightRef = useRef(false);

  const hasValidAddress = Boolean(state.address?.id && state.address.id.trim() !== '');
  const hasSelectedItems = account.selected.length > 0;

  const handlePlaceOrder = async () => {
    // In-flight guard prevents duplicate submissions
    if (inFlightRef.current || isSubmitting || pending) return;

    if (!hasValidAddress) {
      setSubmitError('Vui lòng chọn hoặc thêm địa chỉ nhận hàng trước khi đặt đơn.');
      return;
    }

    if (!hasSelectedItems) {
      setSubmitError('Vui lòng chọn ít nhất một sản phẩm trong giỏ hàng để thanh toán.');
      return;
    }

    if (quoteError) {
      setSubmitError(quoteError);
      return;
    }

    setSubmitError(null);
    inFlightRef.current = true;
    setIsSubmitting(true);

    try {
      // API contract strictly expects { addressId, productIds, paymentMethod: 'COD' }
      const result = await placeOrder('COD');
      if (!result) {
        setSubmitError(
          quoteError ||
            'Sản phẩm vừa hết hàng hoặc thông tin đã thay đổi. Vui lòng kiểm tra lại giỏ hàng.'
        );
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Không thể hoàn tất đơn hàng. Vui lòng kiểm tra lại giỏ hàng và thử lại.';
      setSubmitError(message);
    } finally {
      inFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  const isButtonDisabled =
    !hasSelectedItems ||
    pending ||
    isSubmitting ||
    Boolean(quoteError) ||
    !hasValidAddress;

  return (
    <aside className="lg:col-span-4 min-w-0 lg:sticky lg:top-32 space-y-4">
      <OrderTotalsSummary totals={data.totals}>
        <div className="flex items-center justify-between text-xs text-secondary py-1 border-b border-border/40">
          <span>{data.itemCountLabel} sản phẩm</span>
          <span className="font-medium text-on-surface">Thanh toán COD khi nhận</span>
        </div>

        {/* Address Warning */}
        {!hasValidAddress && (
          <div
            role="alert"
            className="rounded-xl bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive font-medium flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>
              {mode === 'api'
                ? 'Thêm hoặc chọn địa chỉ nhận hàng trước khi đặt đơn.'
                : 'Vui lòng cập nhật địa chỉ nhận hàng trước khi đặt đơn.'}
            </span>
          </div>
        )}

        {/* Quote / Out of Stock / Conflict Error */}
        {quoteError && (
          <div
            role="alert"
            className="rounded-xl bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="space-y-1">
              <p className="font-medium">{quoteError}</p>
              <Link to="/cart" className="text-xs text-primary underline block font-semibold">
                Quay lại giỏ hàng để cập nhật
              </Link>
            </div>
          </div>
        )}

        {/* Submit Error */}
        {submitError && !quoteError && (
          <div
            role="alert"
            className="rounded-xl bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="space-y-1">
              <p className="font-medium">{submitError}</p>
              <Link to="/cart" className="text-xs text-primary underline block font-semibold">
                Kiểm tra lại giỏ hàng
              </Link>
            </div>
          </div>
        )}

        {/* Pending Status */}
        {pending && !isSubmitting && (
          <div
            role="status"
            className="rounded-xl bg-secondary-container/40 p-2.5 text-xs text-secondary flex items-center gap-2"
          >
            <LoadingMark className="w-3.5 h-3.5  text-primary shrink-0" />
            <span>Đang cập nhật báo giá và thông tin đơn hàng...</span>
          </div>
        )}

        {/* Submit Button with Loading Spinner & Double-Click Guard */}
        <Button
          className="h-12 w-full rounded-xl font-semibold shadow-sm text-sm"
          disabled={isButtonDisabled}
          onClick={handlePlaceOrder}
        >
          {isSubmitting ? (
            <>
              <LoadingMark className="w-4 h-4  shrink-0" />
              <span>Đang xử lý đặt hàng...</span>
            </>
          ) : pending ? (
            <>
              <LoadingMark className="w-4 h-4  shrink-0" />
              <span>Đang tính toán...</span>
            </>
          ) : (
            <>
              <LockKeyhole size={18} />
              <span>Đặt hàng COD ({formatCurrency(data.totals.total)})</span>
            </>
          )}
        </Button>

        {/* COD Disclaimer */}
        <div className="rounded-xl bg-surface-container-low p-3 space-y-1.5 border border-border/60">
          <div className="flex items-center gap-1.5 text-primary font-semibold text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Cam kết thanh toán COD & Đồng kiểm an toàn</span>
          </div>
          <p className="text-[11px] text-secondary leading-relaxed">
            • Nhận hàng và thanh toán tiền mặt trực tiếp cho shipper.<br />
            • Kiểm tra hàng trước khi nhận, không yêu cầu cọc trước.<br />
            • MamiHub không bao giờ yêu cầu chuyển khoản trước.
          </p>
        </div>

        <p className="text-xs leading-relaxed text-secondary text-center">
          Bằng việc đặt hàng, bạn đồng ý với{' '}
          <Link to="/help#buy" className="text-primary underline font-medium">
            Quy chế MamiHub
          </Link>.
        </p>
      </OrderTotalsSummary>
    </aside>
  );
}