import { FREE_EXCHANGE_ENABLED } from '../../lib/features';
import { formatCurrency } from "../../utils/formatCurrency";
import {
  mockExplorePageData,
  mockFilterSidebarData,
} from "../../data/mock/exploreViews";
import { mockCategories } from "../../data/mock/categories";
import { mockListingCapabilities } from "../../data/mock/listingCapabilities";
import { useDemo } from "../../context/DemoContext";
import {
  filterProducts,
  filtersFromParams,
  emptyFilters,
  type ListingFilters,
} from "../../lib/filterProducts";
import { toSearchProductCard } from "../../lib/productViews";
import { EXPLORE_PAGE_SIZE } from "../../lib/filterProducts";
import { getCardContext as getMockCardContext } from '../../lib/runtimeCardContext';
import { Icon } from "../../components/common/Icon";
import { Link, useSearchParams } from "react-router";
import { FilterSidebar } from "./sections/FilterSidebar";
import { SearchResults } from "./sections/SearchResults";
import { useState } from 'react';
import { Button } from '../../components/ui/button';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerTrigger, DrawerClose, DrawerFooter } from '../../components/ui/drawer';
import { ExploreSkeleton } from './sections/ExploreSkeleton';
import './ExplorePage.css';
import { useQueryClient } from '@tanstack/react-query';
import type { Province } from '../../api/locations.api';
import { Gift } from 'lucide-react';
import { MarketplaceFilters } from './sections/MarketplaceFilters';
import { MAX_LISTING_PRICE, listingFilterPrice } from '../../lib/listingPrice';
export function ExplorePage({ preset }: { preset?: 'giveaway' }) {
  const giveaway = FREE_EXCHANGE_ENABLED && preset === 'giveaway';
  const { state, account, categories: apiCategories, catalog, catalogLoading, mode } = useDemo();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const queryClient = useQueryClient();
  const categories = apiCategories ?? mockCategories;
  const [params, setParams] = useSearchParams();
  const parsedFilters = filtersFromParams(params);
  const filters = giveaway ? { ...parsedFilters, min: 0, max: MAX_LISTING_PRICE } : mode === 'api' ? { ...parsedFilters, min: listingFilterPrice(params.get('min'), 0), max: listingFilterPrice(params.get('max'), MAX_LISTING_PRICE) } : parsedFilters;
  const update = (value: ListingFilters) => {
    if (value.min > value.max) return;
    const next = new URLSearchParams(params);
    next.set("category", value.categories.join(","));
    next.set("condition", value.conditions.join(","));
    next.set("min", String(value.min));
    if (mode === 'api' && value.max === MAX_LISTING_PRICE) next.delete('max');
    else next.set("max", String(value.max));
    next.set("location", value.location);
    next.set("near", value.near ? "1" : "0");
    next.set("rating", String(value.rating));
    next.set("verified", value.verified ? "1" : "0");
    next.set("sanitized", value.sanitized ? "1" : "0");
    next.set("freeship", value.freeship ? "1" : "0");
    next.set("delivery", value.delivery.join(","));
    next.set("page", "1");
    if (giveaway) { next.delete("min"); next.delete("max"); next.delete("listingType"); }
    setParams(next);
  };
  const reset = () => {
    if (mode !== 'api') { update(emptyFilters); return; }
    const next = new URLSearchParams();
    if (params.get('q')) next.set('q', params.get('q') ?? '');
    if (!giveaway && params.get('favorites')) next.set('favorites', '1');
    setParams(next);
  };
  const favoritesView = !giveaway && params.get('favorites') === '1';
  const matched = (mode === 'api' ? (favoritesView ? state.products.filter(product => account.favorites.includes(product.id)) : state.products.filter(product => catalog?.productIds.includes(product.id))) : filterProducts(
    state.products,
    state.users,
    params.get("q") ?? "",
    filters,
    params.get("sort") ?? "relevant",
    mockListingCapabilities,
  )).filter(
    (product) =>
      (FREE_EXCHANGE_ENABLED || product.listingType === 'SALE') && (giveaway ? product.listingType === 'FREE_EXCHANGE' : mode === 'api' || !params.get('listingType') || product.listingType === params.get('listingType')) && (!favoritesView || account.favorites.includes(product.id)),
  );
  const total = mode === 'api' && !favoritesView ? catalog?.total ?? 0 : matched.length;
  const pageCount = Math.max(1, Math.ceil(total / EXPLORE_PAGE_SIZE));
  const page = Math.min(
    pageCount,
    Math.max(1, Number(params.get("page")) || 1),
  );
  const move = (number: number) => {
    const next = new URLSearchParams(params);
    next.set("page", String(Math.min(pageCount, Math.max(1, number))));
    setParams(next);
  };
  const searchProducts = matched
    .slice(mode === 'api' && !favoritesView ? 0 : (page - 1) * EXPLORE_PAGE_SIZE, mode === 'api' && !favoritesView ? EXPLORE_PAGE_SIZE : page * EXPLORE_PAGE_SIZE)
    .map((product) =>
      toSearchProductCard(
        getMockCardContext(
          product.id,
          state.products,
          state.users,
          account.favorites,
        ),
      ),
    );
  const data = {
    ...mockExplorePageData,
    queryLabel:
      favoritesView
        ? "Yêu thích của mẹ"
        : params.get("q") || "Tất cả sản phẩm",
    resultCountLabel: total,
    selectedCategoryLabel:
      filters.categories
        .map(
          (id) => categories.find((category) => category.id === id || category.slug === id)?.name,
        )
        .filter(Boolean)
        .join(", ") || "Tất cả danh mục",
    maximumPriceLabel: filters.max,
    conditionLabel: filters.conditions.join(", ") || "Mọi tình trạng",
    rangeLabel: total
      ? String((page - 1) * EXPLORE_PAGE_SIZE + 1) +
        "–" +
        Math.min(page * EXPLORE_PAGE_SIZE, total) +
        " / " +
        total
      : "0 sản phẩm",
    currentPage: page,
    nextPage: Math.min(page + 1, pageCount),
    thirdPage: Math.min(page + 2, pageCount),
    lastPage: pageCount,
  };
  const conditionLabels = { NEW: 'Mới 100%', LIKE_NEW: 'Như mới', GOOD: 'Còn tốt', USED: 'Đã sử dụng' };
  const selectedProvince = queryClient.getQueryData<Province[]>(['provinces'])?.find(province => province.code === params.get('provinceCode'));
  const clearParam = (key: string) => {
    const next = new URLSearchParams(params);
    next.delete(key);
    next.set('page', '1');
    setParams(next);
  };
  const activeChips = [
    ...(filters.categories.length ? [{ label: data.selectedCategoryLabel, clear: () => update({ ...filters, categories: [] }), name: 'danh mục' }] : []),
    ...(filters.conditions.length ? [{ label: filters.conditions.map(value => conditionLabels[value]).join(', '), clear: () => update({ ...filters, conditions: [] }), name: 'tình trạng' }] : []),
    ...(!giveaway && (filters.min > 0 || filters.max !== (mode === 'api' ? MAX_LISTING_PRICE : emptyFilters.max)) ? [{ label: `${formatCurrency(filters.min, 'đ')} – ${filters.max === MAX_LISTING_PRICE ? 'Không giới hạn' : formatCurrency(filters.max, 'đ')}`, clear: () => update({ ...filters, min: 0, max: mode === 'api' ? MAX_LISTING_PRICE : 2500000 }), name: 'giá' }] : []),
    ...(FREE_EXCHANGE_ENABLED && !giveaway && params.get('listingType') ? [{ label: params.get('listingType') === 'FREE_EXCHANGE' ? 'Cho tặng 0đ' : 'Đang bán', clear: () => clearParam('listingType'), name: 'loại tin' }] : []),
    ...(params.get('provinceCode') ? [{ label: selectedProvince?.name ?? 'Tỉnh / Thành phố đã chọn', clear: () => clearParam('provinceCode'), name: 'tỉnh / thành phố' }] : []),
    ...(filters.location ? [{ label: filters.location, clear: () => update({ ...filters, location: '' }), name: 'khu vực' }] : []),
  ];
  const hasFilters = activeChips.length > 0 || filters.near || filters.verified || filters.sanitized || filters.freeship || filters.rating > 0 || filters.delivery.length > 0;
  const paginationStyle = 'flex size-9 shrink-0 items-center justify-center rounded-full text-sm text-secondary transition-colors duration-200 hover:bg-surface-container-low hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40';
  return (
    <main className={`${giveaway ? 'giveaway-page ' : ''}explore-page w-full bg-surface pt-28 font-sans`}>
      <div className="mx-auto w-full max-w-[1440px] px-4 pb-16 pt-6 md:px-6 md:pb-20 md:pt-8 lg:px-8">
        {giveaway ? <>
          <nav aria-label="Đường dẫn trang" className="mb-4 flex items-center gap-2 text-xs text-secondary"><Link to="/" className="rounded-sm hover:text-action-hover focus-visible:outline-2 focus-visible:outline-primary">Trang chủ</Link><span aria-hidden="true">/</span><span aria-current="page">Cho tặng 0đ</span></nav>
          <header className="mb-5 flex min-h-[200px] flex-wrap items-center justify-between gap-5 rounded-3xl bg-surface-container-low px-5 py-6 md:px-8 md:py-7">
            <div className="max-w-2xl">
              <h1 className="flex items-center gap-2 text-sm font-semibold text-action-hover"><Gift size={18} aria-hidden="true" />Cho tặng 0đ</h1>
              <p className="mt-2 font-display text-[28px] font-semibold leading-tight text-on-surface md:text-[34px]">Đồ còn tốt, mình trao lại nhau.</p>
              <p className="mt-3 text-sm leading-6 text-secondary">Những món đồ được cộng đồng MamiHub chia sẻ lại hoàn toàn miễn phí.</p>
              <p className="mt-1 text-[13px] leading-6 text-secondary">Món đồ cũ của mẹ có thể hữu ích cho một gia đình khác.</p>
            </div>
            <Button asChild variant="outline" className="h-11 rounded-xl border-secondary-container bg-surface text-primary shadow-none hover:bg-secondary-container/40"><Link to="/listings/new?listingType=FREE_EXCHANGE"><Gift size={16} aria-hidden="true" />Đăng món đồ cho tặng</Link></Button>
          </header>
          <div role="group" aria-label="Danh mục cho tặng" className="mb-6 flex gap-2 overflow-x-auto pb-2">
            <button type="button" aria-pressed={!filters.categories.length} onClick={() => update({ ...filters, categories: [] })} className={`shrink-0 rounded-full border px-4 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${!filters.categories.length ? 'border-action bg-action text-on-primary' : 'border-border bg-surface text-secondary hover:border-secondary-container hover:text-primary'}`}>Tất cả</button>
            {categories.map(category => {
              const selected = filters.categories.includes(category.id) || filters.categories.includes(category.slug);
              return <button key={category.id} type="button" aria-pressed={selected} onClick={() => update({ ...filters, categories: selected ? [] : [category.id] })} className={`shrink-0 rounded-full border px-4 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${selected ? 'border-action bg-action text-on-primary' : 'border-border bg-surface text-secondary hover:border-secondary-container hover:text-primary'}`}>{category.name}</button>;
            })}
          </div>
        </> : <>
        <header className="mb-6 md:mb-8">
          <nav aria-label="Đường dẫn trang" className="mb-3 flex items-center gap-2 text-xs leading-5 text-secondary">
            <Link to="/" className="rounded-sm transition-colors hover:text-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Trang chủ</Link>
            <span aria-hidden="true" className="text-outline">/</span>
            <Link to="/products" aria-current="page" className="rounded-sm text-secondary focus-visible:outline-2 focus-visible:outline-primary">Khám phá</Link>
          </nav>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <h1 className="break-words text-[28px] font-bold leading-tight tracking-tight text-on-surface md:text-[32px]">
                {params.get('q') ? <>Kết quả cho <span className="text-primary">{data.queryLabel}</span></> : 'Khám phá sản phẩm'}
              </h1>
              <p className="mt-2 text-sm leading-6 text-secondary">Tìm đồ phù hợp cho mẹ và bé</p>
            </div>
            <span className="inline-flex shrink-0 items-center rounded-full border border-secondary-container/70 bg-surface-container-low px-3 py-1.5 text-[13px] font-medium text-action-hover">{total} sản phẩm</span>
          </div>
        </header>
        </>}
                  <div className={`${mode === 'api' || giveaway ? 'hidden' : 'flex'} items-center gap-space-xs overflow-x-auto pb-space-sm mb-space-lg scrollbar-none`}>
            <button
              className="filter-chip-toggle inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-label-md text-label-md bg-secondary-container text-primary shadow-xs hover:opacity-90 transition-all"
              type="button"
              aria-pressed={filters.near}
              disabled={mode === 'api'}
              onClick={() => update({ ...filters, near: !filters.near })}
            >
              <Icon name="check" className="text-[16px]" />
              <span>{"Gần tôi (< 5km)"}</span>
            </button>
            <button
              className="filter-chip-toggle inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-label-md text-label-md bg-surface-container-lowest text-secondary shadow-xs hover:bg-secondary-container/40 hover:text-primary transition-all"
              type="button"
              aria-pressed={filters.verified}
              disabled={mode === 'api'}
              onClick={() =>
                update({ ...filters, verified: !filters.verified })
              }
            >
              <Icon name="verified" className="text-[16px]" />
              <span>{"Người bán xác thực"}</span>
            </button>
            <button
              className="filter-chip-toggle inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-label-md text-label-md bg-surface-container-lowest text-secondary shadow-xs hover:bg-secondary-container/40 hover:text-primary transition-all"
              type="button"
              aria-pressed={filters.freeship}
              disabled={mode === 'api'}
              onClick={() =>
                update({ ...filters, freeship: !filters.freeship })
              }
            >
              <Icon name="local_shipping" className="text-[16px]" />
              <span>{"Freeship MamiHub"}</span>
            </button>
            <button
              className="filter-chip-toggle inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-label-md text-label-md bg-secondary-container text-primary shadow-xs hover:opacity-90 transition-all"
              type="button"
              aria-pressed={filters.conditions.includes("LIKE_NEW")}
              onClick={() =>
                update({
                  ...filters,
                  conditions: filters.conditions.includes("LIKE_NEW")
                    ? []
                    : ["LIKE_NEW"],
                })
              }
            >
              <Icon name="check" className="text-[16px]" />
              <span>{"Như mới (99%)"}</span>
            </button>
            <button
              className="filter-chip-toggle inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-label-md text-label-md bg-surface-container-lowest text-secondary shadow-xs hover:bg-secondary-container/40 hover:text-primary transition-all"
              type="button"
              aria-pressed={filters.conditions.includes("NEW")}
              onClick={() =>
                update({
                  ...filters,
                  conditions: filters.conditions.includes("NEW") ? [] : ["NEW"],
                })
              }
            >
              <Icon name="new_releases" className="text-[16px]" />
              <span>{"Mới 100% nguyên hộp"}</span>
            </button>
            <button
              className="filter-chip-toggle inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-label-md text-label-md bg-surface-container-lowest text-secondary shadow-xs hover:bg-secondary-container/40 hover:text-primary transition-all"
              type="button"
              aria-pressed={filters.sanitized}
              onClick={() =>
                update({ ...filters, sanitized: !filters.sanitized })
              }
            >
              <Icon name="sanitizer" className="text-[16px]" />
              <span>{"Đã khử trùng UV"}</span>
            </button>
          </div>

        <div className="explore-layout">
          {mode === 'api' ? <FilterSidebar giveaway={giveaway} data={mockFilterSidebarData} filters={filters} onChange={update} onReset={reset} onApply={() => { update(filters); document.getElementById('search-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} /> : <div className="explore-sidebar"><FilterSidebar giveaway={giveaway} data={mockFilterSidebarData} filters={filters} onChange={update} onReset={reset} onApply={() => { update(filters); document.getElementById('search-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} /></div>}
          <section className="min-w-0" aria-label="Kết quả sản phẩm">
            {FREE_EXCHANGE_ENABLED && !giveaway && <div role="group" aria-label="Loại tin đăng nhanh" className="mb-4 flex gap-2 overflow-x-auto pb-1">
              {([{ value: '', label: 'Tất cả' }, { value: 'SALE', label: 'Đang bán' }, { value: 'FREE_EXCHANGE', label: 'Cho tặng 0đ' }] as const).map(({ value, label }) => <button key={value} type="button" aria-pressed={(params.get('listingType') ?? '') === value} onClick={() => { const next = new URLSearchParams(params); if (value) next.set('listingType', value); else next.delete('listingType'); next.set('page', '1'); setParams(next); }} className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${(params.get('listingType') ?? '') === value ? 'border-secondary-container bg-surface-container-low text-action-hover' : 'border-border/70 bg-surface text-secondary hover:border-secondary-container hover:text-primary'}`}>{value === 'FREE_EXCHANGE' && <Gift size={15} aria-hidden="true" />}{label}</button>)}
            </div>}
            <div className="mb-5 flex min-h-14 flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/60 bg-surface px-3 py-3 md:px-4">
              <div className="flex items-center gap-2 min-[1100px]:hidden">
                <Drawer open={filtersOpen} onOpenChange={setFiltersOpen}>
                  <DrawerTrigger asChild><Button variant="outline" className="h-10 rounded-xl border-secondary-container shadow-none"><Icon name="tune" className="text-[18px]" />Bộ lọc{hasFilters && <span className="size-1.5 rounded-full bg-primary-container" aria-hidden="true" />}</Button></DrawerTrigger>
                  <DrawerContent className="rounded-t-3xl">
                    <DrawerHeader><DrawerTitle>{giveaway ? 'Lọc đồ cho tặng' : 'Lọc sản phẩm'}</DrawerTitle><DrawerDescription>{giveaway ? 'Chọn danh mục, tình trạng và khu vực.' : 'Chọn danh mục, loại tin, tình trạng, giá và khu vực.'}</DrawerDescription></DrawerHeader>
                    <div className="overflow-y-auto px-5 pb-5">{mode === 'api' ? <MarketplaceFilters giveaway={giveaway} filters={filters} onChange={update} onReset={reset} /> : <FilterSidebar giveaway={giveaway} data={mockFilterSidebarData} filters={filters} onChange={update} onReset={reset} onApply={() => { update(filters); setFiltersOpen(false); }} />}</div>
                    <DrawerFooter className="shrink-0 border-t border-border/60 pb-[max(16px,env(safe-area-inset-bottom))]"><DrawerClose asChild><Button className="h-11 rounded-xl">Xem kết quả</Button></DrawerClose></DrawerFooter>
                  </DrawerContent>
                </Drawer>
              </div>
              <p className="hidden text-[13px] text-secondary min-[1100px]:block">{giveaway ? `${total} món đồ · ${data.rangeLabel}` : data.rangeLabel}</p>
              <div className="ml-auto flex min-w-0 items-center gap-2">
                <label htmlFor="sort-select" className="sr-only text-[13px] text-secondary min-[480px]:not-sr-only">Sắp xếp</label>
                <div className="relative min-w-0">
                  <select id="sort-select" className="h-10 w-full max-w-[160px] appearance-none rounded-xl border border-border/70 bg-surface py-2 pl-3 pr-8 text-[13px] font-medium text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary min-[480px]:max-w-[200px]" value={giveaway ? (params.get('sort') === 'oldest' ? 'oldest' : 'newest') : params.get('sort') ?? (mode === 'api' ? 'newest' : 'relevant')} onChange={event => { const next = new URLSearchParams(params); next.set('sort', event.target.value); next.set('page', '1'); setParams(next); }}>
                    {mode !== 'api' && !giveaway && <option value="relevant">Phù hợp nhất</option>}
                    <option value="newest">Mới đăng nhất</option><option value="oldest">Cũ nhất</option>{!giveaway && <><option value="price-asc">Giá: Thấp đến cao</option><option value="price-desc">Giá: Cao đến thấp</option></>}
                    {mode !== 'api' && !giveaway && <option value="popular">Được quan tâm nhất</option>}
                  </select>
                  <Icon name="expand_more" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[16px] text-secondary" />
                </div>
              </div>
              {(activeChips.length > 0 || hasFilters || params.get('q')) && <div className="flex w-full flex-wrap items-center gap-2 border-t border-border/60 pt-3">
                {activeChips.map(chip => <span key={chip.name} className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-secondary-container bg-surface-container-low py-1 pl-3 pr-1 text-xs font-medium text-action-hover"><span className="break-words">{chip.label}</span><button type="button" onClick={chip.clear} aria-label={`Xóa lọc ${chip.name}`} className="flex size-6 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-secondary-container focus-visible:outline-2 focus-visible:outline-primary"><Icon name="close" className="text-[14px]" /></button></span>)}
                {hasFilters && <Button variant="link" className="h-8 px-1 text-xs text-primary hover:text-action-hover" onClick={reset}>Xóa tất cả</Button>}
                {params.get('q') && <Button variant="link" className="h-8 px-1 text-xs text-secondary hover:text-action-hover" onClick={() => { const next = new URLSearchParams(params); next.delete('q'); next.set('page', '1'); setParams(next); }}>Xóa tìm kiếm</Button>}
              </div>}
            </div>
            <div id="search-results" className="scroll-mt-36" aria-busy={mode === 'api' && catalogLoading}>
              {mode === 'api' && catalogLoading ? <ExploreSkeleton /> : searchProducts.length ? <SearchResults searchProducts={searchProducts} variant="explore" /> : <div role="status" className="flex min-h-80 flex-col items-center justify-center rounded-2xl bg-surface-container-low/50 px-5 py-10 text-center">
                <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-secondary-container/50 text-primary">{giveaway ? <Gift size={24} aria-hidden="true" /> : <Icon name="search" className="text-[24px]" />}</span>
                <h2 className="text-lg font-semibold">{giveaway ? 'Chưa có món đồ phù hợp' : 'Không tìm thấy sản phẩm phù hợp'}</h2><p className="mt-2 text-sm leading-6 text-secondary">{giveaway ? 'Thử thay đổi danh mục hoặc khu vực để xem thêm đồ được cộng đồng chia sẻ.' : 'Hãy thử thay đổi bộ lọc hoặc khoảng giá.'}</p><Button variant="outline" className="mt-5 rounded-xl border-secondary-container text-primary shadow-none" onClick={reset}>Xóa bộ lọc</Button>
              </div>}
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface-container-low px-4 py-4 md:px-5">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Icon name="verified_user" className="shrink-0 text-[24px] text-primary-container" />
                <div><h2 className="text-sm font-semibold">{giveaway ? 'Cho tặng vẫn được kiểm duyệt' : mode === 'api' ? 'Mua bán có kiểm duyệt' : 'Bảo chứng MamiHub 48 Giờ'}</h2><p className="mt-1 text-xs leading-5 text-secondary">{giveaway ? 'Tin đăng cho tặng cũng được MamiHub kiểm duyệt trước khi công khai.' : mode === 'api' ? 'Tin đăng được admin duyệt trước khi công khai.' : '100% người bán đã xác thực căn cước & sổ khám mẹ bé. Đổi trả an tâm nếu sản phẩm không đúng độ mới mô tả.'}</p></div>
              </div>
              <Link to={giveaway ? '/help#free' : '/help#buy'} className="inline-flex min-h-9 shrink-0 items-center rounded-lg px-2 text-xs font-medium text-primary transition-colors hover:bg-secondary-container/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Tìm hiểu thêm</Link>
            </div>
            <nav aria-label="Phân trang danh sách" className="mt-7 flex items-center justify-center gap-1.5">
              <button type="button" aria-label="Trang trước" className={paginationStyle} onClick={() => move(page - 1)} disabled={page === 1}><Icon name="chevron_left" className="text-[18px]" /></button>
              <button type="button" aria-current="page" aria-label={`Trang ${data.currentPage}`} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-action text-sm font-semibold text-on-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" onClick={() => move(page)}>{data.currentPage}</button>
              <button type="button" className={paginationStyle} onClick={() => move(page + 1)} hidden={data.nextPage === data.currentPage} disabled={page === pageCount}>{data.nextPage}</button>
              <button type="button" className={paginationStyle} onClick={() => move(page + 2)} hidden={data.thirdPage <= data.nextPage} disabled={page === pageCount}>{data.thirdPage}</button>
              <span hidden={data.lastPage <= data.thirdPage + 1} className="px-1 text-xs text-secondary">…</span>
              <button type="button" className={paginationStyle} onClick={() => move(pageCount)} hidden={data.lastPage <= data.thirdPage}>{data.lastPage}</button>
              <button type="button" aria-label="Trang tiếp theo" className={paginationStyle} onClick={() => move(page + 1)} disabled={page === pageCount}><Icon name="chevron_right" className="text-[18px]" /></button>
            </nav>
          </section>
        </div>
      </div>
    </main>
  );
}
