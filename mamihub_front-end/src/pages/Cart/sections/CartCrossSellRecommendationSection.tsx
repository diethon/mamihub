import type { CartCrossSellRecommendationSectionData } from "../../../types/screens";
import type { RecommendedProductCardData } from "../../../types/cards";
import { Icon } from "../../../components/common/Icon";
import { RecommendedProductCard } from "../../../components/product/RecommendedProductCard";
export function CartCrossSellRecommendationSection({
  data,
  cartRecommendations,
}: {
  data: CartCrossSellRecommendationSectionData;
  cartRecommendations: RecommendedProductCardData[];
}) {
  return (
    <div className="pt-space-lg stitch-space-y-space-md">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-headline-md text-headline-md text-on-surface font-bold">
            {"Khám phá thêm sản phẩm"}
          </h2>
          <p className="font-body-sm text-body-sm text-secondary">
            {data.nearbyAreaDescription}
          </p>
        </div>
        <a
          className="font-label-md text-label-md text-primary hover:underline flex items-center gap-1 font-semibold"
          href="#"
          data-demo-action="navigate"
          data-demo-id={"/products"}
        >
          {" Xem tất cả "}
          <Icon name="chevron_right" className="text-[16px]" />
        </a>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-space-md">
        {cartRecommendations.map((data) => (
          <RecommendedProductCard key={data.id} data={data} />
        ))}
      </div>
    </div>
  );
}
