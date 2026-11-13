import type { CartCrossSellRecommendationSectionData } from "../../../types/screens";
import type { SearchProductCardData } from "../../../types/cards";
import { Icon } from "../../../components/common/Icon";
import { ExploreProductCard } from "../../../components/product/ExploreProductCard";
import { Link } from 'react-router';
export function CartCrossSellRecommendationSection({
  data,
  cartRecommendations,
}: {
  data: CartCrossSellRecommendationSectionData;
  cartRecommendations: SearchProductCardData[];
}) {
  if (!cartRecommendations.length) return null;
  return (
    <section aria-labelledby="cart-recommendation-heading" className="pt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="cart-recommendation-heading" className="text-xl text-on-surface font-semibold">
            {"Khám phá thêm sản phẩm"}
          </h2>
          <p className="mt-1 text-sm leading-5 text-secondary">
            {data.nearbyAreaDescription}
          </p>
        </div>
        <Link
          className="font-label-md text-label-md text-primary hover:underline flex items-center gap-1 font-semibold"
          to="/products"
        >
          {" Xem tất cả "}
          <Icon name="chevron_right" className="text-[16px]" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
        {cartRecommendations.map((data) => (
          <ExploreProductCard key={data.id} data={data} />
        ))}
      </div>
    </section>
  );
}
