/** Never log raw provider bodies, assistant prose, request context or URL query strings. */
export function safeMarketExcerpt(value: string, limit = 600): string {
  return value
    .replace(
      /(?:địa chỉ|address|liên hệ|contact|hotline|người bán|seller|khách hàng|customer)\s*[:：][^\n]*/giu,
      '[đã ẩn thông tin liên hệ]',
    )
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/giu, '[email đã ẩn]')
    .replace(
      /(?<!\d)(?:\+?84|0)[\s.-]*(?:\d[\s.-]*){8,10}(?!\d)/gu,
      '[điện thoại đã ẩn]',
    )
    .replace(/\bBearer\s+[^\s,;]+|\bsk-(?:or-)?[\w-]+/giu, '[khóa đã ẩn]')
    .replace(
      /\b(?:api[_ -]?key|access[_ -]?token|refresh[_ -]?token|password|secret)\s*[:=]\s*[^\s,;]+/giu,
      '[khóa đã ẩn]',
    )
    .replace(/https?:\/\/\S+/giu, '[liên kết đã ẩn]')
    .replace(/\s+/gu, ' ')
    .trim()
    .slice(0, limit);
}

export function safeMarketSourceUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password
    )
      return undefined;
    url.search = '';
    url.hash = '';
    url.pathname = safeMarketExcerpt(decodeURIComponent(url.pathname), 300);
    return url.toString();
  } catch {
    return undefined;
  }
}
