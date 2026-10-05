export function formatPhone(value: string): string {
  return value.length === 10
    ? `${value.slice(0, 4)}.${value.slice(4, 7)}.${value.slice(7)}`
    : value;
}
