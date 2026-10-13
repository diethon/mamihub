// API values mirror the Prisma enums; labels belong to the UI.
export const USAGE_DURATIONS = ['UNUSED', 'UNDER_3_MONTHS', 'THREE_TO_SIX_MONTHS', 'SIX_TO_TWELVE_MONTHS', 'ONE_TO_TWO_YEARS', 'OVER_TWO_YEARS'] as const;
export const LISTING_ACCESSORIES = ['COMPLETE_SET', 'BOX', 'MANUAL', 'RECEIPT', 'EXTRA_ACCESSORIES', 'OTHER'] as const;
export const WARRANTY_STATUSES = ['NONE', 'ACTIVE'] as const;
export type UsageDuration = typeof USAGE_DURATIONS[number];
export const USAGE_DURATION_LABELS: Record<UsageDuration, string> = {
  UNUSED: 'Chưa sử dụng', UNDER_3_MONTHS: 'Dưới 3 tháng', THREE_TO_SIX_MONTHS: '3–6 tháng',
  SIX_TO_TWELVE_MONTHS: '6–12 tháng', ONE_TO_TWO_YEARS: '1–2 năm', OVER_TWO_YEARS: 'Trên 2 năm',
};
export type ListingAccessory = typeof LISTING_ACCESSORIES[number];
export type WarrantyStatus = typeof WARRANTY_STATUSES[number];
export interface ListingMetadata {
  brand?: string | null; model?: string | null;
  usageDuration?: UsageDuration | null;
  hasDefects?: boolean | null; defectDescription?: string | null;
  accessories?: ListingAccessory[]; accessoriesOther?: string | null;
  warrantyStatus?: WarrantyStatus | null; warrantyExpiresAt?: string | null;
  negotiable?: boolean;
  clothingSize?: string | null; material?: string | null;
  expiresAt?: string | null; isSealed?: boolean | null; quantityLabel?: string | null;
}
