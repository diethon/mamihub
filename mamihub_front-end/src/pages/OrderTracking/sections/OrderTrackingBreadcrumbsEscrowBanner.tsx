import { Icon } from "../../../components/common/Icon";
export function OrderTrackingBreadcrumbsEscrowBanner() {
  return (
    <section className="w-full stitch-space-y-space-sm">
      <div className="bg-surface-container-lowest rounded-xl p-space-sm shadow-[0_4px_16px_rgba(241,120,153,0.08)] flex flex-wrap items-center justify-between gap-space-sm">
        <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto py-1">
          <div className="flex items-center gap-1.5 text-secondary">
            <span className="w-6 h-6 rounded-full bg-secondary-container flex items-center justify-center text-primary font-label-sm text-label-sm">
              <Icon name="check" className="text-[16px]" />
            </span>
            <span className="font-label-md text-label-md">{"1. Giỏ hàng"}</span>
          </div>
          <span className="text-outline-variant font-label-sm text-label-sm">
            {"/"}
          </span>
          <div className="flex items-center gap-1.5 text-secondary">
            <span className="w-6 h-6 rounded-full bg-secondary-container flex items-center justify-center text-primary font-label-sm text-label-sm">
              <Icon name="check" className="text-[16px]" />
            </span>
            <span className="font-label-md text-label-md">
              {"2. Thanh toán & Đặt hàng"}
            </span>
          </div>
          <span className="text-outline-variant font-label-sm text-label-sm">
            {"/"}
          </span>
          <div className="flex items-center gap-1.5 text-primary">
            <span className="w-6 h-6 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-label-sm text-label-sm shadow-[0_2px_8px_rgba(241,120,153,0.25)]">
              {" 3 "}
            </span>
            <span className="font-label-md text-label-md font-bold">
              {"Đặt hàng thành công & Lộ trình"}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-tertiary font-body-sm text-body-sm bg-surface-container-low px-3 py-1.5 rounded-full">
          <Icon name="lock" className="text-[18px] text-primary" />
          <span>{"Giao dịch bảo đảm 100%"}</span>
        </div>
      </div>
      <div className="w-full bg-secondary-container/60 rounded-xl p-space-sm flex items-center gap-space-sm shadow-[0_4px_16px_rgba(241,120,153,0.06)]">
        <div className="w-10 h-10 rounded-full bg-surface-container-lowest flex items-center justify-center text-primary shrink-0 shadow-xs">
          <Icon name="verified_user" className="text-[24px]" />
        </div>
        <div className="flex-1">
          <div className="font-label-lg text-label-lg text-on-secondary-fixed font-bold flex items-center gap-1.5">
            {" MamiHub Escrow Guarantee "}
            <span className="bg-primary text-on-primary text-[10px] font-label-sm font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
              {"Bảo vệ 48h"}
            </span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            {
              " Giữ tiền an toàn 48h sau khi nhận hàng & đồng kiểm tận tay mẹ. Tiền chỉ chuyển cho người bán khi mẹ hoàn toàn hài lòng! "
            }
          </p>
        </div>
      </div>
    </section>
  );
}
