export interface ProductCardLink { detailHref: string; }

import type { CSSProperties } from "react";
import type { IconName } from "../components/common/Icon";
import type { Product } from "./product";

export interface FlashDealCardData extends ProductCardLink {
  id: string;
  product: Product;
  imageAlt: string;
  imageDescription: string;
  image: string;
  condition: string;
  discount: string;
  className: string;
  style: CSSProperties;
  title: string;
  price: number;
  originalPrice: number;
  imageAlt2: string;
  imageDescription2: string;
  image2: string;
  sellerName: string;
  location: string;
}

export interface ProductCardData extends ProductCardLink {
  id: string;
  product: Product;
  imageAlt: string;
  imageDescription: string;
  image: string;
  condition: string;
  className: string;
  style: CSSProperties;
  title: string;
  price: number;
  originalPrice: number;
  sellerImageAlt: string;
  sellerImageDescription: string;
  sellerAvatar: string;
  sellerName: string;
  location: string;
}

export interface SearchProductCardData extends ProductCardLink {
  id: string;
  product: Product;
  image: string;
  imageAlt: string;
  condition: string;
  favoriteClassName: string;
  favoriteFilled: boolean;
  verification: string | null;
  verificationIcon: IconName | null;
  category: string;
  ageRange: string;
  title: string;
  price: number;
  originalPrice: number;
  discount: string;
  discountClassName: string;
  sellerAvatar: string | null;
  sellerAvatarAlt: string | null;
  sellerInitials: string | null;
  sellerAvatarClassName: string | null;
  sellerName: string;
  distance: string;
}

export interface GuestProductCardData extends ProductCardLink {
  id: string;
  product: Product;
  imageDescription: string;
  image: string;
  imageAlt: string;
  condition: string;
  icon: IconName;
  verification: string;
  location: string;
  postedAt: string;
  title: string;
  price: number;
  originalPrice: number;
}

export interface SellerProductCardData extends ProductCardLink {
  id: string;
  product: Product;
  imageDescription: string;
  image: string;
  imageAlt: string;
  condition: string;
  title: string;
  price: number;
  originalPrice: number;
  icon: IconName;
  note: string;
}

export interface RelatedProductCardData extends ProductCardLink {
  id: string;
  product: Product;
  imageDescription: string;
  image: string;
  imageAlt: string;
  condition: string;
  location: string;
  title: string;
  price: number;
  originalPrice: number;
  rating: string;
  weight: string;
}

export interface RecommendedProductCardData extends ProductCardLink {
  id: string;
  product: Product;
  imageAlt: string;
  image: string;
  condition: string;
  sellerLocation: string;
  title: string;
  price: number;
  originalPrice: number;
}

export interface CardPresentation {
  verification?: string | null;
  verificationIcon?: IconName | null;
  icon?: IconName;
  category?: string;
  ageRange?: string;
  sellerInitials?: string | null;
  location?: string;
  dateFormat?: "LONG" | "COMPACT" | "TODAY";
  note?: string;
  rating?: number;
  weightKg?: number;
  discountVariant?: "NEGATIVE" | "SAVINGS" | "FREESTORE" | "FREE_SHIPPING";
  discountPercentage?: number;
}
