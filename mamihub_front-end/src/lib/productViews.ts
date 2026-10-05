import { formatRelativeDate } from "../utils/formatDate";
import type { Product } from "../types/product";
import type { User } from "../types/user";
import type {
  ProductCardData,
  FlashDealCardData,
  SearchProductCardData,
  GuestProductCardData,
  SellerProductCardData,
  RelatedProductCardData,
  RecommendedProductCardData,
  CardPresentation,
} from "../types/cards";

import type { CardAppearance } from "../styles/cardAppearance";

// Pure UI projections: the same functions can receive future API responses.
interface ProductViewContext {
  product: Product;
  seller: User;
  presentation: CardPresentation;
  appearance: CardAppearance;
  referenceTime: string;
  isFavorite: boolean;
  detailHref?: string;
}

function discount(presentation: CardPresentation): string {
  if (presentation.discountVariant === "NEGATIVE")
    return `-${presentation.discountPercentage}%`;
  if (presentation.discountVariant === "SAVINGS")
    return `Tiết kiệm ${presentation.discountPercentage}%`;
  if (presentation.discountVariant === "FREESTORE") return "Freestore";
  if (presentation.discountVariant === "FREE_SHIPPING") return "Freeship";
  return "";
}

function location(context: ProductViewContext): string {
  const label = context.presentation.location ?? context.product.location;
  if (
    context.presentation.dateFormat === "LONG" ||
    context.presentation.dateFormat === "COMPACT"
  )
    return `${label} · ${formatRelativeDate(context.product.createdAt, context.referenceTime, context.presentation.dateFormat === "COMPACT")}`;
  return label;
}

function base({ product, detailHref }: ProductViewContext) {
  return {
    id: product.id,
    detailHref: detailHref ?? `/products/${product.slug}`,
    product,
    title: product.name,
    price: product.price,
    originalPrice: product.originalPrice,
    image: product.images[0] ?? "",
    imageAlt: product.imageAlt,
    imageDescription: product.imageDescription ?? product.imageAlt,
    condition: product.conditionDescription,
  };
}

export function toProductCard(context: ProductViewContext): ProductCardData {
  const { seller, appearance } = context;
  return {
    ...base(context),
    className: appearance.className ?? "",
    style: appearance.style ?? {},
    sellerName: seller.name,
    sellerAvatar: seller.avatar ?? "",
    sellerImageAlt: seller.avatarAlt ?? seller.name,
    sellerImageDescription:
      seller.avatarDescription ?? seller.avatarAlt ?? seller.name,
    location: location(context),
  };
}

export function toFlashDealCard(
  context: ProductViewContext,
): FlashDealCardData {
  const { seller, presentation, appearance } = context;
  return {
    ...base(context),
    className: appearance.className ?? "",
    style: appearance.style ?? {},
    discount: discount(presentation),
    image2: seller.avatar ?? "",
    imageAlt2: seller.avatarAlt ?? seller.name,
    imageDescription2:
      seller.avatarDescription ?? seller.avatarAlt ?? seller.name,
    sellerName: seller.name,
    location: location(context),
  };
}

export function toSearchProductCard(
  context: ProductViewContext,
): SearchProductCardData {
  const { seller, presentation, appearance } = context;
  return {
    ...base(context),
    favoriteClassName: appearance.favoriteClassName ?? "",
    favoriteFilled: context.isFavorite,
    verification: presentation.verification ?? null,
    verificationIcon: presentation.verificationIcon ?? null,
    category: presentation.category ?? "",
    ageRange: presentation.ageRange ?? "",
    discount: discount(presentation),
    discountClassName: appearance.discountClassName ?? "",
    sellerName: seller.name,
    sellerAvatar: seller.avatar ?? null,
    sellerAvatarAlt: seller.avatarAlt ?? null,
    sellerInitials: presentation.sellerInitials ?? null,
    sellerAvatarClassName: appearance.sellerAvatarClassName ?? null,
    distance: context.product.distanceKm == null ? context.product.location : `Cách ${context.product.distanceKm.toFixed(1)}km`,
  };
}

export function toGuestProductCard(
  context: ProductViewContext,
): GuestProductCardData {
  const { presentation } = context;
  return {
    ...base(context),
    icon: presentation.icon ?? "verified",
    verification: presentation.verification ?? "",
    location: presentation.location ?? context.seller.name,
    postedAt:
      presentation.dateFormat === "TODAY"
        ? "Hôm nay"
        : formatRelativeDate(context.product.createdAt, context.referenceTime),
  };
}

export function toSellerProductCard(
  context: ProductViewContext,
): SellerProductCardData {
  return {
    ...base(context),
    icon: context.presentation.icon ?? "verified",
    note: context.presentation.note ?? "",
  };
}

export function toRelatedProductCard(
  context: ProductViewContext,
): RelatedProductCardData {
  return {
    ...base(context),
    location: context.presentation.location ?? context.product.location,
    rating: context.presentation.rating == null ? '' : context.presentation.rating.toFixed(1),
    weight: context.presentation.weightKg == null ? '' : `${context.presentation.weightKg.toFixed(1)} kg`,
  };
}

export function toRecommendedProductCard(
  context: ProductViewContext,
): RecommendedProductCardData {
  return {
    ...base(context),
    sellerLocation: `${context.seller.name} • ${context.product.distanceKm == null ? context.product.location : `${context.product.distanceKm.toFixed(1)}km`}`,
  };
}
