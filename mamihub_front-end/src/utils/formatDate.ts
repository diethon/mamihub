/** Explicit reference time keeps development fixtures deterministic. */
export function formatRelativeDate(
  value: string,
  reference: string,
  compact = false,
): string {
  const minutes = Math.max(
    0,
    Math.floor((Date.parse(reference) - Date.parse(value)) / 60000),
  );
  if (minutes < 60) return compact ? `${minutes}p` : `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  return compact ? `${hours}h` : `${hours} giờ trước`;
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(value));
}

export function formatTime(value: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
}

export function formatMonthYear(value: string): string {
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(date);
  return `${parts.find((part) => part.type === "month")?.value}/${parts.find((part) => part.type === "year")?.value}`;
}

export function formatDuration(seconds: number): string {
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

export function formatRelativeLabel(
  value: string,
  reference: string,
  style: string,
): string {
  const minutes = Math.max(
    0,
    Math.floor((Date.parse(reference) - Date.parse(value)) / 60000),
  );
  if (style === "Vừa xong") return "Vừa xong";
  if (style === "Hôm qua") return "Hôm qua";
  if (style === "p") return `${minutes}p`;
  if (style === " phút") return `${minutes} phút`;
  if (style === " giờ") return `${Math.floor(minutes / 60)} giờ`;
  if (style === " ngày trước")
    return `${Math.floor(minutes / 1440)} ngày trước`;
  if (style === " tuần trước")
    return `${Math.floor(minutes / 10080)} tuần trước`;
  if (style === " tháng trước")
    return `${Math.floor(minutes / 43200)} tháng trước`;
  return formatRelativeDate(value, reference);
}
