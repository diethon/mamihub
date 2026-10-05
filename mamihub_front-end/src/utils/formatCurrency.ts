const numberFormatter = new Intl.NumberFormat("vi-VN");

export type CurrencySuffix = "đ" | " đ" | "₫" | " ₫";

/** Preserve each approved screen's spacing and currency symbol. */
export function formatCurrency(
  value: number,
  suffix: CurrencySuffix = " đ",
): string {
  return `${numberFormatter.format(value)}${suffix}`;
}
