import type { ListingMetadata } from './listingMetadata';
export type ProductCondition = "NEW" | "LIKE_NEW" | "GOOD" | "USED";
export type ProductStatus = "DRAFT" | "PENDING" | "ACTIVE" | "REJECTED" | "SOLD" | "HIDDEN" | "RESERVED";
export type ListingType = "SALE" | "FREE_EXCHANGE";

/** A marketplace listing. Buyer and seller are capabilities of the same User. */
export interface Product extends ListingMetadata {
  uploads?: { id: string | null; url: string }[];
  stock?: number;
  id: string;
  slug: string;
  name: string;
  description?: string;
  price: number;
  originalPrice: number;
  images: string[];
  imageAlt: string;
  imageDescription?: string;
  categoryId: string;
  sellerId: string;
  condition: ProductCondition;
  conditionDescription: string;
  status: ProductStatus;
  rejectionReason?: string | null;
  isPlanLocked?: boolean;
  listingType: ListingType;
  location: string;
  addressLine?: string | null;
  provinceCode?: string | null; provinceName?: string | null; wardCode?: string | null; wardName?: string | null;
  distanceKm?: number;
  createdAt: string;
  video?: string;
  allowInspection?: boolean;
  allowCod?: boolean;
  ageRangeMonths?: { min: number; max: number };
}
