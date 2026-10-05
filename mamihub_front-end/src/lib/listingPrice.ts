/** ListingQueryDto accepts integer VND prices up to this amount. */
export const MAX_LISTING_PRICE = 1_000_000_000;

/** Normalize saved filter URLs, including the previous int32 upper bound. */
export function listingFilterPrice(value: string | null, fallback: number): number {
  if (!value?.trim()) return fallback;
  const price = Number(value);
  if (!Number.isFinite(price)) return fallback;
  return Math.min(MAX_LISTING_PRICE, Math.max(0, Math.trunc(price)));
}
