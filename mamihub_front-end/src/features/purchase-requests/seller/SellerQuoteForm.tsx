import { LoadingMark } from '../../../components/common/LoadingIndicator';
import React, { useState } from 'react';
import {
  type PurchaseRequest,
  type DeliveryMethod,
  type CollectionTerms,
  type SellerQuoteInput,
  CONTACT_POLICY_VERSION,
} from '../types';
import {
  defaultMockAdapter,
  PurchaseRequestConflictError,
  PurchaseRequestBadRequestError,
} from '../mock/purchaseRequestMockAdapter';
import { formatCurrency } from '../../../utils/formatCurrency';
import { CollectionTermsNotice } from '../components/CollectionTermsNotice';
import { ConsentDisclaimer } from '../components/ConsentDisclaimer';
import { Truck, Handshake, MapPin, Calculator, ShieldCheck, AlertCircle, Check, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

export interface SellerQuoteFormProps {
  request: PurchaseRequest;
  sellerId?: string;
  adapter?: typeof defaultMockAdapter;
  onSuccess?: (updatedRequest: PurchaseRequest) => void;
  onCancel?: () => void;
  className?: string;
}

export const SellerQuoteForm: React.FC<SellerQuoteFormProps> = ({
  request,
  sellerId = 'seller-synth-01',
  adapter = defaultMockAdapter,
  onSuccess,
  onCancel,
  className = '',
}) => {
  const existingQuote = request.quote;

  // 1. Delivery Method selection
  // Note: Only 'SELLER_DELIVERY' | 'MANUAL_CARRIER' exist in enum. No 'PICKUP' enum!
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>(
    existingQuote?.deliveryMethod || 'SELLER_DELIVERY'
  );

  // For SELLER_DELIVERY: true = Direct delivery to address, false = Meet in person (no home address needed)
  // For MANUAL_CARRIER: strictly must be true
  const [requiresDeliveryAddress, setRequiresDeliveryAddress] = useState<boolean>(
    existingQuote?.requiresDeliveryAddress ?? (deliveryMethod === 'MANUAL_CARRIER')
  );

  // 2. Shipping Fee input
  // Never default to 30,000đ legacy! Let seller input or choose clear presets (0đ for meeting, etc.)
  const [shippingFeeInput, setShippingFeeInput] = useState<string>(
    existingQuote ? String(existingQuote.shippingFee) : '0'
  );

  // 3. Policy & Consent checkbox
  const [consentGiven, setConsentGiven] = useState<boolean>(false);

  // 4. Submission & error states
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Derived financial calculations
  const parsedShippingFee = Math.max(0, Math.floor(Number(shippingFeeInput) || 0));
  const subtotal = request.unitPrice * request.quantity;
  const grandTotal = subtotal + parsedShippingFee;

  // Effective collection terms according to business model
  const currentCollectionTerms: CollectionTerms =
    deliveryMethod === 'MANUAL_CARRIER'
      ? {
          collector: 'CARRIER',
          carrierCodSupportedDeclared: true,
          sellerAdvancesShipping: true,
          buyerPaysConfirmedTotal: true,
        }
      : {
          collector: 'SELLER',
          sellerAdvancesShipping: true,
          buyerPaysConfirmedTotal: true,
        };

  // Quick preset buttons for shipping fee
  const shippingPresets = [
    { label: '0 đ (Gặp mặt / Miễn phí)', value: 0 },
    { label: '15.000 đ (Nội thành gần)', value: 15000 },
    { label: '25.000 đ (Tiêu chuẩn)', value: 25000 },
    { label: '35.000 đ (Bưu điện / Xa)', value: 35000 },
  ];

  const handleDeliveryMethodChange = (method: DeliveryMethod) => {
    setDeliveryMethod(method);
    setFormError(null);
    if (method === 'MANUAL_CARRIER') {
      // Manual carrier always requires full delivery address
      setRequiresDeliveryAddress(true);
      if (parsedShippingFee === 0) {
        setShippingFeeInput('25000');
      }
    } else {
      // Default to meeting mode (0đ) if changing to direct delivery
      if (parsedShippingFee === 25000) {
        setShippingFeeInput('0');
      }
    }
  };

  const handleRequiresAddressToggle = (val: boolean) => {
    if (deliveryMethod === 'MANUAL_CARRIER') {
      // Cannot disable address for carrier shipping
      return;
    }
    setRequiresDeliveryAddress(val);
    if (!val && parsedShippingFee > 0) {
      // Gợi ý miễn phí vận chuyển nếu hẹn gặp trực tiếp
      setShippingFeeInput('0');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validation
    const rawFee = Number(shippingFeeInput.trim());
    if (isNaN(rawFee) || rawFee < 0 || !Number.isInteger(rawFee)) {
      setFormError('Phí vận chuyển phải là số nguyên lớn hơn hoặc bằng 0.');
      return;
    }

    if (deliveryMethod === 'MANUAL_CARRIER' && !requiresDeliveryAddress) {
      setFormError('Giao hàng qua đơn vị vận chuyển bắt buộc cần địa chỉ nhận hàng của người mua.');
      return;
    }

    if (!consentGiven) {
      setFormError('Vui lòng tích chọn đồng ý cam kết điều khoản bảo mật liên lạc và quy tắc COD.');
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Stage seller contact selection
      const stagedSelection = await adapter.stageSelection(
        sellerId,
        request.id,
        'seller',
        {
          name: 'Người bán MamiHub (Synthetic)',
          phone: '0987654321',
          requiresDeliveryAddress,
        }
      );

      // 2. Prepare quote input
      const quoteInput: SellerQuoteInput = {
        expectedVersion: request.version,
        expectedQuoteRevision: request.quoteRevision,
        deliveryMethod,
        requiresDeliveryAddress,
        shippingFee: rawFee,
        collectionTerms: currentCollectionTerms,
        selectionId: stagedSelection.id,
        selectionVersion: stagedSelection.version,
        consentGiven: true,
        policyVersion: CONTACT_POLICY_VERSION,
      };

      // 3. Submit to adapter
      const updated = await adapter.quoteSellerRequest(sellerId, request.id, quoteInput);

      if (request.quoteRevision === 0) {
        toast.success('Đã gửi báo giá thành công cho người mua!');
      } else {
        toast.success(`Đã cập nhật báo giá (Lần #${updated.quoteRevision}) thành công!`);
      }

      if (onSuccess) {
        onSuccess(updated);
      }
    } catch (err: unknown) {
      if (err instanceof PurchaseRequestConflictError) {
        setFormError('Xung đột dữ liệu: Yêu cầu đã được cập nhật hoặc người mua đã hủy. Vui lòng tải lại trang.');
        toast.error('Báo giá thất bại do dữ liệu yêu cầu đã thay đổi.');
      } else if (err instanceof PurchaseRequestBadRequestError) {
        setFormError(err.message);
        toast.error(err.message);
      } else if (err instanceof Error) {
        setFormError(err.message);
        toast.error(err.message);
      } else {
        setFormError('Có lỗi không xác định xảy ra khi gửi báo giá.');
        toast.error('Có lỗi xảy ra, vui lòng thử lại.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isEditing = request.quoteRevision > 0;

  return (
    <form
      onSubmit={handleSubmit}
      className={`bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-6 shadow-xs font-sans ${className}`}
    >
      {/* Header */}
      <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h3 className="font-display font-semibold text-lg sm:text-xl text-slate-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#c7446b]" />
            {isEditing ? `Cập nhật báo giá (#${request.quoteRevision + 1})` : 'Thiết lập báo giá cho người mua'}
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Chọn phương thức bàn giao và chi phí vận chuyển phù hợp với vị trí của bạn và người mua.
          </p>
        </div>
        <div className="text-right">
          <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
            Mã yêu cầu: <strong className="font-mono">{request.id}</strong>
          </span>
        </div>
      </div>

      {/* Error Banner */}
      {formError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5 animate-in fade-in-50">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-medium leading-relaxed">{formError}</div>
        </div>
      )}

      {/* 1. Chọn phương thức giao hàng */}
      <div className="space-y-3">
        <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider">
          1. Phương thức giao hàng & bàn giao <span className="text-red-500">*</span>
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Card: SELLER_DELIVERY */}
          <div
            onClick={() => handleDeliveryMethodChange('SELLER_DELIVERY')}
            className={`p-4 rounded-xl border cursor-pointer transition-all ${
              deliveryMethod === 'SELLER_DELIVERY'
                ? 'border-[#c7446b] bg-pink-50/40 ring-2 ring-[#c7446b]/20'
                : 'border-slate-200 hover:border-slate-300 bg-white'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    deliveryMethod === 'SELLER_DELIVERY'
                      ? 'bg-[#c7446b] text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Handshake className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">Người bán tự giao / Gặp mặt</h4>
                  <p className="text-[11px] text-slate-500">Người bán trực tiếp bàn giao sản phẩm</p>
                </div>
              </div>
              <input
                type="radio"
                name="deliveryMethod"
                checked={deliveryMethod === 'SELLER_DELIVERY'}
                onChange={() => handleDeliveryMethodChange('SELLER_DELIVERY')}
                className="mt-1 text-[#c7446b] focus:ring-[#c7446b]"
              />
            </div>

            {/* Sub-options when SELLER_DELIVERY selected */}
            {deliveryMethod === 'SELLER_DELIVERY' && (
              <div className="mt-4 pt-3 border-t border-pink-100 space-y-2">
                <span className="text-[11px] font-medium text-slate-600 block">Hình thức bàn giao cụ thể:</span>
                <div className="grid grid-cols-1 gap-2">
                  <label
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRequiresAddressToggle(false);
                    }}
                    className={`flex items-center gap-2.5 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                      !requiresDeliveryAddress
                        ? 'bg-white border-emerald-400 text-emerald-950 font-medium'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <input
                      type="radio"
                      name="handoverMode"
                      checked={!requiresDeliveryAddress}
                      onChange={() => handleRequiresAddressToggle(false)}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    <Handshake className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Gặp mặt tại điểm hẹn chung (Không cần địa chỉ nhà riêng)</span>
                  </label>

                  <label
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRequiresAddressToggle(true);
                    }}
                    className={`flex items-center gap-2.5 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                      requiresDeliveryAddress
                        ? 'bg-white border-blue-400 text-blue-950 font-medium'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <input
                      type="radio"
                      name="handoverMode"
                      checked={requiresDeliveryAddress}
                      onChange={() => handleRequiresAddressToggle(true)}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>Người bán mang đến tận nhà người mua (Yêu cầu địa chỉ nhận hàng)</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Card: MANUAL_CARRIER */}
          <div
            onClick={() => handleDeliveryMethodChange('MANUAL_CARRIER')}
            className={`p-4 rounded-xl border cursor-pointer transition-all ${
              deliveryMethod === 'MANUAL_CARRIER'
                ? 'border-[#c7446b] bg-pink-50/40 ring-2 ring-[#c7446b]/20'
                : 'border-slate-200 hover:border-slate-300 bg-white'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    deliveryMethod === 'MANUAL_CARRIER'
                      ? 'bg-[#c7446b] text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">Gửi qua đơn vị vận chuyển</h4>
                  <p className="text-[11px] text-slate-500">Bưu cục, shipper, Giao Hàng Nhanh, Viettel Post</p>
                </div>
              </div>
              <input
                type="radio"
                name="deliveryMethod"
                checked={deliveryMethod === 'MANUAL_CARRIER'}
                onChange={() => handleDeliveryMethodChange('MANUAL_CARRIER')}
                className="mt-1 text-[#c7446b] focus:ring-[#c7446b]"
              />
            </div>

            {deliveryMethod === 'MANUAL_CARRIER' && (
              <div className="mt-4 pt-3 border-t border-pink-100">
                <div className="flex items-center gap-2 text-xs text-purple-900 bg-purple-50 p-2.5 rounded-lg border border-purple-200">
                  <MapPin className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                  <span>
                    Bắt buộc: Người mua phải cung cấp địa chỉ nhận hàng tận nơi. Đơn vị vận chuyển sẽ thu COD.
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Ô nhập phí vận chuyển */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider">
            2. Phí vận chuyển (VNĐ) <span className="text-red-500">*</span>
          </label>
          <span className="text-[11px] text-slate-500">Nhập 0 đ nếu miễn phí hoặc gặp mặt trực tiếp</span>
        </div>

        <div className="relative rounded-lg shadow-2xs">
          <input
            type="number"
            min="0"
            step="1000"
            value={shippingFeeInput}
            onChange={(e) => {
              setShippingFeeInput(e.target.value);
              setFormError(null);
            }}
            placeholder="Ví dụ: 0 hoặc 25000"
            className="w-full rounded-xl border border-slate-300 py-2.5 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[#f17899] focus:ring-2 focus:ring-[#f17899]/20 font-medium"
          />
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
            <span className="text-xs font-semibold text-slate-500">VNĐ</span>
          </div>
        </div>

        {/* Preset suggestions */}
        <div className="flex flex-wrap gap-2 pt-1">
          <span className="text-[11px] text-slate-500 self-center mr-1">Gợi ý nhanh:</span>
          {shippingPresets.map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() => {
                setShippingFeeInput(String(preset.value));
                setFormError(null);
              }}
              className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                parsedShippingFee === preset.value
                  ? 'bg-[#c7446b] text-white border-[#c7446b] font-medium'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Bảng tính giá thời gian thực (Live Preview Calculation) */}
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
        <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2.5">
          <Calculator className="w-4 h-4 text-slate-600" />
          <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
            Bản tính chi phí thời gian thực (Live Preview)
          </h4>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>
              Tiền hàng ({formatCurrency(request.unitPrice)} × {request.quantity} sản phẩm):
            </span>
            <span className="font-semibold text-slate-900">{formatCurrency(subtotal)}</span>
          </div>

          <div className="flex justify-between text-slate-600">
            <span>Phí vận chuyển báo giá:</span>
            <span className="font-semibold text-slate-900">
              {parsedShippingFee > 0 ? formatCurrency(parsedShippingFee) : '0 đ (Miễn phí)'}
            </span>
          </div>

          <div className="flex justify-between text-slate-500">
            <span>Chiết khấu / Giảm giá:</span>
            <span>0 đ</span>
          </div>

          <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline">
            <div>
              <span className="text-xs font-bold text-slate-900">Tổng số tiền người mua sẽ trả khi nhận hàng (COD):</span>
              <p className="text-[11px] text-slate-500">Được chốt cố định trong chữ ký thỏa thuận</p>
            </div>
            <span className="text-base sm:text-lg font-bold text-[#c7446b]">
              {formatCurrency(grandTotal)}
            </span>
          </div>
        </div>

        {/* Collection Terms Notice */}
        <div className="pt-2">
          <CollectionTermsNotice terms={currentCollectionTerms} />
        </div>
      </div>

      {/* 4. Cam kết bảo mật & Điều khoản */}
      <div className="space-y-3 pt-1">
        <label className="flex items-start gap-3 p-3.5 rounded-xl border border-blue-200 bg-blue-50/50 cursor-pointer hover:bg-blue-50 transition-colors">
          <input
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => {
              setConsentGiven(e.target.checked);
              setFormError(null);
            }}
            className="mt-0.5 rounded text-[#c7446b] focus:ring-[#c7446b] w-4 h-4"
          />
          <div className="text-xs leading-relaxed text-slate-700">
            <span className="font-semibold text-blue-950 block mb-0.5 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
              Cam kết tuân thủ chính sách giao dịch ({CONTACT_POLICY_VERSION})
            </span>
            Tôi cam kết chỉ sử dụng thông tin của người mua cho mục đích giao hàng theo chuẩn Privacy-L2, tuân thủ đúng mức phí và phương thức đã báo giá, và chỉ thu tiền khi người mua nhận hàng thực tế.
          </div>
        </label>

        <ConsentDisclaimer variant="compact" />
      </div>

      {/* 5. Nút bấm Submit / Cancel */}
      <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-3 border-t border-slate-100">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            Hủy bỏ
          </button>
        )}

        <button
          type="submit"
          disabled={isSubmitting || !consentGiven}
          className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#c7446b] hover:bg-[#b8325b] transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
            <>
              <LoadingMark className="w-4 h-4 " />
              Đang gửi báo giá...
            </>
          ) : (
            <>
              <Check className="w-4 h-4" />
              {isEditing
                ? `Cập nhật báo giá (Lần #${request.quoteRevision + 1})`
                : 'Gửi báo giá cho người mua'}
            </>
          )}
        </button>
      </div>
    </form>
  );
};
