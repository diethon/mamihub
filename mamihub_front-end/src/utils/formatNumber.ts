const formatter = new Intl.NumberFormat("vi-VN");

export function formatNumber(value: number): string {
  return formatter.format(value);
}
