import { ListingImage } from '../common/ListingImage';
import type { GuestProductCardData } from "../../types/cards";
import { formatCurrency } from "../../utils/formatCurrency";
import { Icon } from "../common/Icon";
import { Link } from "react-router";

export function GuestProductCard({ data }: { data: GuestProductCardData }) {
  return (
    <article className="group bg-surface-container-lowest rounded-2xl overflow-hidden shadow-[0_4px_16px_rgba(241,120,153,0.08)] hover:shadow-[0_8px_24px_rgba(241,120,153,0.16)] transition-all flex flex-col justify-between">
      <div>
        <div className="relative aspect-square w-full bg-surface-container-low overflow-hidden">
          <Link to={data.detailHref} className="contents">
            <ListingImage
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              data-alt={data.imageDescription}
              src={data.image}
              alt={data.imageAlt}
            />
          </Link>
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
            <span className="px-2.5 py-0.5 rounded-full bg-secondary-container/90 backdrop-blur-xs text-on-secondary-container font-label-sm text-label-sm font-bold">
              {data.condition}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-surface/90 backdrop-blur-xs text-primary font-label-sm text-label-sm flex items-center gap-1">
              <Icon name={data.icon} className="text-[12px]" />
              {data.verification}
            </span>
          </div>
          <div className="absolute bottom-2.5 left-2.5 right-2.5">
            <span className="px-2.5 py-1 rounded-lg bg-inverse-surface/80 text-inverse-on-surface text-label-sm font-label-sm backdrop-blur-xs flex items-center gap-1 w-fit">
              <Icon name="local_shipping" className="text-[14px]" />
              {" Đồng kiểm tại cửa "}
            </span>
          </div>
        </div>
        <div className="p-space-md flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-on-surface-variant font-label-sm text-label-sm">
            <span className="flex items-center gap-1">
              <Icon name="verified" className="text-primary text-[14px]" />
              {data.location}
            </span>
            <span>{data.postedAt}</span>
          </div>
          <h3 className="font-title-sm text-title-sm text-on-surface line-clamp-1 font-semibold group-hover:text-primary transition-colors">
            <Link to={data.detailHref}>{data.title}</Link>
          </h3>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="font-headline-md text-headline-md text-primary font-bold">
              {formatCurrency(data.price, "₫")}
            </span>
            <span hidden={data.originalPrice <= data.price} className="font-body-sm text-body-sm text-on-surface-variant line-through">
              {formatCurrency(data.originalPrice, "₫")}
            </span>
          </div>
        </div>
      </div>
      <div className="p-space-md pt-0">
        <button
          className="w-full py-2 rounded-xl bg-secondary-container text-on-secondary-container font-label-md text-label-md hover:bg-primary hover:text-on-primary transition-all flex items-center justify-center gap-1"
          type="button"
          data-demo-action="navigate"
          data-demo-id={data.detailHref}
        >
          <Icon name="visibility" className="text-[16px]" />
          <span>{"Xem chi tiết & Trả giá"}</span>
        </button>
      </div>
    </article>
  );
}
