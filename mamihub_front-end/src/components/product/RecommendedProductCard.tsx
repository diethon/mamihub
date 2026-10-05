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
    <article className="min-w-0 bg-surface-container-lowest border border-border/60 rounded-2xl p-3 shadow-[0_2px_8px_rgba(15,23,42,0.025)] transition-colors duration-200 hover:border-secondary-container flex flex-col justify-between group">
      <div className="stitch-space-y-2">
        <div className="relative w-full aspect-square rounded-xl bg-surface-container-low overflow-hidden">
          <Link to={data.detailHref} className="contents">
            <ListingImage
              alt={data.imageAlt}
              className="w-full h-full object-cover"
              src={data.image}
            />
          </Link>
          <span className="absolute top-1.5 left-1.5 max-w-[calc(100%-12px)] px-2 py-0.5 bg-surface-container-lowest/90 text-xs text-on-surface rounded-full">
            {data.condition}
          </span>
        </div>
        <span className="block text-xs leading-5 text-secondary line-clamp-2">
          {data.sellerLocation}
        </span>
        <h3 className="min-h-10 text-sm leading-5 text-on-surface font-semibold line-clamp-2 group-hover:text-primary transition-colors">
          <Link to={data.detailHref}>{data.title}</Link>
        </h3>
        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
          <span className="text-base text-primary font-bold whitespace-nowrap">
            {formatCurrency(data.price, " đ")}
          </span>
          <span hidden={data.originalPrice <= data.price} className="text-xs text-secondary line-through whitespace-nowrap">
            {formatCurrency(data.originalPrice, " đ")}
          </span>
        </div>
      </div>
      <button
        className="w-full min-h-9 mt-3 px-2 py-1.5 bg-secondary-container hover:bg-primary hover:text-on-primary text-primary rounded-lg text-[13px] font-semibold transition-colors duration-200 flex items-center justify-center gap-1"
        type="button"
        data-demo-action="add-cart"
        data-demo-id={data.product.id}
      >
        <Icon name="add_shopping_cart" className="text-[16px]" />
        {" Thêm vào giỏ "}
      </button>
    </article>
  );
}
