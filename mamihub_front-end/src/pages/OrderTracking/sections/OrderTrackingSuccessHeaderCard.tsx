import { formatTime } from "../../../utils/formatDate";
import type { OrderTrackingSuccessHeaderCardData } from "../../../types/screens";
import { Icon } from "../../../components/common/Icon";
export function OrderTrackingSuccessHeaderCard({
  data,
}: {
  data: OrderTrackingSuccessHeaderCardData;
}) {
  return (
    <section className="w-full bg-surface-container-lowest rounded-[20px] p-space-md sm:p-space-lg shadow-[0_6px_24px_rgba(241,120,153,0.1)] relative overflow-hidden">
      <div className="absolute -right-12 -top-12 w-48 h-48 bg-primary-fixed rounded-full blur-3xl opacity-60 pointer-events-none"></div>
      <div className="absolute -left-10 -bottom-10 w-36 h-36 bg-secondary-fixed rounded-full blur-2xl opacity-40 pointer-events-none"></div>
      <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-space-md">
        <div className="w-20 h-20 rounded-full bg-secondary-container flex items-center justify-center text-primary shrink-0 shadow-[0_8px_20px_rgba(241,120,153,0.22)]">
          <Icon
            name="favorite"
            className="text-[44px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
          />
        </div>
        <div className="flex-1 text-center md:text-left stitch-space-y-space-xs">
          <div className="inline-flex items-center gap-2 bg-surface-container-low px-3 py-1 rounded-full text-primary font-label-sm text-label-sm">
            <span className="w-2 h-2 rounded-full bg-primary-container animate-pulse"></span>
            {" Mã đơn hàng: "}
            <span className="font-bold tracking-wide">
              {"#" + data.order.id}
            </span>
            {" • " + formatTime(data.order.createdAt) + " · " + new Date(data.order.createdAt).toLocaleDateString('vi-VN')}
          </div>
          <h1 className="font-headline-xl text-headline-xl text-primary font-bold tracking-tight font-display">
            {" Đặt hàng thành công! Cảm ơn mẹ đã tin chọn MamiHub "}
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant max-w-3xl">
            {data.sellerAcknowledgement}
          </p>
          <div className="pt-space-sm flex flex-wrap items-center justify-center md:justify-start gap-space-sm">
            <button
              className="px-5 py-2.5 rounded-[14px] bg-surface-container-lowest text-primary font-label-md text-label-md hover:bg-surface-container transition-all shadow-[0_4px_14px_rgba(241,120,153,0.12)] active:scale-95 flex items-center gap-1.5"
              type="button"
              data-demo-action="navigate"
              data-demo-id={"/products"}
            >
              <Icon name="shopping_bag" className="text-[18px]" />
              {" Tiếp tục mua sắm "}
            </button>
            <button
              className="px-5 py-2.5 rounded-[14px] bg-secondary-container text-primary font-label-md text-label-md hover:bg-primary-fixed transition-all active:scale-95 flex items-center gap-1.5"
              type="button"
              data-demo-action="navigate"
              data-demo-id={"/profile?tab=bought"}
            >
              <Icon name="receipt_long" className="text-[18px]" />
              {" Xem danh sách đơn hàng của mẹ "}
            </button>
            <button
              className="px-4 py-2.5 rounded-[14px] bg-surface-container-low text-secondary font-label-md text-label-md hover:bg-surface-container transition-all flex items-center gap-1.5"
              type="button"
              data-demo-action="invoice"
              data-demo-id={"/profile?tab=bought"}
            >
              <Icon name="share" className="text-[18px]" />
              {" Tải hóa đơn / Chia sẻ "}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
