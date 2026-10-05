import { Icon } from "../../../components/common/Icon";
export function CheckoutBreadcrumbProgressStepper() {
  return (
    <section className="mb-space-lg">
      <div className="bg-surface-container-lowest rounded-2xl p-space-md shadow-[0_4px_16px_rgba(241,120,153,0.06)] flex flex-col md:flex-row items-center justify-between gap-space-md">
        <div className="flex items-center gap-2 sm:gap-4 w-full md:w-auto">
          <div className="flex items-center gap-2 text-on-surface-variant">
            <span className="w-7 h-7 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-label-md text-label-md">
              <Icon
                name="check"
                className="text-[16px] text-primary"
                style={{ fontVariationSettings: "'FILL' 1" }}
              />
            </span>
            <span className="font-label-md text-label-md hidden sm:inline">
              {"Giỏ hàng"}
            </span>
          </div>
          <div className="w-8 sm:w-12 h-0.5 bg-secondary-container"></div>
          <div className="flex items-center gap-2 text-primary font-bold">
            <span className="w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center font-label-md text-label-md shadow-[0_2px_8px_rgba(241,120,153,0.35)]">
              {" 2 "}
            </span>
            <span className="font-headline-md text-label-lg text-primary tracking-tight">
              {"Thanh toán & Đặt hàng"}
            </span>
          </div>
          <div className="w-8 sm:w-12 h-0.5 bg-surface-container-high"></div>
          <div className="flex items-center gap-2 text-outline">
            <span className="w-7 h-7 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center font-label-md text-label-md">
              {" 3 "}
            </span>
            <span className="font-label-md text-label-md hidden sm:inline">
              {"Hoàn tất đơn hàng"}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-secondary-container/60 text-on-secondary-container px-3.5 py-1.5 rounded-full">
          <Icon
            name="verified_user"
            className="text-[18px] text-primary"
            style={{ fontVariationSettings: "'FILL' 1" }}
          />
          <p className="font-label-sm text-label-sm">
            <span className="font-bold text-primary">{"Thanh toán COD:"}</span>
            {" Kiểm tra thông tin trước khi đặt hàng "}
          </p>
        </div>
      </div>
    </section>
  );
}
