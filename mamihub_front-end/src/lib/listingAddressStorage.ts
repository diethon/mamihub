const prefix = 'mamihub-listing-address:v1:';
export interface ListingArea { provinceCode: string; wardCode: string }
export function listingArea(value: unknown): ListingArea | undefined {
  if (!value || typeof value !== 'object' || !('provinceCode' in value) || !('wardCode' in value)
    || typeof value.provinceCode !== 'string' || !/^\d{2}$/.test(value.provinceCode)
    || typeof value.wardCode !== 'string' || !/^\d{5}$/.test(value.wardCode)) return;
  return { provinceCode: value.provinceCode, wardCode: value.wardCode };
}
export function sanitizeListingAddressStorage(): void {
  try {
    const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))
      .filter((key): key is string => Boolean(key?.startsWith(prefix)));
    for (const key of keys) {
      try {
        const area = listingArea(JSON.parse(localStorage.getItem(key) ?? 'null'));
        if (area) localStorage.setItem(key, JSON.stringify(area)); else localStorage.removeItem(key);
      } catch { localStorage.removeItem(key); }
    }
  } catch { /* Unavailable storage must not prevent form submission. */ }
}
