import { ListingImage } from '../common/ListingImage';
import type { RecommendedProductCardData } from "../../types/cards";
import { formatCurrency } from "../../utils/formatCurrency";
import { Icon } from "../common/Icon";
import { Link } from "react-router";

export function RecommendedProductCard({
  data,
}: {
  data: RecommendedProductCardData;
}) {
  return (
    <div className="bg-surface-container-lowest rounded-2xl p-3 shadow-[0_4px_16px_rgba(241,120,153,0.06)] hover:shadow-md transition-all flex flex-col justify-between group">
      <div className="stitch-space-y-2">
        <div className="relative w-full aspect-square rounded-xl bg-surface-container-low overflow-hidden">
          <Link to={data.detailHref} className="contents">
            <ListingImage
              alt={data.imageAlt}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              src={data.image}
            />
          </Link>
          <span className="absolute top-1.5 left-1.5 px-2 py-0.5 bg-surface-container-lowest/90 backdrop-blur font-label-sm text-label-sm text-on-surface rounded-full">
            {data.condition}
          </span>
        </div>
        <span className="font-label-sm text-label-sm text-secondary">
          {data.sellerLocation}
        </span>
        <h4 className="font-title-sm text-title-sm text-on-surface font-semibold line-clamp-1 group-hover:text-primary transition-colors">
          {data.title}
        </h4>
        <div className="flex items-baseline gap-1.5">
          <span className="font-label-lg text-label-lg text-primary font-bold">
            {formatCurrency(data.price, " đ")}
          </span>
          <span hidden={data.originalPrice <= data.price} className="font-body-sm text-body-sm text-outline line-through">
            {formatCurrency(data.originalPrice, " đ")}
          </span>
        </div>
      </div>
      <button
        className="w-full mt-3 py-2 bg-secondary-container hover:bg-primary hover:text-on-primary text-primary rounded-xl font-label-sm text-label-sm font-semibold transition-colors flex items-center justify-center gap-1"
        type="button"
        data-demo-action="add-cart"
        data-demo-id={data.product.id}
      >
        <Icon name="add_shopping_cart" className="text-[16px]" />
        {" Thêm vào giỏ "}
      </button>
    </div>
  );
}
