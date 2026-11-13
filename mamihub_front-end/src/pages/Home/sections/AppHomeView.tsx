import { useState } from 'react';
import { Link } from 'react-router';
import { Sparkles, ShieldCheck, Flame, Gift, ChevronRight, ArrowRight } from 'lucide-react';
import { FREE_EXCHANGE_ENABLED } from '../../../lib/features';
import { ListingImage } from '../../../components/common/ListingImage';
import { ProductCard } from '../../../components/product/ProductCard';
import { formatCurrency } from '../../../utils/formatCurrency';
import type { CategoryCardData } from '../../../types/content';
import type { FlashDealCardData, ProductCardData } from '../../../types/cards';

export interface AppHomeViewProps {
  categories: CategoryCardData[];
  flashDeals: FlashDealCardData[];
  homeProducts: ProductCardData[];
  mode?: 'demo' | 'api';
}

export function AppHomeView({
  categories,
  flashDeals,
  homeProducts,
  mode,
}: AppHomeViewProps) {
  const [feedTab, setFeedTab] = useState<'ALL' | 'NEWEST' | 'PRICE'>('ALL');

  const visibleProducts = [...homeProducts];
  if (feedTab === 'NEWEST') {
    visibleProducts.sort(
      (a, b) => Date.parse(b.product.createdAt) - Date.parse(a.product.createdAt),
    );
  } else if (feedTab === 'PRICE') {
    visibleProducts.sort((a, b) => a.price - b.price);
  }

  return (
    <main className="w-full bg-[#fbfbfe] pt-[calc(3.5rem+env(safe-area-inset-top,0px))] pb-8 min-h-screen">
      <div className="px-3.5 space-y-4 max-w-lg mx-auto">
        {/* 1. App Welcome & Value Proposition Banner */}
        <section
          aria-label="Giới thiệu MamiHub"
          className="relative overflow-hidden rounded-2xl bg-linear-to-r from-[#f17899] via-[#fb7185] to-[#f43f5e] p-4 text-white shadow-sm"
        >
          <div className="absolute -right-6 -bottom-8 size-28 rounded-full bg-white/10 blur-xl pointer-events-none" />
          <div className="relative z-10 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs">
              <Sparkles size={12} className="text-amber-200" />
              <span>Sàn TMĐT Mẹ & Bé MamiHub</span>
            </div>
            <h1 className="font-display text-lg font-bold leading-tight">
              Đồ tốt cho bé · Giá nhẹ cho mẹ 💕
            </h1>
            <p className="text-xs text-white/90 leading-relaxed max-w-[280px]">
              Mua bán & trao đổi đồ mẹ & bé chất lượng, tiết kiệm và an tâm kiểm duyệt.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-white/95">
              <span className="inline-flex items-center gap-1 bg-black/10 px-2 py-0.5 rounded-md">
                <ShieldCheck size={12} /> Kiểm duyệt 100%
              </span>
              <span className="inline-flex items-center gap-1 bg-black/10 px-2 py-0.5 rounded-md">
                <Flame size={12} /> Tiết kiệm đến 70%
              </span>
              {FREE_EXCHANGE_ENABLED && (
                <Link
                  to="/giveaway"
                  className="inline-flex items-center gap-1 bg-white/25 px-2 py-0.5 rounded-md font-semibold hover:bg-white/30 active:scale-95 transition-transform"
                >
                  <Gift size={12} /> Góc 0đ
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* 2. Quick Category Icons Grid */}
        <section aria-label="Danh mục sản phẩm">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-display text-base font-bold text-slate-800">
              Danh mục nổi bật
            </h2>
            <Link
              to="/products"
              className="text-xs font-semibold text-action flex items-center gap-0.5 hover:underline"
            >
              Xem tất cả <ChevronRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
            {categories.slice(0, 8).map((cat) => (
              <Link
                key={cat.id}
                to={cat.href}
                className="group flex flex-col items-center text-center p-2 rounded-2xl bg-white border border-slate-100 shadow-2xs hover:border-pink-200 active:scale-95 transition-all"
              >
                <div className="size-12 rounded-xl bg-pink-50/80 flex items-center justify-center p-1.5 mb-1 group-hover:scale-105 transition-transform">
                  {cat.image ? (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="size-9 object-contain"
                      loading="lazy"
                    />
                  ) : (
                    <span className="text-xl">👶</span>
                  )}
                </div>
                <span className="text-[11px] font-medium text-slate-700 leading-tight line-clamp-2 max-w-[72px]">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 3. Flash Deals / Giá tốt hôm nay (Horizontal Snap Scroll) */}
        {flashDeals.length > 0 && (
          <section aria-label="Giá tốt hôm nay" className="bg-rose-50/40 -mx-3.5 px-3.5 py-3 border-y border-pink-100/60">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-1.5">
                <div className="flex size-6 items-center justify-center rounded-lg bg-[#f17899] text-white">
                  <Flame size={14} />
                </div>
                <h2 className="font-display text-base font-bold text-slate-800">
                  {mode === 'api' ? 'Tin mới được duyệt' : 'Giá tốt hôm nay'}
                </h2>
              </div>
              <Link
                to="/products?sort=price"
                className="text-xs font-semibold text-action flex items-center gap-0.5 hover:underline"
              >
                Xem thêm <ChevronRight size={14} />
              </Link>
            </div>
            <div className="flex gap-2.5 overflow-x-auto pb-1.5 scrollbar-none snap-x snap-mandatory">
              {flashDeals.map((deal) => {
                const free = deal.product.listingType === 'FREE_EXCHANGE';
                return (
                  <Link
                    key={deal.id}
                    to={deal.detailHref}
                    className="w-[140px] shrink-0 snap-start bg-white rounded-2xl p-2 border border-slate-100 shadow-2xs flex flex-col justify-between active:scale-98 transition-transform group"
                  >
                    <div>
                      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-50 mb-1.5">
                        <ListingImage
                          src={deal.image}
                          alt={deal.imageAlt}
                          className="size-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-full bg-white/95 backdrop-blur-xs text-[9px] font-bold text-action shadow-2xs">
                          {free ? '0đ' : deal.condition}
                        </span>
                        {deal.discount && !free && (
                          <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded-full bg-action text-white text-[9px] font-bold">
                            {deal.discount}
                          </span>
                        )}
                      </div>
                      <h3 className="text-xs font-medium text-slate-700 line-clamp-1 group-hover:text-primary transition-colors">
                        {deal.title}
                      </h3>
                    </div>
                    <div className="mt-1 pt-1 border-t border-slate-50 flex items-baseline gap-1">
                      <span className="text-sm font-bold text-action">
                        {free ? 'Tặng 0đ' : formatCurrency(deal.price, 'đ')}
                      </span>
                      {deal.originalPrice > deal.price && !free && (
                        <span className="text-[10px] text-slate-400 line-through">
                          {formatCurrency(deal.originalPrice, 'đ')}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. Góc Cho Tặng 0đ (nếu FREE_EXCHANGE_ENABLED) */}
        {FREE_EXCHANGE_ENABLED && (
          <section
            aria-label="Góc cho tặng 0đ"
            className="rounded-2xl bg-linear-to-r from-amber-50 to-orange-50 border border-amber-200/70 p-3 shadow-2xs flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
                <Gift size={18} />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-sm font-bold text-amber-950 truncate">
                  Tủ đồ sẻ chia 0đ
                </h3>
                <p className="text-[11px] text-amber-800 leading-tight line-clamp-1">
                  Nhận & trao tặng đồ dùng cho mẹ và bé miễn phí
                </p>
              </div>
            </div>
            <Link
              to="/giveaway"
              className="shrink-0 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs active:scale-95 transition-transform inline-flex items-center gap-1"
            >
              Nhận 0đ <ArrowRight size={12} />
            </Link>
          </section>
        )}

        {/* 5. Gợi ý dành cho bạn (Feed hàng hóa chính) */}
        <section aria-label="Gợi ý dành cho bạn" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-800">
              Gợi ý cho bạn
            </h2>
            <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  feedTab === 'ALL'
                    ? 'bg-white text-action font-bold shadow-2xs'
                    : 'text-slate-600 font-medium'
                }`}
                onClick={() => setFeedTab('ALL')}
              >
                Tất cả
              </button>
              <button
                type="button"
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  feedTab === 'NEWEST'
                    ? 'bg-white text-action font-bold shadow-2xs'
                    : 'text-slate-600 font-medium'
                }`}
                onClick={() => setFeedTab('NEWEST')}
              >
                Mới đăng
              </button>
              <button
                type="button"
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  feedTab === 'PRICE'
                    ? 'bg-white text-action font-bold shadow-2xs'
                    : 'text-slate-600 font-medium'
                }`}
                onClick={() => setFeedTab('PRICE')}
              >
                Giá tốt
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {!visibleProducts.length ? (
              <div className="col-span-2 py-8 text-center text-secondary text-sm">
                Chưa có sản phẩm nào trong mục này.
              </div>
            ) : (
              visibleProducts.map((cardData) => (
                <ProductCard key={cardData.id} data={cardData} />
              ))
            )}
          </div>

          <div className="pt-2 text-center">
            <Link
              to="/products"
              className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:text-action hover:border-pink-200 shadow-2xs active:scale-98 transition-all"
            >
              <span>Xem thêm tất cả sản phẩm</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
