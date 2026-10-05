import { formatCurrency } from "../../../utils/formatCurrency";
import { formatTime } from "../../../utils/formatDate";
import type { OrderTrackingMultiSellerShipmentsTrackingData } from "../../../types/screens";
import { Icon } from "../../../components/common/Icon";
import { useNavigate } from "react-router";

export function OrderTrackingMultiSellerShipmentsTracking({
  data,
}: {
  data: OrderTrackingMultiSellerShipmentsTrackingData;
}) {
  const navigate = useNavigate();

  return (
    <section className="stitch-space-y-space-md">
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="font-headline-md text-headline-md text-on-surface font-bold flex items-center gap-2 font-display">
            <Icon name="local_shipping" className="text-primary text-[24px]" />
            {data.parcelHeading}
          </h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            {data.parcelDescription}
          </p>
        </div>
        <span className="bg-secondary-container text-primary font-label-sm text-label-sm px-3 py-1 rounded-full font-bold">
          {"" + String(data.parcelCountLabel) + " Kiện riêng biệt"}
        </span>
      </div>
      <article className="bg-surface-container-lowest rounded-[18px] p-space-md shadow-[0_4px_16px_rgba(241,120,153,0.08)] stitch-space-y-space-md">
        <div className="flex flex-wrap items-center justify-between gap-space-sm pb-space-xs bg-surface-container-low/50 p-space-sm rounded-xl">
          <div className="flex items-center gap-space-sm">
            <div className="w-11 h-11 rounded-full bg-secondary-container flex items-center justify-center text-primary font-bold text-title-sm shadow-xs">
              {data.thuHangInitials}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-title-sm text-title-sm text-on-surface font-bold">
                  {data.thuHang.name}
                </span>
                <span className="bg-secondary-container text-on-secondary-fixed text-[11px] font-label-sm px-2 py-0.5 rounded-full flex items-center gap-1 font-semibold">
                  <Icon
                    name="volunteer_activism"
                    className="text-[13px] text-primary"
                  />
                  {data.thuHangRating}
                </span>
              </div>
              <div className="font-body-sm text-body-sm text-secondary flex items-center gap-1">
                <Icon name="location_on" className="text-[14px]" />
                {data.thuHangLocation}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="px-3.5 py-1.5 rounded-xl bg-surface-container-lowest text-primary font-label-sm text-label-sm hover:bg-secondary-container transition-all flex items-center gap-1 shadow-xs"
              type="button"
              onClick={() => navigate("/messages")}
            >
              <Icon name="chat" className="text-[16px]" />
              {" Nhắn tin "}
            </button>
            <button
              className="px-3.5 py-1.5 rounded-xl bg-surface-container-lowest text-secondary font-label-sm text-label-sm hover:bg-surface-container transition-all flex items-center gap-1 shadow-xs"
              type="button"
              data-demo-action="info"
            >
              <Icon name="call" className="text-[16px]" />
              {" Hotline tài xế "}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-on-surface-variant font-body-sm text-body-sm px-1">
          <div className="flex items-center gap-2">
            <span className="bg-primary text-on-primary font-label-sm text-[11px] px-2.5 py-0.5 rounded-full font-bold">
              {data.expressParcelLabel}
            </span>
            <span className="font-label-md text-label-md text-on-surface">
              {data.expressService}
            </span>
            <span className="text-secondary">
              {"• Mã: "}
              <strong className="text-on-surface">
                {data.expressShipment.trackingCode}
              </strong>
            </span>
          </div>
          <div className="text-primary font-label-md text-label-md flex items-center gap-1 bg-secondary-container/50 px-2.5 py-1 rounded-full">
            <Icon name="schedule" className="text-[16px]" />
            {" Dự kiến giao: "}
            <strong>
              {"Sáng mai (" +
                formatTime(data.expressEstimateAt) +
                " - " +
                formatTime(data.expressEstimateEndAt) +
                ")"}
            </strong>
          </div>
        </div>
        <div className="bg-surface-container-low/40 rounded-xl p-space-md">
          <div className="relative pl-6 stitch-space-y-6 before:content-[&#x27;&#x27;] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-[2px] before:bg-primary-fixed">
            <div className="relative flex items-start gap-3">
              <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-primary flex items-center justify-center text-on-primary">
                <Icon name="done" className="text-[10px]" />
              </div>
              <div>
                <div className="font-label-md text-label-md text-on-surface font-semibold">
                  {"" +
                    formatTime(data.expressShipment.events[0].occurredAt) +
                    " - Đã xác nhận đơn hàng thành công"}
                </div>
                <div className="font-body-sm text-body-sm text-on-surface-variant">
                  {data.expressConfirmedDescription}
                </div>
              </div>
            </div>
            <div className="relative flex items-start gap-3">
              <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-primary-container ring-4 ring-secondary-container flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-surface-container-lowest"></span>
              </div>
              <div className="bg-surface-container-lowest p-3 rounded-xl shadow-xs flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-label-md text-label-md text-primary font-bold">
                    {"" +
                      formatTime(data.expressShipment.events[1].occurredAt) +
                      " - Đang xử lý"}
                  </span>
                  <span className="bg-primary text-on-primary text-[10px] font-label-sm px-2 py-0.2 rounded-full uppercase">
                    {"Bước hiện tại"}
                  </span>
                </div>
                <div className="font-body-sm text-body-sm text-on-surface mt-0.5">
                  {data.expressProcessingSeller}
                  <strong>{data.expressProcessingActivity}</strong>
                  {data.expressPackingDescription}
                </div>
              </div>
            </div>
            <div className="relative flex items-start gap-3 opacity-70">
              <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-outline-variant flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-surface-container-lowest"></span>
              </div>
              <div>
                <div className="font-label-md text-label-md text-on-surface">
                  {"Dự kiến " +
                    formatTime(data.expressShipment.events[2].occurredAt) +
                    " hôm nay - Shipper Mamihub nhận kiện hàng"}
                </div>
                <div className="font-body-sm text-body-sm text-secondary">
                  {data.expressPickupDescription}
                </div>
              </div>
            </div>
            <div className="relative flex items-start gap-3 opacity-70">
              <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-outline-variant flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-surface-container-lowest"></span>
              </div>
              <div>
                <div className="font-label-md text-label-md text-on-surface">
                  {"Dự kiến " +
                    formatTime(data.expressShipment.events[3].occurredAt) +
                    " - " +
                    formatTime(data.expressDeliveryEndAt) +
                    " sáng mai - Giao tận tay & Đồng kiểm"}
                </div>
                <div className="font-body-sm text-body-sm text-secondary">
                  {data.expressDeliveryDescription}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="stitch-space-y-space-xs pt-1">
          <div className="font-label-md text-label-md text-secondary font-bold uppercase tracking-wider">
            {"Sản phẩm trong kiện này:"}
          </div>
          <div className="flex items-center gap-space-sm p-3 rounded-xl bg-surface-container-low/60 hover:bg-surface-container-low transition-colors">
            <img
              alt={data.strollerImageAlt}
              className="w-20 h-20 rounded-xl object-cover shrink-0 shadow-xs"
              src={data.stroller.images[0]}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="bg-secondary-container text-on-secondary-fixed text-[11px] font-label-sm px-2 py-0.5 rounded-full font-bold">
                  {data.strollerCondition}
                </span>
                <span className="bg-surface-container-lowest text-primary text-[11px] font-label-sm px-2 py-0.5 rounded-full font-bold flex items-center gap-0.5">
                  <Icon name="sanitizer" className="text-[13px]" />
                  {data.strollerSanitization}
                </span>
              </div>
              <h3 className="font-title-sm text-title-sm text-on-surface font-semibold truncate mt-1">
                {data.strollerTitle}
              </h3>
              <div className="flex items-center justify-between mt-1">
                <div className="text-secondary font-body-sm text-body-sm">
                  {"Số lượng: " +
                    String(data.strollerItem.quantity).padStart(2, "0") +
                    ""}
                </div>
                <div className="font-headline-md text-headline-md text-primary font-bold">
                  {formatCurrency(data.strollerItem.unitPrice, "đ")}
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
      <article className="bg-surface-container-lowest rounded-[18px] p-space-md shadow-[0_4px_16px_rgba(241,120,153,0.08)] stitch-space-y-space-md">
        <div className="flex flex-wrap items-center justify-between gap-space-sm pb-space-xs bg-surface-container-low/50 p-space-sm rounded-xl">
          <div className="flex items-center gap-space-sm">
            <div className="w-11 h-11 rounded-full bg-tertiary-fixed flex items-center justify-center text-on-tertiary-fixed font-bold text-title-sm shadow-xs">
              {data.maiAnhInitials}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-title-sm text-title-sm text-on-surface font-bold">
                  {data.maiAnhName}
                </span>
                <span className="bg-secondary-container text-on-secondary-fixed text-[11px] font-label-sm px-2 py-0.5 rounded-full flex items-center gap-1 font-semibold">
                  <Icon
                    name="volunteer_activism"
                    className="text-[13px] text-primary"
                  />
                  {data.maiAnhBadge}
                </span>
              </div>
              <div className="font-body-sm text-body-sm text-secondary flex items-center gap-1">
                <Icon name="location_on" className="text-[14px]" />
                {data.maiAnhLocation}
              </div>
            </div>
          </div>
          <div>
            <button
              className="px-3.5 py-1.5 rounded-xl bg-surface-container-lowest text-primary font-label-sm text-label-sm hover:bg-secondary-container transition-all flex items-center gap-1 shadow-xs"
              type="button"
              data-demo-action="chat"
            >
              <Icon name="chat" className="text-[16px]" />
              {data.maiAnhChatLabel}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-on-surface-variant font-body-sm text-body-sm px-1">
          <div className="flex items-center gap-2">
            <span className="bg-secondary text-on-secondary font-label-sm text-[11px] px-2.5 py-0.5 rounded-full font-bold">
              {data.standardParcelLabel}
            </span>
            <span className="font-label-md text-label-md text-on-surface">
              {data.standardService}
            </span>
            <span className="text-secondary">
              {"• Mã: "}
              <strong className="text-on-surface">
                {data.standardShipment.trackingCode}
              </strong>
            </span>
          </div>
          <div className="text-primary font-label-md text-label-md flex items-center gap-1 bg-secondary-container/50 px-2.5 py-1 rounded-full">
            <Icon name="schedule" className="text-[16px]" />
            {" Dự kiến giao: "}
            <strong>
              {"Chiều mai (" +
                formatTime(data.standardEstimateAt) +
                " - " +
                formatTime(data.standardEstimateEndAt) +
                ")"}
            </strong>
          </div>
        </div>
        <div className="bg-surface-container-low/40 rounded-xl p-space-md">
          <div className="relative pl-6 stitch-space-y-6 before:content-[&#x27;&#x27;] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-[2px] before:bg-primary-fixed">
            <div className="relative flex items-start gap-3">
              <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-primary flex items-center justify-center text-on-primary">
                <Icon name="done" className="text-[10px]" />
              </div>
              <div>
                <div className="font-label-md text-label-md text-on-surface font-semibold">
                  {"" +
                    formatTime(data.standardShipment.events[0].occurredAt) +
                    " - Đã tiếp nhận đơn hàng"}
                </div>
                <div className="font-body-sm text-body-sm text-on-surface-variant">
                  {data.standardConfirmedDescription}
                </div>
              </div>
            </div>
            <div className="relative flex items-start gap-3">
              <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-primary-container ring-4 ring-secondary-container flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-surface-container-lowest"></span>
              </div>
              <div className="bg-surface-container-lowest p-3 rounded-xl shadow-xs flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-label-md text-label-md text-primary font-bold">
                    {"" +
                      formatTime(data.standardShipment.events[1].occurredAt) +
                      " - Đang xử lý"}
                  </span>
                  <span className="bg-primary text-on-primary text-[10px] font-label-sm px-2 py-0.2 rounded-full uppercase">
                    {"Đóng gói an toàn"}
                  </span>
                </div>
                <div className="font-body-sm text-body-sm text-on-surface mt-0.5">
                  {data.standardProcessingSeller}
                  <strong>{data.standardPackaging}</strong>
                  {data.standardPackingDescription}
                </div>
              </div>
            </div>
            <div className="relative flex items-start gap-3 opacity-70">
              <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-outline-variant flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-surface-container-lowest"></span>
              </div>
              <div>
                <div className="font-label-md text-label-md text-on-surface">
                  {"Dự kiến " +
                    formatTime(data.standardShipment.events[2].occurredAt) +
                    " hôm nay - Bưu tá gom hàng tại Cầu Giấy"}
                </div>
                <div className="font-body-sm text-body-sm text-secondary">
                  {data.standardPickupDescription}
                </div>
              </div>
            </div>
            <div className="relative flex items-start gap-3 opacity-70">
              <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-outline-variant flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-surface-container-lowest"></span>
              </div>
              <div>
                <div className="font-label-md text-label-md text-on-surface">
                  {"Dự kiến " +
                    formatTime(data.standardShipment.events[3].occurredAt) +
                    " chiều mai - Đồng kiểm & Nhận hàng"}
                </div>
                <div className="font-body-sm text-body-sm text-secondary">
                  {data.standardDeliveryDescription}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="stitch-space-y-space-xs pt-1">
          <div className="font-label-md text-label-md text-secondary font-bold uppercase tracking-wider">
            {"" +
              String(data.standardItemCountLabel) +
              " sản phẩm trong kiện này:"}
          </div>
          <div className="stitch-space-y-2">
            <div className="flex items-center gap-space-sm p-3 rounded-xl bg-surface-container-low/60 hover:bg-surface-container-low transition-colors">
              <img
                alt={data.bodySuitImageAlt}
                className="w-16 h-16 rounded-xl object-cover shrink-0 shadow-xs"
                src={data.bodySuit.images[0]}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="bg-secondary-container text-on-secondary-fixed text-[11px] font-label-sm px-2 py-0.5 rounded-full font-bold">
                    {data.bodySuitCondition}
                  </span>
                  <span className="bg-surface-container-lowest text-secondary text-[11px] font-label-sm px-2 py-0.5 rounded-full">
                    {data.bodySuitSize}
                  </span>
                </div>
                <h3 className="font-title-sm text-title-sm text-on-surface font-semibold truncate mt-0.5">
                  {data.bodySuitTitle}
                </h3>
                <div className="flex items-center justify-between mt-1">
                  <div className="text-secondary font-body-sm text-body-sm">
                    {"SL: " +
                      String(data.bodySuitItem.quantity).padStart(2, "0") +
                      " set"}
                  </div>
                  <div className="font-headline-md text-headline-md text-primary font-bold">
                    {formatCurrency(data.bodySuitItem.unitPrice, "đ")}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-space-sm p-3 rounded-xl bg-surface-container-low/60 hover:bg-surface-container-low transition-colors">
              <img
                alt={data.warmerImageAlt}
                className="w-16 h-16 rounded-xl object-cover shrink-0 shadow-xs"
                src={data.warmer.images[0]}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="bg-secondary-container text-on-secondary-fixed text-[11px] font-label-sm px-2 py-0.5 rounded-full font-bold">
                    {data.warmerCondition}
                  </span>
                  <span className="bg-surface-container-lowest text-primary text-[11px] font-label-sm px-2 py-0.5 rounded-full font-bold flex items-center gap-0.5">
                    <Icon name="bolt" className="text-[13px]" />
                    {data.warmerWarranty}
                  </span>
                </div>
                <h3 className="font-title-sm text-title-sm text-on-surface font-semibold truncate mt-0.5">
                  {data.warmerTitle}
                </h3>
                <div className="flex items-center justify-between mt-1">
                  <div className="text-secondary font-body-sm text-body-sm">
                    {"SL: " +
                      String(data.warmerItem.quantity).padStart(2, "0") +
                      " máy kèm dây nguồn"}
                  </div>
                  <div className="font-headline-md text-headline-md text-primary font-bold">
                    {formatCurrency(data.warmerItem.unitPrice, "đ")}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    </section>
  );
}
