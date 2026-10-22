import type { CheckoutCPaymentMethodsData } from "../../../types/screens";
import { ShieldCheck, Lock, CheckCircle2 } from "lucide-react";

export function CheckoutCPaymentMethods({
  data,
}: {
  data: CheckoutCPaymentMethodsData;
}) {
  void data;
  return (
    <section className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-[0_4px_16px_rgba(241,120,153,0.06)] stitch-space-y-space-md">
      <div className="flex items-center justify-between pb-space-xs border-b border-border/40 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-full bg-secondary-container flex items-center justify-center text-primary font-bold">
            C
          </span>
          <h2 className="font-headline-md text-headline-md text-on-surface font-bold tracking-tight">
            Phương thức thanh toán
          </h2>
        </div>
        <span className="font-label-sm text-label-sm text-primary flex items-center gap-1 font-medium bg-primary/10 px-2.5 py-1 rounded-full">
          <Lock className="w-3.5 h-3.5" />
          COD & Đồng kiểm an toàn
        </span>
      </div>

      <div className="stitch-space-y-space-sm" id="payment-options">
        {/* COD - Active & Selected */}
        <label className="block p-space-md rounded-2xl border-2 border-primary/40 bg-surface-container-low transition-all cursor-pointer">
          <div className="flex items-start gap-3.5">
            <div className="mt-1 flex items-center justify-center">
              <input
                className="w-4 h-4 text-primary focus:ring-primary accent-primary cursor-pointer"
                name="payment_method"
                type="radio"
                value="COD"
                checked
                readOnly
              />
            </div>
            <div className="flex-1 stitch-space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label-md text-label-md text-on-surface font-bold flex items-center gap-2">
                  Thanh toán khi nhận hàng & Đồng kiểm (COD)
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant font-label-sm text-label-sm font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Mặc định • An toàn cho mẹ
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                Mẹ được mở kiện, cắm điện thử máy, chạm chất vải và kiểm tra ngoại quan cùng shipper trước khi thanh toán tiền mặt. Không lo nhận sai hàng.
              </p>
            </div>
          </div>
        </label>

        {/* COD Disclaimer Box */}
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-4 space-y-2">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-semibold text-sm">
            <ShieldCheck className="w-5 h-5 shrink-0" />
            <span>Lưu ý thanh toán an toàn (Bảo vệ người mua)</span>
          </div>
          <ul className="text-xs text-on-surface-variant space-y-1.5 pl-6 list-disc leading-relaxed">
            <li>
              <strong>Chỉ thanh toán khi nhận hàng:</strong> Thanh toán tiền mặt trực tiếp cho nhân viên giao hàng sau khi đồng kiểm ưng ý.
            </li>
            <li>
              <strong>Không chuyển khoản trước:</strong> MamiHub KHÔNG yêu cầu chuyển tiền cọc hoặc chuyển khoản thanh toán trước cho người bán.
            </li>
            <li>
              <strong>Cảnh giác giả mạo:</strong> Tuyệt đối không bấm vào các đường link lạ tự xưng là cổng thanh toán hoặc yêu cầu quét mã ngoài ứng dụng.
            </li>
          </ul>
        </div>

        {/* Disabled Options for MVP */}
        <div className="p-space-md rounded-2xl bg-surface-container-low/40 opacity-60 cursor-not-allowed">
          <div className="flex items-start gap-3.5">
            <div className="mt-1 flex items-center justify-center">
              <input
                className="w-4 h-4 cursor-not-allowed"
                name="payment_method_disabled_escrow"
                type="radio"
                disabled
              />
            </div>
            <div className="flex-1 stitch-space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label-md text-label-md text-on-surface font-semibold text-secondary">
                  Ví MamiHub Escrow / Chuyển khoản QR Napas 247
                </span>
                <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-secondary font-label-sm text-xs">
                  Sắp ra mắt
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-secondary">
                Tính năng thanh toán bảo chứng qua tài khoản Escrow đang trong lộ trình phát triển.
              </p>
            </div>
          </div>
        </div>

        <div className="p-space-md rounded-2xl bg-surface-container-low/40 opacity-60 cursor-not-allowed">
          <div className="flex items-start gap-3.5">
            <div className="mt-1 flex items-center justify-center">
              <input
                className="w-4 h-4 cursor-not-allowed"
                name="payment_method_disabled_card"
                type="radio"
                disabled
              />
            </div>
            <div className="flex-1 stitch-space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label-md text-label-md text-on-surface font-semibold text-secondary">
                  Thẻ ATM Nội địa / Thẻ Quốc tế (Visa, Mastercard, JCB)
                </span>
                <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-secondary font-label-sm text-xs">
                  Sắp ra mắt
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-secondary">
                Cổng thanh toán thẻ nội địa và quốc tế chưa khả dụng trong phiên bản MVP.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
