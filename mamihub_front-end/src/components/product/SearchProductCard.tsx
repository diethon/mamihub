import { ListingImage } from '../common/ListingImage';
import { useDemo } from "../../context/DemoContext";
import type { SearchProductCardData } from "../../types/cards";
import { formatCurrency } from "../../utils/formatCurrency";
import { Icon } from "../common/Icon";
import { Link } from "react-router";

export function SearchProductCard({ data }: { data: SearchProductCardData }) {
  const { account } = useDemo();
  return (
    <article className="bg-white rounded-2xl border border-border overflow-hidden hover:border-secondary-container transition-colors flex flex-col group">
      <div className="relative w-full aspect-square overflow-hidden bg-surface-container-high">
        <Link to={data.detailHref} className="contents">
          <ListingImage
            className="w-full h-full object-cover group-hover:scale-105 motion-reduce:transform-none transition-transform duration-300"
            src={data.image}
            alt={data.imageAlt}
          />
        </Link>
        <button
          aria-label="Lưu yêu thích"
          className="absolute right-2 top-2 flex size-9 items-center justify-center rounded-full bg-white text-primary shadow-sm focus-visible:outline-2 focus-visible:outline-primary"
          type="button"
          data-demo-action="favorite"
          data-demo-id={data.product.id}
          aria-pressed={account.favorites.includes(data.product.id)}
        >
          <Icon
            name="favorite"
            className="text-[18px]"
            style={
              data.favoriteFilled
                ? { fontVariationSettings: "'FILL' 1" }
                : undefined
            }
          />
        </button>
        {data.verification && (
          <div className="absolute bottom-2 left-2 right-2 bg-surface-container-lowest/90 backdrop-blur-xs rounded-lg px-2 py-1 flex items-center gap-1 text-primary">
            <Icon name={data.verificationIcon} className="text-[14px]" />
            <span className="font-label-sm text-label-sm truncate">
              {data.verification}
            </span>
          </div>
        )}
      </div>
      <div className="p-3 md:p-4 flex-1 flex flex-col justify-between">
        <div>
          <div hidden={!data.category && !data.ageRange} className="flex items-center gap-1.5 mb-1 font-label-sm text-label-sm text-outline">
            <span>{data.category}</span>
            <span>•</span>
            <span>{data.ageRange}</span>
          </div>
          <h3 className="text-sm md:text-base font-medium text-on-surface line-clamp-2 group-hover:text-primary transition-colors leading-snug">
            <Link to={data.detailHref}>{data.title}</Link>
          </h3>
        </div>
        <div className="pt-space-xs mt-2">
          <div className="flex items-baseline justify-between mb-2">
            <div className="flex flex-col">
              <span className="text-base md:text-xl text-primary font-bold">
                {data.product.listingType === 'FREE_EXCHANGE' ? 'Tặng 0đ' : formatCurrency(data.price, " đ")}
              </span>
              <span hidden={data.originalPrice <= data.price} className="font-body-sm text-body-sm text-outline line-through">
                {"Gốc " + formatCurrency(data.originalPrice, " đ")}
              </span>
            </div>
            <span className={data.discountClassName}>{data.discount}</span>
          </div>
          <p className="mb-2 text-xs text-secondary">{data.condition}</p>
          <div className="flex flex-col gap-2 pt-2 border-t border-border text-secondary text-xs">
            <div className="flex items-center gap-2 min-w-0">
              {data.sellerAvatar ? (
                <ListingImage
                  alt={data.sellerAvatarAlt ?? data.sellerName}
                  className="w-6 h-6 rounded-full object-cover"
                  src={data.sellerAvatar}
                />
              ) : (
                <div className={data.sellerAvatarClassName ?? undefined}>
                  {data.sellerInitials}
                </div>
              )}
              <span className="font-label-sm text-label-sm text-on-surface truncate">
                {data.sellerName}
              </span>
            </div>
            <span className="font-label-sm text-label-sm text-outline whitespace-nowrap">
              {data.distance}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
