import type { CheckoutCPaymentMethodsData } from "../../../types/screens";
import { Icon } from "../../../components/common/Icon";
import { useDemo } from '../../../context/DemoContext';
export function CheckoutCPaymentMethods({
  data,
}: {
  data: CheckoutCPaymentMethodsData;
}) {
  const { mode } = useDemo();
  if (mode === 'api') return <section className="bg-surface-container-lowest rounded-2xl p-space-lg stitch-space-y-space-md"><h2 className="font-headline-md text-headline-md font-bold">Phương thức thanh toán</h2><label className="flex gap-3 p-space-md rounded-2xl bg-surface-container-low"><input type="radio" name="payment_method" value="COD" defaultChecked />Thanh toán khi nhận hàng (COD)</label><p className="text-sm text-secondary">Chuyển khoản, thẻ và bảo chứng thanh toán chưa khả dụng.</p></section>;
  return (
    <section className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-[0_4px_16px_rgba(241,120,153,0.06)] stitch-space-y-space-md">
      <div className="flex items-center justify-between pb-space-xs">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-full bg-secondary-container flex items-center justify-center text-primary">
            <Icon name="account_balance_wallet" className="text-[18px]" />
          </span>
          <h2 className="font-headline-md text-headline-md text-on-surface font-bold tracking-tight">
            {" Phương thức thanh toán an toàn "}
          </h2>
        </div>
        <span className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-1">
          <Icon name="lock" className="text-[14px] text-primary" />
          {" Mã hóa SSL 256-bit "}
        </span>
      </div>
      <div className="stitch-space-y-space-sm" id="payment-options">
        <label className="block p-space-md rounded-2xl bg-surface-container-low cursor-pointer transition-all">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex items-center justify-center">
              <input
                defaultChecked
                className="w-4 h-4 text-primary focus:ring-primary accent-primary cursor-pointer"
                name="payment_method"
                type="radio"
                defaultValue={data.escrowMethod}
              />
            </div>
            <div className="flex-1 stitch-space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label-md text-label-md text-on-surface font-bold">
                  {" Ví Mamihub Escrow / Chuyển khoản QR Napas 247 "}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant font-label-sm text-label-sm font-semibold">
                  {" Khuyên dùng • Giữ tiền 48h "}
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {
                  " Khoản tiền được sàn bảo lưu an toàn. Chỉ giải ngân cho người bán sau 48h khi mẹ nhận hàng và xác nhận hài lòng. "
                }
              </p>
              <div className="flex items-center gap-2 pt-1 text-primary font-label-sm text-label-sm">
                <Icon name="qr_code_scanner" className="text-[16px]" />
                {
                  " Hỗ trợ quét nhanh mọi ngân hàng Vietcombank, Techcombank, MB, Momo... "
                }
              </div>
            </div>
          </div>
        </label>
        <label className="block p-space-md rounded-2xl bg-surface-container-low/50 hover:bg-surface-container-low cursor-pointer transition-all">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex items-center justify-center">
              <input
                className="w-4 h-4 text-primary focus:ring-primary accent-primary cursor-pointer"
                name="payment_method"
                type="radio"
                defaultValue={data.codMethod}
              />
            </div>
            <div className="flex-1 stitch-space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md text-on-surface font-semibold">
                  {" Thanh toán khi nhận hàng & Đồng kiểm (COD An Toàn) "}
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {
                  " Mẹ được mở kiện, cắm điện thử máy, chạm chất vải cùng shipper trước khi thanh toán tiền mặt hoặc quẹt thẻ. "
                }
              </p>
            </div>
          </div>
        </label>
        <label className="block p-space-md rounded-2xl bg-surface-container-low/50 hover:bg-surface-container-low cursor-pointer transition-all">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex items-center justify-center">
              <input
                className="w-4 h-4 text-primary focus:ring-primary accent-primary cursor-pointer"
                name="payment_method"
                type="radio"
                defaultValue={data.cardMethod}
              />
            </div>
            <div className="flex-1 stitch-space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md text-on-surface font-semibold">
                  {" Thẻ ATM Nội địa / Thẻ Quốc tế (Visa, Mastercard, JCB) "}
                </span>
                <div className="flex items-center gap-1.5 text-outline">
                  <Icon name="credit_card" className="text-[18px]" />
                </div>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {" Xử lý tự động không phí quẹt thẻ cho đơn hàng sơ sinh. "}
              </p>
            </div>
          </div>
        </label>
      </div>
    </section>
  );
}
