import type { ListingsService } from '../listings/listings.service.js';

type SocialProduct = Pick<Awaited<ReturnType<ListingsService['get']>>, 'slug' | 'name' | 'description' | 'conditionDescription' | 'price' | 'listingType' | 'images' | 'imageAlt'>;
export const DEFAULT_SOCIAL_IMAGE = '/assets/images/Tho.png';

export function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function plainText(value: string, maxLength: number): string {
  const text = value.replace(/<[^>]*>/g, ' ').replace(/[\s\p{Cc}]+/gu, ' ').trim();
  const characters = Array.from(text);
  return characters.length > maxLength ? `${characters.slice(0, maxLength - 1).join('').trimEnd()}…` : text;
}

export function socialImage(images: string[], origin: string): { url: string; width?: number; height?: number; type?: string } {
  for (const source of images) {
    if (!source.trim()) continue;
    // Bare legacy filenames are not public image URLs. Root-relative assets
    // remain supported; reject protocol-relative hosts and backslash variants.
    if (!/^https?:\/\//i.test(source) && !/^\/(?![/\\])/.test(source)) continue;
    try {
      const url = new URL(source, origin);
      if (url.hostname === 'res.cloudinary.com') {
        // Legacy HTTP uploads are available over TLS too. Private/authenticated
        // delivery and expiring access tokens cannot be used for public cards.
        if (!/^\/[^/]+\/image\/upload\//.test(url.pathname) || url.searchParams.has('__cld_token__')) continue;
        if (url.protocol === 'http:') url.protocol = 'https:';
      }
      if (url.protocol !== 'https:' || url.username || url.password) continue;
      // Preserve version/public ID and pad instead of cropping the product photo.
      // Signed or already transformed URLs are kept intact.
      if (url.hostname === 'res.cloudinary.com' && /^\/[^/]+\/image\/upload\/v\d+\//.test(url.pathname)) {
        url.pathname = url.pathname.replace('/image/upload/', '/image/upload/c_pad,w_1200,h_630,b_white/f_jpg,q_85/');
        return { url: url.href, width: 1200, height: 630, type: 'image/jpeg' };
      }
      return { url: url.href };
    } catch { /* Legacy invalid images must not break the product page. */ }
  }
  return { url: new URL(DEFAULT_SOCIAL_IMAGE, origin).href, type: 'image/png', width: 2000, height: 2000 };
}

/** Render only escaped text/attributes; no product data is executable HTML. */
export function renderProductHtml(shell: string, product: SocialProduct, origin: string): string {
  const price = product.listingType === 'FREE_EXCHANGE' ? 'Trao tặng miễn phí (0đ)' : `${new Intl.NumberFormat('vi-VN').format(product.price)} ₫`;
  // Price in the title remains visible even when a platform omits descriptions.
  const title = `${plainText(product.name, 120)} · ${price} | MamiHub`;
  const summary = plainText(product.description, 200) || 'Khám phá đồ dùng mẹ và bé trong cộng đồng MamiHub.';
  const condition = plainText(product.conditionDescription, 60);
  const description = plainText([price, condition ? `Tình trạng: ${condition}` : '', summary].filter(Boolean).join(' · '), 200);
  const canonical = new URL(`/products/${encodeURIComponent(product.slug)}`, origin).href;
  const image = socialImage(product.images, origin);
  const meta = (attribute: 'name' | 'property', name: string, value: string) => `<meta ${attribute}="${name}" content="${escapeHtml(value)}" />`;
  const metadata = [
    meta('name', 'description', description),
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    meta('property', 'og:type', 'product'),
    meta('property', 'og:site_name', 'Mamihub'),
    meta('property', 'og:locale', 'vi_VN'),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:url', canonical),
    meta('property', 'og:image', image.url),
    meta('property', 'og:image:secure_url', image.url),
    meta('property', 'og:image:alt', plainText(product.imageAlt || product.name, 160)),
    ...(image.type ? [meta('property', 'og:image:type', image.type)] : []),
    ...(image.width && image.height ? [meta('property', 'og:image:width', String(image.width)), meta('property', 'og:image:height', String(image.height))] : []),
    meta('property', 'product:price:amount', String(product.listingType === 'FREE_EXCHANGE' ? 0 : product.price)),
    meta('property', 'product:price:currency', 'VND'),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', image.url),
    meta('name', 'twitter:image:alt', plainText(product.imageAlt || product.name, 160)),
  ].join('\n  ');
  // Replacement callbacks preserve literal "$&" and "$'" in user-written names.
  const cleanShell = shell.replace(/<meta\b[^>]*>/gi, tag => /\b(?:name|property)\s*=\s*["'](?:description|og:[^"']*|twitter:[^"']*|product:price:[^"']*)["']/i.test(tag) ? '' : tag)
    .replace(/<link\b[^>]*>/gi, tag => /\brel\s*=\s*["']canonical["']/i.test(tag) ? '' : tag);
  return cleanShell.replace(/<title>[^]*?<\/title>/i, () => `<title>${escapeHtml(title)}</title>`)
    .replace(/<\/head>/i, () => `  ${metadata}\n</head>`);
}

export function unavailableHtml(title: string): string {
  return `<!doctype html><html lang="vi"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><meta name="robots" content="noindex, nofollow" /><title>${escapeHtml(title)} | MamiHub</title></head><body><main><h1>${escapeHtml(title)}</h1><a href="/products">Khám phá sản phẩm trên MamiHub</a></main></body></html>`;
}
