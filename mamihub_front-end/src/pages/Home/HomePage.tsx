import { FREE_EXCHANGE_ENABLED } from '../../lib/features';
import { useDemo } from "../../context/DemoContext";
import { mockCategories } from "../../data/mock/categories";
import { mockTestimonialReviewIds } from "../../data/mock/reviews";
import { mockReviewPresentation } from "../../data/mock/reviewPresentation";
import {
  requireReview,
  requireUser,
} from "../../data/mock/selectors";
import { getCardContext as getMockCardContext } from '../../lib/runtimeCardContext';
import { getCategoryAppearance } from "../../styles/categoryAppearance";
import { toCategoryCard, toReviewCard } from "../../lib/contentViews";
import {
  mockHomeFlashDealsData,
  mockHomeProductFeedData,
} from "../../data/mock/homeViews";

import { flashDealsIds, homeProductsIds } from "../../data/mock/feeds";
import { toFlashDealCard, toProductCard, toSearchProductCard } from "../../lib/productViews";

import { HomeHeroSection } from "./sections/HomeHeroSection";
import { HomeCategories } from "./sections/HomeCategories";
import { HomeFlashDeals } from "./sections/HomeFlashDeals";
import { HomeProductFeed } from "./sections/HomeProductFeed";
import { HomeCommunityGuarantee } from "./sections/HomeCommunityGuarantee";
import { HomeTestimonials } from "./sections/HomeTestimonials";
import { HomeGiveawayPreview } from './sections/HomeGiveawayPreview';
import { AppHomeView } from './sections/AppHomeView';
import { isNativeApp } from '../../lib/platform';
export function HomePage() {
  const { state, account, categories: apiCategories, mode, catalog } = useDemo();
  const cardContext = (id: string) =>
    getMockCardContext(id, state.products, state.users, account.favorites);
  const categories = (apiCategories ?? mockCategories).map((category) =>
    ({ ...toCategoryCard(category, getCategoryAppearance(category.id, category.slug)), ...(mode === 'api' ? { href: `/products?category=${encodeURIComponent(category.id)}` } : {}) }),
  );
  const testimonials = (mode === 'api' ? [] : mockTestimonialReviewIds).map((id) => {
    const review = requireReview(id);
    return toReviewCard(
      review,
      requireUser(review.authorId),
      mockReviewPresentation[id],
    );
  });
  const activeIds = catalog?.productIds ?? state.products.filter(product => product.status === 'ACTIVE').map(product => product.id);
  const latestHeroListings = state.products
    .filter(product => activeIds.includes(product.id) && product.status === 'ACTIVE' && (FREE_EXCHANGE_ENABLED || product.listingType === 'SALE'))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const heroSaleListings = latestHeroListings.filter(product => product.listingType === 'SALE').slice(0, 2);
  const heroExchangeListing = latestHeroListings.find(product => product.listingType === 'FREE_EXCHANGE');
  const giveawayPreview = latestHeroListings.filter(product => product.listingType === 'FREE_EXCHANGE').slice(0, 4).map(product => toSearchProductCard(cardContext(product.id)));
  const heroCandidates = [...heroSaleListings, ...(heroExchangeListing ? [heroExchangeListing] : [])];
  const heroListings = [...heroCandidates, ...latestHeroListings.filter(product => !heroCandidates.some(item => item.id === product.id))].slice(0, 3);
  const flashDeals = (mode === 'api' ? activeIds.slice(0, 3) : flashDealsIds)
    .filter(
      (id) =>
        state.products.find((product) => product.id === id)?.status ===
        "ACTIVE",
    )
    .map((id) => toFlashDealCard(cardContext(id)));
  const homeProducts = (mode === 'api' ? activeIds.slice(3) : homeProductsIds)
    .filter(
      (id) =>
        state.products.find((product) => product.id === id)?.status ===
        "ACTIVE",
    )
    .map((id) => toProductCard(cardContext(id)));

  // Web shows 4 latest (one full row) then the feed, all with the shared listing card.
  const isActive = (id: string) => state.products.find((product) => product.id === id)?.status === "ACTIVE";
  const latestCards = (mode === 'api' ? activeIds.slice(0, 4) : flashDealsIds).filter(isActive).map((id) => toSearchProductCard(cardContext(id)));
  const feedCards = (mode === 'api' ? activeIds.slice(4, 16) : homeProductsIds).filter(isActive).map((id) => toSearchProductCard(cardContext(id)));

  if (isNativeApp) {
    return (
      <AppHomeView
        categories={categories}
        flashDeals={flashDeals}
        homeProducts={homeProducts}
        mode={mode}
      />
    );
  }

  return (
    <main className="w-full pt-28 bg-surface">
      <div className="flex flex-col w-full">
        <div className="relative w-full overflow-hidden">
          <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[900px] h-[350px] bg-secondary-container/40 rounded-full blur-3xl pointer-events-none -z-10"></div>
          <div className="absolute top-48 -right-20 w-72 h-72 bg-tertiary-fixed/30 rounded-full blur-2xl pointer-events-none -z-10"></div>
          <HomeHeroSection products={heroListings} categories={categories} />
          <HomeCategories categories={categories} />
          <HomeFlashDeals
            data={mockHomeFlashDealsData}
            flashDeals={latestCards}
          />
          {FREE_EXCHANGE_ENABLED && <HomeGiveawayPreview products={giveawayPreview} />}
          <HomeProductFeed
            data={mockHomeProductFeedData}
            homeProducts={feedCards}
          />
          <HomeCommunityGuarantee />
          {testimonials.length > 0 && <HomeTestimonials testimonials={testimonials} />}
        </div>
      </div>
    </main>
  );
}
