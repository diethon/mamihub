import { formatCurrency } from "../../../utils/formatCurrency";
import type { OrderSummaryData } from "../../../types/screens";
import { Icon } from "../../../components/common/Icon";
import { useDemo } from '../../../context/DemoContext';
import { Link } from 'react-router';
export function OrderSummary({ data }: { data: OrderSummaryData }) {
  const { mode } = useDemo();
  const apiSummary = mode === 'api' ? <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-40"><section className="bg-surface-container-lowest rounded-[18px] p-space-lg space-y-4"><h2 className="text-xl font-semibold">Chi tiết thanh toán</h2><dl className="space-y-3"><div className="flex justify-between"><dt>Tiền hàng</dt><dd>{formatCurrency(data.totals.subtotal)}</dd></div><div className="flex justify-between"><dt>Phí vận chuyển</dt><dd>{formatCurrency(data.totals.shipping)}</dd></div><div className="flex justify-between border-t border-secondary-container pt-3 font-semibold"><dt>Tổng thanh toán</dt><dd className="text-primary">{formatCurrency(data.totals.total)}</dd></div></dl><p className="text-sm text-secondary">Thanh toán khi nhận hàng (COD).</p></section><section className="bg-surface-container-low rounded-[18px] p-space-md space-y-3"><h2 className="font-semibold">Giao nhận an toàn</h2><p className="text-sm text-secondary">Kiểm tra hàng theo thỏa thuận với người bán. Ghi nhận kết quả nhận hàng trong chi tiết đơn.</p><Link className="text-primary underline text-sm" to="/help#buy">Hướng dẫn mua hàng</Link></section></aside> : null;
  if (apiSummary) return apiSummary;
  return (
    <aside className="lg:col-span-4 stitch-space-y-space-md lg:sticky lg:top-32">
      <div className="bg-surface-container-lowest rounded-[18px] p-space-md shadow-[0_4px_16px_rgba(241,120,153,0.08)] stitch-space-y-space-sm">
        <h3 className="font-headline-md text-headline-md text-on-surface font-bold flex items-center justify-between">
          <span>{"Chi tiết thanh toán"}</span>
          <span className="text-primary font-label-sm text-label-sm bg-secondary-container px-2.5 py-1 rounded-full">
            {"" + String(data.itemCountLabel) + " sản phẩm"}
          </span>
        </h3>
        <div className="stitch-space-y-2.5 font-body-sm text-body-sm pt-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span>{data.subtotalLabel}</span>
            <span className="font-semibold text-on-surface">
              {formatCurrency(data.totals.subtotal, "đ")}
            </span>
          </div>
          <div className="flex items-center justify-between text-on-surface-variant">
            <span>{data.shippingLabel}</span>
            <span className={data.totals.shippingDiscount ? 'line-through text-outline' : 'text-on-surface'}>
              {formatCurrency(data.totals.shipping, "đ")}
            </span>
          </div>
          <div className="flex items-center justify-between text-primary">
            <span className="flex items-center gap-1">
              <Icon name="local_offer" className="text-[16px]" />
              {" Trợ giá Freeship liên quận: "}
            </span>
            <span>
              {"-" + formatCurrency(data.totals.shippingDiscount, "đ") + ""}
            </span>
          </div>
          <div className="flex items-center justify-between text-primary">
            <span className="flex items-center gap-1">
              <Icon name="redeem" className="text-[16px]" />
              {" Voucher Mẹ Mới: "}
            </span>
            <span>
              {"-" + formatCurrency(data.totals.voucherDiscount, "đ") + ""}
            </span>
          </div>
        </div>
        <div className="pt-3 border-t border-secondary-container flex items-baseline justify-between">
          <div>
            <div className="font-label-lg text-label-lg text-on-surface font-bold">
              {"Tổng thanh toán"}
            </div>
            <div className="font-label-sm text-label-sm text-secondary">
              {mode === 'api' ? 'Thanh toán khi nhận hàng (COD)' : 'Đã thanh toán qua QR Napas'}
            </div>
          </div>
          <div className="text-right">
            <div className="font-headline-xl text-headline-xl text-primary font-bold">
              {formatCurrency(data.totals.total, "đ")}
            </div>
          </div>
        </div>
        <div className="bg-primary-fixed/40 rounded-xl p-3 text-center stitch-space-y-1">
          <div className="flex items-center justify-center gap-1 text-primary font-label-md text-label-md font-bold">
            <Icon name="savings" className="text-[18px]" />
            {" Mẹ đã tiết kiệm thông minh! "}
          </div>
          <div className="font-body-sm text-body-sm text-on-surface-variant">
            {" Tiết kiệm khoảng "}
            <strong className="text-primary">
              {formatCurrency(data.totals.savings, "đ")}
            </strong>
            {" so với mua mới hoàn toàn tại showroom. "}
          </div>
        </div>
      </div>
      <div className="bg-surface-container-lowest rounded-[18px] p-space-md shadow-[0_4px_16px_rgba(241,120,153,0.08)] stitch-space-y-space-sm">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-secondary-container text-primary flex items-center justify-center shrink-0">
            <Icon name="rule" className="text-[18px]" />
          </div>
          <div>
            <h3 className="font-headline-md text-headline-md text-on-surface font-bold leading-tight">
              {"Đồng kiểm an tâm 4 bước"}
            </h3>
            <p className="font-label-sm text-label-sm text-secondary">
              {"Chỉ có tại Mamihub Marketplace"}
            </p>
          </div>
        </div>
        <div className="stitch-space-y-3 pt-1">
          <div className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm flex items-center justify-center shrink-0 mt-0.5">
              {"1"}
            </span>
            <div>
              <div className="font-label-md text-label-md text-on-surface font-semibold">
                {"Kiểm tra tem niêm phong"}
              </div>
              <div className="font-body-sm text-body-sm text-on-surface-variant">
                {
                  "Kiểm tra bao bì theo thỏa thuận với người bán trước khi mở sản phẩm."
                }
              </div>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm flex items-center justify-center shrink-0 mt-0.5">
              {"2"}
            </span>
            <div>
              <div className="font-label-md text-label-md text-on-surface font-semibold">
                {"Cùng shipper mở hộp & test máy"}
              </div>
              <div className="font-body-sm text-body-sm text-on-surface-variant">
                {
                  "Kiểm tra ngoại quan xe đẩy, cắm điện thử máy hâm sữa nóng lên bình thường."
                }
              </div>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm flex items-center justify-center shrink-0 mt-0.5">
              {"3"}
            </span>
            <div>
              <div className="font-label-md text-label-md text-on-surface font-semibold">
                {"Ký xác nhận khi hài lòng"}
              </div>
              <div className="font-body-sm text-body-sm text-on-surface-variant">
                {
                  "Nếu món nào không đúng mô tả, mẹ có quyền từ chối nhận món đó ngay tại chỗ."
                }
              </div>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm flex items-center justify-center shrink-0 mt-0.5">
              {"4"}
            </span>
            <div>
              <div className="font-label-md text-label-md text-on-surface font-semibold">
                {mode === 'api' ? 'Báo cáo nội dung' : 'Bảo chứng 48h trải nghiệm'}
              </div>
              <div className="font-body-sm text-body-sm text-on-surface-variant">
                {
                  mode === 'api' ? 'Báo cáo sản phẩm hoặc người bán để admin xem xét khi thông tin không phù hợp.' : 'Hỗ trợ trả hàng - hoàn tiền 100% nếu phát sinh lỗi kỹ thuật ẩn trong vòng 48 giờ.'
                }
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="bg-surface-container-low rounded-[18px] p-space-md stitch-space-y-space-xs">
        <div className="flex items-center gap-2 text-primary font-label-md text-label-md font-bold">
          <Icon name="support_agent" className="text-[20px]" />
          {" Cần trợ giúp đơn hàng? "}
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          {
            " Xem đơn đã đặt trong hồ sơ hoặc báo cáo nội dung trên trang sản phẩm để admin xem xét. "
          }
        </p>
        <div className="pt-2 flex flex-col gap-2">
          <a
            className="w-full py-2.5 px-4 rounded-xl bg-surface-container-lowest text-primary font-label-md text-label-md flex items-center justify-center gap-2 hover:bg-secondary-container transition-all shadow-xs"
            href="/profile?tab=bought"
          >
            <Icon name="phone_in_talk" className="text-[18px]" />
            {" Xem đơn hàng của mẹ "}
          </a>
          <button
            hidden={mode === 'api'}
            className="w-full py-2.5 px-4 rounded-xl bg-action text-on-primary font-label-md text-label-md flex items-center justify-center gap-2 hover:bg-primary transition-all shadow-xs"
            type="button"
            data-demo-action="chat"
            disabled={mode === 'api'}
          >
            <Icon name="forum" className="text-[18px]" />
            {" Chat trực tiếp với Mamihub "}
          </button>
        </div>
      </div>
    </aside>
  );
}
