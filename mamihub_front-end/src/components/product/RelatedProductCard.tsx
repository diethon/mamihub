import { ListingImage } from '../common/ListingImage';
import type { RelatedProductCardData } from "../../types/cards";
import { formatCurrency } from "../../utils/formatCurrency";
import { Icon } from "../common/Icon";
import { Link } from "react-router";

export function RelatedProductCard({ data }: { data: RelatedProductCardData }) {
  return (
    <div className="bg-surface-container-lowest rounded-xl p-space-sm shadow-[0_4px_16px_rgba(241,120,153,0.06)] hover:shadow-md transition-all flex flex-col group">
      <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-surface-container-low mb-space-xs">
        <Link to={data.detailHref} className="contents">
          <ListingImage
            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
            data-alt={data.imageDescription}
            src={data.image}
            alt={data.imageAlt}
          />
        </Link>
        <span className="absolute top-2 left-2 px-2 py-0.5 bg-secondary-container text-on-secondary-container rounded-full font-label-sm text-label-sm font-semibold">
          {data.condition}
        </span>
        <span className="absolute bottom-2 right-2 px-2 py-0.5 bg-surface-container-lowest/90 backdrop-blur-xs rounded-full text-secondary font-label-sm text-label-sm">
          {data.location}
        </span>
      </div>
      <h4 className="font-label-md text-label-md text-on-surface font-semibold line-clamp-1">
        {data.title}
      </h4>
      <div className="flex items-baseline gap-1.5 mt-1">
        <span className="font-label-lg text-label-lg text-primary font-bold">
          {formatCurrency(data.price, "₫")}
        </span>
        <span hidden={data.originalPrice <= data.price} className="font-body-sm text-body-sm text-outline line-through">
          {formatCurrency(data.originalPrice, "₫")}
        </span>
      </div>
      <div hidden={!data.rating && !data.weight} className="flex items-center justify-between mt-2 pt-2 text-on-surface-variant font-label-sm text-label-sm">
        <span className="flex items-center gap-1 font-semibold text-on-surface">
          <Icon
            name="star"
            className="text-[14px] text-primary"
            style={{ fontVariationSettings: "'FILL' 1" }}
          />
          {data.rating}
        </span>
        <span>{data.weight}</span>
      </div>
    </div>
  );
}
