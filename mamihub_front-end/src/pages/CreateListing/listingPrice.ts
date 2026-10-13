import { formatNumber } from '../../utils/formatNumber';

export function priceDigits(value: string): string {
  return value.replace(/[.,\s]/g, '');
}

export function displayPrice(value: string): string {
  const digits = priceDigits(value);
  const number = Number(digits);
  return digits && /^\d+$/.test(digits) && Number.isSafeInteger(number) ? formatNumber(number) : value;
}

export function savingPercent(salePrice: number, originalPrice: number): number | null {
  if (!Number.isFinite(salePrice) || !Number.isFinite(originalPrice) || salePrice <= 0 || originalPrice <= 0 || salePrice > originalPrice) return null;
  return Math.round(((originalPrice - salePrice) / originalPrice) * 100);
}
