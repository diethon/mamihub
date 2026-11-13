import { Gift, Heart, MapPin } from 'lucide-react';
import { Link } from 'react-router';
import { useDemo } from '../../context/DemoContext';
import { ListingImage } from '../common/ListingImage';
import type { SearchProductCardData } from '../../types/cards';
import { formatCurrency } from '../../utils/formatCurrency';

export function ExploreProductCard({ data }: { data: SearchProductCardData }) {
  const { account } = useDemo();
  const favorite = account.favorites.includes(data.product.id);
  const free = data.product.listingType === 'FREE_EXCHANGE';
  return (
    <article className="explore-product-card group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border/60 bg-surface shadow-[0_2px_8px_rgb(15_23_42/0.025)] hover:shadow-[0_8px_22px_rgb(15_23_42/0.065)] transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-secondary-container motion-reduce:transform-none motion-reduce:transition-none">
      <div className="relative aspect-square overflow-hidden bg-surface-container-low">
        <Link to={data.detailHref} className="block h-full p-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary">
          <ListingImage src={data.image} alt={data.imageAlt} loading="lazy" className="h-full w-full rounded-xl object-cover" />
        </Link>
        {free && <span className="absolute left-3 top-3 inline-flex max-w-[calc(100%-64px)] items-center gap-1 rounded-full border border-secondary-container bg-surface-container-low px-2.5 py-1 text-xs font-semibold text-action-hover"><Gift size={13} aria-hidden="true" />Cho tặng 0đ</span>}
        <button
          type="button"
          aria-label={`${favorite ? 'Bỏ lưu yêu thích' : 'Lưu yêu thích'}: ${data.title}`}
          aria-pressed={favorite}
          data-demo-action="favorite"
          data-demo-id={data.product.id}
          className={`absolute right-3 top-3 flex size-9 items-center justify-center rounded-full border border-border/60 shadow-xs transition-[transform,background-color] duration-200 hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transform-none ${favorite ? 'bg-surface-container-low text-primary' : 'bg-surface/95 text-secondary hover:text-primary'}`}
        ><Heart size={18} fill={favorite ? 'var(--palette-brand)' : 'none'} strokeWidth={1.8} aria-hidden="true" /></button>
      </div>
      <div className="flex flex-1 flex-col p-4 pt-3">
        <h3 className="min-h-11 text-[15px] font-semibold leading-[22px] text-on-surface">
          <Link to={data.detailHref} className="line-clamp-2 rounded-sm transition-colors duration-200 hover:text-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">{data.title}</Link>
        </h3>
        <div className="mt-2 flex min-h-7 flex-wrap items-baseline gap-x-2 gap-y-1">
          <p className="text-lg font-bold leading-7 text-primary">{free ? 'Tặng 0đ' : formatCurrency(data.price, ' đ')}</p>
          {!free && data.originalPrice > data.price && <span className="text-xs text-secondary line-through">{formatCurrency(data.originalPrice, ' đ')}</span>}
          {!free && data.discount && <span className="text-xs font-medium text-primary">{data.discount}</span>}
        </div>
        <span className="mt-2 self-start rounded-full bg-surface-container-low px-2.5 py-1 text-xs leading-4 text-secondary">{data.condition}</span>
        {data.verification && <p className="mt-2 text-xs leading-5 text-secondary">{data.verification}</p>}
        <div className="mt-auto flex min-w-0 items-center gap-2 pt-4">
          {data.sellerAvatar ? <ListingImage src={data.sellerAvatar} alt={data.sellerAvatarAlt ?? data.sellerName} className="size-6 shrink-0 rounded-full object-cover" /> : <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary-container text-[11px] font-medium text-primary">{data.sellerInitials ?? data.sellerName.charAt(0)}</span>}
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium leading-5 text-on-surface">{data.sellerName}</p>
            <p className="flex min-w-0 items-center gap-1 text-xs leading-5 text-secondary"><MapPin size={11} className="shrink-0" aria-hidden="true" /><span className="truncate" title={data.distance}>{data.distance}</span></p>
          </div>
        </div>
      </div>
    </article>
  );
}
