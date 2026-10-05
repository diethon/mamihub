import { Link } from 'react-router';
import { Heart } from 'lucide-react';
import type { SearchProductCardData } from '../../types/cards';
import { EmptyState } from '../common/EmptyState';
import { Button } from '../ui/button';
import { SearchResults } from '../../pages/Explore/sections/SearchResults';

export function FavoriteProducts({ products }: { products: SearchProductCardData[] }) {
  return <div className="space-y-5"><div><h1 className="font-display text-3xl font-bold">Yêu thích</h1><p className="mt-1 text-sm text-secondary">Những món đồ bạn đã lưu để xem lại.</p></div>{products.length ? <SearchResults searchProducts={products} /> : <EmptyState icon={Heart} title="Chưa có món đồ yêu thích" description="Chạm vào trái tim trên sản phẩm để lưu những món đồ bạn quan tâm."><Button asChild className="rounded-xl"><Link to="/products">Khám phá sản phẩm</Link></Button></EmptyState>}</div>;
}
