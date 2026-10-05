import { formatDuration } from "../../../utils/formatDate";
import type { InspectionTopHeroEscrowBannerBreadcrumbData } from "../../../types/screens";
import { Icon } from "../../../components/common/Icon";
import { Link } from "react-router";

export function InspectionTopHeroEscrowBannerBreadcrumb({
  data,
}: {
  data: InspectionTopHeroEscrowBannerBreadcrumbData;
}) {
  return (
    <section className="w-full bg-linear-to-b from-secondary-container/40 via-surface-container-low to-surface pb-6">
      <div className="max-w-[1200px] mx-auto px-margin pt-4">
        <nav className="flex items-center gap-2 text-on-surface-variant font-label-md text-label-md mb-4 overflow-x-auto whitespace-nowrap">
          <Link className="hover:text-primary transition-colors" to="/">
            {"Trang chủ"}
          </Link>
          <Icon name="chevron_right" className="text-[14px] text-outline" />
          <a
            className="hover:text-primary transition-colors"
            href="#"
            data-demo-action="navigate"
            data-demo-id="/profile?tab=bought"
          >
            {"Đơn hàng của tôi"}
          </a>
          <Icon name="chevron_right" className="text-[14px] text-outline" />
          <span className="font-bold text-on-surface">{data.orderLabel}</span>
          <Icon name="chevron_right" className="text-[14px] text-outline" />
          <span className="text-primary font-bold">
            {"Đồng kiểm & Giải ngân"}
          </span>
        </nav>
        <div className="relative overflow-hidden rounded-xl bg-surface-container-lowest p-5 shadow-[0_4px_20px_rgba(241,120,153,0.12)]">
          <div className="absolute -right-8 -top-8 w-44 h-44 rounded-full bg-secondary-container/30 blur-2xl pointer-events-none"></div>
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 relative z-10">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shrink-0 shadow-xs">
                <Icon name="verified_user" className="text-[24px]" />
              </div>
              <div className="stitch-space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-headline-md text-headline-md text-primary">
                    {"Kiện hàng đã giao đến nơi! Shipper đang hỗ trợ mẹ"}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                    {" Trực tiếp tại cửa "}
                  </span>
                </div>
                <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
                  {" Tiền của mẹ được "}
                  <strong className="text-on-surface font-semibold">
                    {"Mamihub Escrow giữ an toàn 100%"}
                  </strong>
                  {
                    ". Shipper sẵn sàng chờ mẹ mở hộp kiểm tra tình trạng xe đẩy trước khi bấm xác nhận. "
                  }
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-surface-container-low px-4 py-2.5 rounded-xl shrink-0 self-stretch lg:self-auto justify-between lg:justify-start">
              <div className="flex items-center gap-2 text-primary">
                <Icon
                  name="timer"
                  className="text-[20px] animate-spin"
                  style={{ animationDuration: "9s" }}
                />
                <span className="font-label-sm text-label-sm text-on-surface-variant">
                  {"Đồng hồ bảo chứng Escrow:"}
                </span>
              </div>
              <div className="font-headline-md text-headline-md text-primary tracking-tight font-bold tabular-nums">
                {" " +
                  formatDuration(data.inspection.escrowSecondsRemaining) +
                  " "}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
