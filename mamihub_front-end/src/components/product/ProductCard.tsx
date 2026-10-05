import { ListingImage } from '../common/ListingImage';
import { useDemo } from "../../context/DemoContext";
import type { ProductCardData } from "../../types/cards";
import { formatCurrency } from "../../utils/formatCurrency";
import { Icon } from "../common/Icon";
import { Link } from "react-router";
import { Gift } from 'lucide-react';

export function ProductCard({ data }: { data: ProductCardData }) {
  const { account } = useDemo();
  const free = data.product.listingType === 'FREE_EXCHANGE';

  return (
    <article className="bg-surface-container-lowest rounded-[18px] shadow-xs hover:shadow-md transition-all flex flex-col overflow-hidden group">
      <div className="relative aspect-square w-full overflow-hidden bg-surface-container">
        <Link to={data.detailHref} className="contents">
          <ListingImage
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            data-alt={data.imageDescription}
            src={data.image}
            alt={data.imageAlt}
          />
        </Link>
        <span className={`absolute top-3 left-3 px-2.5 py-1 font-label-sm text-label-sm rounded-full font-semibold shadow-xs ${free ? 'border border-secondary-container bg-surface-container-low text-action-hover' : 'bg-secondary-container text-primary'}`}>
          {free ? <span className="inline-flex items-center gap-1"><Gift size={13} aria-hidden="true" />Cho tặng 0đ</span> : data.condition}
        </span>
        <button
          aria-label="Thích"
          className={data.className}
          type="button"
          data-demo-action="favorite"
          data-demo-id={data.product.id}
          aria-pressed={account.favorites.includes(data.product.id)}
        >
          <Icon name="favorite" className="text-[18px]" style={data.style} />
        </button>
      </div>
      <div className="p-3.5 flex-1 flex flex-col justify-between stitch-space-y-2">
        <div>
          <h3 className="font-title-sm text-title-sm text-on-surface line-clamp-1 group-hover:text-primary transition-colors">
            <Link to={data.detailHref}>{data.title}</Link>
          </h3>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="font-headline-md text-headline-md text-primary font-bold">
              {free ? 'Tặng 0đ' : formatCurrency(data.price, 'đ')}
            </span>
            <span hidden={free || data.originalPrice <= data.price} className="font-body-sm text-body-sm text-outline line-through">
              {formatCurrency(data.originalPrice, "đ")}
            </span>
          </div>
        </div>
        {free && <p className="text-xs text-secondary">{data.condition}</p>}
        <div className="pt-2 border-t border-surface-container flex items-center justify-between">
          <div className="flex items-center gap-1.5 min-w-0">
            <ListingImage
              className="w-6 h-6 rounded-full object-cover"
              data-alt={data.sellerImageDescription}
              src={data.sellerAvatar}
              alt={data.sellerImageAlt}
            />
            <span className="font-label-sm text-label-sm text-on-surface truncate">
              {data.sellerName}
            </span>
            <Icon
              name="verified"
              className="text-primary text-[13px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            />
          </div>
          <span className="font-body-sm text-body-sm text-secondary text-[11px]">
            {data.location}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            className="py-1.5 bg-secondary-container text-primary rounded-xl font-label-sm text-label-sm font-semibold hover:bg-primary-fixed"
            type="button"
            data-demo-action="chat"
            data-demo-id={data.product.id}
          >
            {"Nhắn tin"}
          </button>
          {free ? <Link to={data.detailHref} className="flex items-center justify-center rounded-xl bg-secondary-container py-1.5 text-xs font-semibold text-primary hover:bg-primary-fixed focus-visible:outline-2 focus-visible:outline-primary">Xem món đồ</Link> : (
          <button
            className="py-1.5 bg-action text-on-primary rounded-xl font-label-sm text-label-sm font-semibold hover:bg-primary"
            type="button"
            data-demo-action="add-cart"
            data-demo-id={data.product.id}
          >
            {"Giỏ hàng"}
          </button>
          )}
        </div>
      </div>
    </article>
  );
}
