import { formatPhone } from "../../../utils/formatPhone";
import { formatCurrency } from "../../../utils/formatCurrency";
import type { OrderTrackingShippingBabySleepProtectionData } from "../../../types/screens";
import { Icon } from "../../../components/common/Icon";
export function OrderTrackingShippingBabySleepProtection({
  data,
}: {
  data: OrderTrackingShippingBabySleepProtectionData;
}) {
  return (
    <section className="bg-surface-container-lowest rounded-[18px] p-space-md shadow-[0_4px_16px_rgba(241,120,153,0.08)] stitch-space-y-space-sm">
      <div className="flex items-center justify-between pb-space-xs">
        <h2 className="font-headline-md text-headline-md text-primary font-bold flex items-center gap-2 font-display">
          <Icon name="pin_drop" className="text-primary text-[24px]" />
          {" Thông tin nhận hàng & Thanh toán "}
        </h2>
        <span className="font-label-sm text-label-sm text-secondary bg-surface-container-low px-2.5 py-1 rounded-full">
          {"Địa chỉ lúc đặt đơn"}
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-space-sm">
        <div className="bg-surface-container-low/70 rounded-xl p-3.5 stitch-space-y-1">
          <div className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
            {"Người nhận hàng"}
          </div>
          <div className="font-title-sm text-title-sm text-on-surface font-bold">
            {data.address.recipientName}
          </div>
          <div className="font-body-md text-body-md text-secondary">
            {formatPhone(data.address.phone)}
          </div>
          <div className="font-body-sm text-body-sm text-on-surface-variant pt-1 flex items-start gap-1">
            <Icon
              name="home_pin"
              className="text-[16px] text-primary shrink-0 mt-0.5"
            />
            <span>{data.address.address}</span>
          </div>
        </div>
        <div className="bg-surface-container-low/70 rounded-xl p-3.5 stitch-space-y-1">
          <div className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
            {"Phương thức thanh toán"}
          </div>
          <div className="font-title-sm text-title-sm text-on-surface font-bold flex items-center gap-1.5">
            <span>{data.paymentMethod}</span>
            <Icon name="verified" className="text-[18px] text-primary" />
          </div>
          <div className="font-headline-md text-headline-md text-primary font-bold">
            {formatCurrency(data.totals.total, "đ")}
          </div>
          <div className="text-[12px] text-secondary font-body-sm flex items-center gap-1">
            <Icon name="shield" className="text-[14px] text-primary" />
            {data.paymentStatus}
          </div>
        </div>
      </div>
      <div className="bg-primary-fixed/40 rounded-xl p-3.5 flex items-start gap-3">
        <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary flex items-center justify-center shrink-0 shadow-xs mt-0.5">
          <Icon name="bedtime" className="text-[20px]" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="font-label-md text-label-md text-on-primary-fixed font-bold">
              {data.quietHoursLabel}
            </span>
            <span className="bg-primary-container text-on-primary font-label-sm text-[10px] px-2 py-0.5 rounded-full uppercase">
              {"Ghi chú của người mua"}
            </span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
            {data.deliveryInstructions}
          </p>
        </div>
      </div>
    </section>
  );
}
