import { useDemo } from "../../../context/DemoContext";
import { formatCurrency } from "../../../utils/formatCurrency";
import type { InspectionSummaryData } from "../../../types/screens";
import { Icon } from "../../../components/common/Icon";
export function InspectionSummary({ data }: { data: InspectionSummaryData }) {
  const { state } = useDemo();
  return (
    <div className="lg:col-span-4 flex flex-col gap-6 sticky top-32">
      <div className="bg-surface-container-lowest rounded-xl p-6 shadow-[0_4px_16px_rgba(241,120,153,0.08)]">
        <div className="flex items-center gap-2 mb-4">
          <Icon name="shield_with_heart" className="text-primary text-[24px]" />
          <h3 className="font-headline-md text-headline-md text-on-surface font-bold">
            {"Ví Mamihub Escrow bảo vệ mẹ"}
          </h3>
        </div>
        <div className="stitch-space-y-4 relative pl-6 before:content-[&#x27;&#x27;] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-secondary-container">
          <div className="relative flex items-start gap-3">
            <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-[10px]">
              <Icon name="check" className="text-[13px]" />
            </div>
            <div>
              <h5 className="font-label-md text-label-md text-on-surface font-semibold">
                {"1. Mẹ đặt hàng & Thanh toán"}
              </h5>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {"Tiền chuyển an toàn vào két ký quỹ Escrow"}
              </p>
            </div>
          </div>
          <div className="relative flex items-start gap-3">
            <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-[10px]">
              <Icon name="check" className="text-[13px]" />
            </div>
            <div>
              <h5 className="font-label-md text-label-md text-on-surface font-semibold">
                {"2. Khử trùng UV & Vận chuyển"}
              </h5>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {"Mamihub Express lấy hàng và niêm phong"}
              </p>
            </div>
          </div>
          <div className="relative flex items-start gap-3">
            <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-primary text-on-primary ring-4 ring-secondary-container flex items-center justify-center text-[10px] animate-pulse">
              <Icon name="search" className="text-[13px]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h5 className="font-label-md text-label-md text-primary font-bold">
                  {"3. Đồng kiểm tận tay"}
                </h5>
                <span className="px-1.5 py-0.2 rounded bg-primary-fixed text-on-primary-fixed font-label-sm text-[10px]">
                  {"Đang diễn ra"}
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface">
                {"Mẹ đang mở hộp cùng tài xế"}
              </p>
            </div>
          </div>
          <div className="relative flex items-start gap-3 opacity-60">
            <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center text-[10px]">
              {" 4 "}
            </div>
            <div>
              <h5 className="font-label-md text-label-md text-on-surface">
                {"4. Mẹ bấm hài lòng ➔ Giải ngân"}
              </h5>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {data.escrowSellerDescription}
              </p>
            </div>
          </div>
        </div>
        <div className="mt-5 p-3 rounded-xl bg-surface-container-low flex items-center justify-center gap-2 text-primary font-label-sm text-label-sm">
          <Icon name="verified" className="text-[16px]" />
          {" Đồng kiểm miễn phí 100% · Trả hàng 48h "}
        </div>
      </div>
      <div className="bg-surface-container-lowest rounded-xl p-6 shadow-[0_4px_16px_rgba(241,120,153,0.08)]">
        <h3 className="font-headline-md text-headline-md text-on-surface font-bold mb-4">
          {"Chi tiết dòng tiền kiện này"}
        </h3>
        <div className="stitch-space-y-3 font-body-sm text-body-sm">
          <div className="flex justify-between items-center text-on-surface-variant">
            <span>{data.subtotalLabel}</span>
            <span className="font-medium text-on-surface">
              {formatCurrency(data.subtotal, "đ")}
            </span>
          </div>
          <div className="flex justify-between items-center text-on-surface-variant">
            <span>{"Phí hỏa tốc giao êm 2h:"}</span>
            <span className="line-through text-outline">
              {formatCurrency(data.shipping, "đ")}
            </span>
          </div>
          <div className="flex justify-between items-center text-primary font-medium">
            <span>{"Mamihub trợ giá Freeship:"}</span>
            <span>{"-" + formatCurrency(data.shippingDiscount, "đ") + ""}</span>
          </div>
          <div className="flex justify-between items-center text-on-surface-variant">
            <span>{"Phí bảo chứng đồng kiểm:"}</span>
            <span className="text-tertiary font-semibold">
              {"Tài trợ " + formatCurrency(data.inspectionFeeLabel, "đ") + ""}
            </span>
          </div>
          <div className="pt-3 border-t border-surface-container flex justify-between items-baseline">
            <span className="font-label-md text-label-md text-on-surface font-bold">
              {"Tổng tiền đang ký quỹ:"}
            </span>
            <div className="text-right">
              <span className="font-headline-lg text-headline-lg text-primary font-bold">
                {formatCurrency(data.total, "đ")}
              </span>
              <div className="font-label-sm text-label-sm text-outline">
                {data.paymentMethod}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="bg-surface-container-lowest rounded-xl p-5 shadow-[0_4px_16px_rgba(241,120,153,0.08)]">
        <h4 className="font-label-lg text-label-lg text-on-surface font-bold mb-1">
          {"Đánh giá nhanh dịch vụ"}
        </h4>
        <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">
          {"Giúp xây dựng cộng đồng mẹ bỉm văn minh"}
        </p>
        <div className="stitch-space-y-3">
          <div className="p-3 rounded-xl bg-surface-container-low flex items-center justify-between">
            <span className="font-label-md text-label-md text-on-surface">
              {data.courierReviewLabel}
            </span>
            <div className="flex items-center gap-1 text-primary">
              <button
                aria-label="Đánh giá 1 sao cho shipper Trần Nam"
                className="text-[20px] hover:scale-110 transition-transform flex items-center"
                type="button"
                data-demo-action="rating"
                data-demo-group="courier"
                data-demo-id={"1"}
                aria-pressed={
                  Number(state.preferences["rating-courier"] ?? 0) >= 1
                }
              >
                <Icon name="star" className="text-[20px]" />
              </button>
              <button
                aria-label="Đánh giá 2 sao cho shipper Trần Nam"
                className="text-[20px] hover:scale-110 transition-transform flex items-center"
                type="button"
                data-demo-action="rating"
                data-demo-group="courier"
                data-demo-id={"2"}
                aria-pressed={
                  Number(state.preferences["rating-courier"] ?? 0) >= 2
                }
              >
                <Icon name="star" className="text-[20px]" />
              </button>
              <button
                aria-label="Đánh giá 3 sao cho shipper Trần Nam"
                className="text-[20px] hover:scale-110 transition-transform flex items-center"
                type="button"
                data-demo-action="rating"
                data-demo-group="courier"
                data-demo-id={"3"}
                aria-pressed={
                  Number(state.preferences["rating-courier"] ?? 0) >= 3
                }
              >
                <Icon name="star" className="text-[20px]" />
              </button>
              <button
                aria-label="Đánh giá 4 sao cho shipper Trần Nam"
                className="text-[20px] hover:scale-110 transition-transform flex items-center"
                type="button"
                data-demo-action="rating"
                data-demo-group="courier"
                data-demo-id={"4"}
                aria-pressed={
                  Number(state.preferences["rating-courier"] ?? 0) >= 4
                }
              >
                <Icon name="star" className="text-[20px]" />
              </button>
              <button
                aria-label="Đánh giá 5 sao cho shipper Trần Nam"
                className="text-[20px] hover:scale-110 transition-transform flex items-center"
                type="button"
                data-demo-action="rating"
                data-demo-group="courier"
                data-demo-id={"5"}
                aria-pressed={
                  Number(state.preferences["rating-courier"] ?? 0) >= 5
                }
              >
                <Icon name="star" className="text-[20px]" />
              </button>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-surface-container-low flex items-center justify-between">
            <span className="font-label-md text-label-md text-on-surface">
              {data.sellerReviewLabel}
            </span>
            <div className="flex items-center gap-1 text-primary">
              <button
                aria-label="Đánh giá 1 sao cho mẹ Thu Hằng"
                className="text-[20px] hover:scale-110 transition-transform flex items-center"
                type="button"
                data-demo-action="rating"
                data-demo-group="seller"
                data-demo-id={"1"}
                aria-pressed={
                  Number(state.preferences["rating-seller"] ?? 0) >= 1
                }
              >
                <Icon name="star" className="text-[20px]" />
              </button>
              <button
                aria-label="Đánh giá 2 sao cho mẹ Thu Hằng"
                className="text-[20px] hover:scale-110 transition-transform flex items-center"
                type="button"
                data-demo-action="rating"
                data-demo-group="seller"
                data-demo-id={"2"}
                aria-pressed={
                  Number(state.preferences["rating-seller"] ?? 0) >= 2
                }
              >
                <Icon name="star" className="text-[20px]" />
              </button>
              <button
                aria-label="Đánh giá 3 sao cho mẹ Thu Hằng"
                className="text-[20px] hover:scale-110 transition-transform flex items-center"
                type="button"
                data-demo-action="rating"
                data-demo-group="seller"
                data-demo-id={"3"}
                aria-pressed={
                  Number(state.preferences["rating-seller"] ?? 0) >= 3
                }
              >
                <Icon name="star" className="text-[20px]" />
              </button>
              <button
                aria-label="Đánh giá 4 sao cho mẹ Thu Hằng"
                className="text-[20px] hover:scale-110 transition-transform flex items-center"
                type="button"
                data-demo-action="rating"
                data-demo-group="seller"
                data-demo-id={"4"}
                aria-pressed={
                  Number(state.preferences["rating-seller"] ?? 0) >= 4
                }
              >
                <Icon name="star" className="text-[20px]" />
              </button>
              <button
                aria-label="Đánh giá 5 sao cho mẹ Thu Hằng"
                className="text-[20px] hover:scale-110 transition-transform flex items-center"
                type="button"
                data-demo-action="rating"
                data-demo-group="seller"
                data-demo-id={"5"}
                aria-pressed={
                  Number(state.preferences["rating-seller"] ?? 0) >= 5
                }
              >
                <Icon name="star" className="text-[20px]" />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="bg-surface-container-high rounded-xl p-5">
        <div className="flex items-center gap-2.5 text-primary mb-2">
          <Icon name="support_agent" className="text-[22px]" />
          <h4 className="font-label-lg text-label-lg font-bold">
            {"Hỗ trợ khẩn cấp bỉm sữa"}
          </h4>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant mb-3">
          {
            " Nếu có bất kỳ thắc mắc nào trong lúc shipper chờ, mẹ có thể gọi hotline ưu tiên để chuyên viên hỗ trợ trực tiếp. "
          }
        </p>
        <div className="flex flex-col gap-2">
          <a
            className="inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-surface-container-lowest text-on-surface font-label-md text-label-md hover:text-primary transition-colors shadow-xs"
            href="tel:19006868"
          >
            <Icon name="phone_in_talk" className="text-primary text-[18px]" />
            {" Hotline Mẹ Bỉm: "}
            <strong>{"sản phẩm (Phím 1)"}</strong>
          </a>
          <button
            className="inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-secondary-container text-on-secondary-container font-label-md text-label-md hover:bg-secondary-fixed transition-colors"
            type="button"
            data-demo-action="chat"
          >
            <Icon name="forum" className="text-[18px]" />
            {" Chat trực tiếp với Ban Quản Trị "}
          </button>
        </div>
      </div>
    </div>
  );
}
