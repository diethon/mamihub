import { ArrowRight, Gift } from 'lucide-react';
import { Link } from 'react-router';
import { SearchResults } from '../../Explore/sections/SearchResults';
import type { SearchProductCardData } from '../../../types/cards';

export function HomeGiveawayPreview({ products }: { products: SearchProductCardData[] }) {
  if (!products.length) return null;
  return <section aria-labelledby="home-giveaway-title" className="mx-auto max-w-[1320px] px-4 py-8 md:px-6 md:py-10">
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div><p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-primary"><Gift size={14} aria-hidden="true" />Cho tặng 0đ</p><h2 id="home-giveaway-title" className="font-display text-[28px] font-semibold leading-tight">Đồ tốt không cần mua</h2><p className="mt-2 text-sm leading-6 text-secondary">Những món đồ được cộng đồng MamiHub trao lại hoàn toàn miễn phí.</p></div>
      <Link to="/giveaway" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg text-sm font-medium text-primary transition-colors hover:text-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Xem tất cả đồ 0đ<ArrowRight size={16} aria-hidden="true" /></Link>
    </div>
    <SearchResults searchProducts={products} variant="explore" />
  </section>;
}
