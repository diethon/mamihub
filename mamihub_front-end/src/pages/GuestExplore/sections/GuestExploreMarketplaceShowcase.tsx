import { formatNumber } from "../../../utils/formatNumber";
import type { GuestExploreMarketplaceShowcaseData } from "../../../types/screens";
import type { GuestProductCardData } from "../../../types/cards";
import { Icon } from "../../../components/common/Icon";
import { GuestProductCard } from "../../../components/product/GuestProductCard";
export function GuestExploreMarketplaceShowcase({
  data,
  guestProducts,
}: {
  data: GuestExploreMarketplaceShowcaseData;
  guestProducts: GuestProductCardData[];
}) {
  return (
    <section className="w-full mb-space-xl">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-xs mb-space-lg">
        <div>
          <div className="inline-flex items-center gap-1 text-primary font-label-sm text-label-sm uppercase tracking-wider mb-1">
            <Icon name="local_fire_department" className="text-[16px]" />
            <span>{"Được quan tâm nhất hôm nay"}</span>
          </div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface font-bold tracking-tight font-display">
            {"Thanh lý chọn lọc từ các Mẹ uy tín"}
          </h2>
        </div>
        <div className="flex items-center gap-space-sm">
          <span className="font-body-sm text-body-sm text-on-surface-variant hidden sm:inline">
            {"Tất cả sản phẩm đều qua kiểm định"}
          </span>
          <a
            className="inline-flex items-center gap-1 text-primary font-label-md text-label-md hover:underline"
            href="#"
            data-demo-action="navigate"
            data-demo-id={"/products"}
          >
            <span>
              {"Xem tất cả " + formatNumber(data.listingCountLabel) + "+ món"}
            </span>
            <Icon name="arrow_forward" className="text-[16px]" />
          </a>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
        {guestProducts.map((data) => (
          <GuestProductCard key={data.id} data={data} />
        ))}
      </div>
    </section>
  );
}
