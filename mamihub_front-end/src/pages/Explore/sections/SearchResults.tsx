import type { SearchProductCardData } from "../../../types/cards";
import { SearchProductCard } from "../../../components/product/SearchProductCard";
import { ExploreProductCard } from '../../../components/product/ExploreProductCard';
export function SearchResults({
  searchProducts,
  variant,
}: {
  searchProducts: SearchProductCardData[];
  variant?: 'explore';
}) {
  return (
    <div className={variant === 'explore' ? 'explore-grid' : 'grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5'}>
      {searchProducts.map((data) => (
        variant === 'explore' ? <ExploreProductCard key={data.id} data={data} /> : <SearchProductCard key={data.id} data={data} />
      ))}
    </div>
  );
}
