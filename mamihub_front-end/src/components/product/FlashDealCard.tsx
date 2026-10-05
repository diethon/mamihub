import { ListingImage } from '../common/ListingImage';
import { useDemo } from "../../context/DemoContext";
import type { FlashDealCardData } from "../../types/cards";
import { formatCurrency } from "../../utils/formatCurrency";
import { Icon } from "../common/Icon";
import { Link } from "react-router";
import { Gift } from 'lucide-react';

export function FlashDealCard({ data }: { data: FlashDealCardData }) {
  const { account } = useDemo();
  const free = data.product.listingType === 'FREE_EXCHANGE';

  return (
    <article className="bg-surface-container-lowest rounded-[18px] shadow-xs hover:shadow-md transition-all flex flex-col overflow-hidden group">
      <div className="relative aspect-square w-full overflow-hidden bg-surface-container-high">
        <Link to={data.detailHref} className="contents">
          <ListingImage
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            data-alt={data.imageDescription}
            src={data.image}
            alt={data.imageAlt}
          />
        </Link>
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
          <span className={`px-2.5 py-1 font-label-sm text-label-sm rounded-full font-semibold shadow-xs ${free ? 'border border-secondary-container bg-surface-container-low text-action-hover' : 'bg-secondary-container text-primary'}`}>
            {free ? <span className="inline-flex items-center gap-1"><Gift size={13} aria-hidden="true" />Cho tặng 0đ</span> : data.condition}
          </span>
          <span hidden={free || !data.discount} className="px-2.5 py-1 bg-primary-container text-on-primary font-label-sm text-label-sm rounded-full font-bold shadow-xs">
            {data.discount}
          </span>
        </div>
        <button
          aria-label="Yêu thích"
          className={data.className}
          type="button"
          data-demo-action="favorite"
          data-demo-id={data.product.id}
          aria-pressed={account.favorites.includes(data.product.id)}
        >
          <Icon name="favorite" className="text-[20px]" style={data.style} />
        </button>
      </div>
      <div className="p-4 flex-1 flex flex-col justify-between stitch-space-y-3">
        <div>
          <h3 className="font-title-sm text-title-sm text-on-surface line-clamp-1 group-hover:text-primary transition-colors">
            <Link to={data.detailHref}>{data.title}</Link>
          </h3>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className={`font-headline-md text-headline-md font-bold ${free ? 'text-primary' : 'text-primary-container'}`}>
              {free ? 'Tặng 0đ' : formatCurrency(data.price, 'đ')}
            </span>
            <span hidden={free || data.originalPrice <= data.price} className="font-body-sm text-body-sm text-outline line-through">
              {formatCurrency(data.originalPrice, "đ")}
            </span>
          </div>
        </div>
        {free && <p className="text-xs text-secondary">{data.condition}</p>}
        <div className="pt-2 flex items-center justify-between border-t border-surface-container">
          <div className="flex items-center gap-2 min-w-0">
            <ListingImage
              className="w-7 h-7 rounded-full object-cover shrink-0"
              data-alt={data.imageDescription2}
              src={data.image2}
              alt={data.imageAlt2}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <span className="font-label-sm text-label-sm text-on-surface font-semibold truncate">
                  {data.sellerName}
                </span>
                <Icon
                  name="verified"
                  className="text-primary text-[14px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                />
              </div>
              <span className="font-body-sm text-body-sm text-secondary truncate block">
                {data.location}
              </span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            className="py-2 px-3 bg-secondary-container text-primary rounded-xl font-label-sm text-label-sm font-semibold hover:bg-primary-fixed transition-colors flex items-center justify-center gap-1"
            type="button"
            data-demo-action="chat"
            data-demo-id={data.product.id}
          >
            <Icon name="chat" className="text-[16px]" />
            <span>{"Nhắn tin"}</span>
          </button>
          {free ? <Link to={data.detailHref} className="flex items-center justify-center gap-1 rounded-xl bg-secondary-container px-3 py-2 text-xs font-semibold text-primary hover:bg-primary-fixed focus-visible:outline-2 focus-visible:outline-primary"><Gift size={14} aria-hidden="true" />Xem món đồ</Link> : (
          <button
            className="py-2 px-3 bg-action text-on-primary rounded-xl font-label-sm text-label-sm font-semibold hover:bg-primary transition-colors flex items-center justify-center gap-1 shadow-xs"
            type="button"
            data-demo-action="buy"
            data-demo-id={data.product.id}
          >
            <Icon name="shopping_bag" className="text-[16px]" />
            <span>{"Mua ngay"}</span>
          </button>
          )}
        </div>
      </div>
    </article>
  );
}
