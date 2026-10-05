import { ListingImage } from '../common/ListingImage';
import type { SellerProductCardData } from "../../types/cards";
import { formatCurrency } from "../../utils/formatCurrency";
import { Icon } from "../common/Icon";
import { Link } from "react-router";

export function SellerProductCard({ data }: { data: SellerProductCardData }) {
  return (
    <div className="bg-surface-container-lowest rounded-xl p-space-sm shadow-[0_4px_16px_rgba(241,120,153,0.06)] hover:shadow-md transition-shadow flex flex-col group">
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
      <span className="font-body-sm text-body-sm text-secondary mt-1 flex items-center gap-1">
        <Icon name={data.icon} className="text-[14px]" />
        {data.note}
      </span>
    </div>
  );
}
