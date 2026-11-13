/** Share a public page, without tracking parameters or client-side fragments. */
export function canonicalShareUrl(value: string, currentOrigin: string, publicOrigin: string): string {
  const url = new URL(value, currentOrigin);
  if (url.origin !== currentOrigin || url.username || url.password) return new URL('/', publicOrigin).href;
  const shared = new URL(`${url.pathname}${url.search}`, publicOrigin);
  if (/^\/products\/[^/]+\/?$/.test(shared.pathname)) {
    shared.search = '';
    shared.pathname = shared.pathname.replace(/\/$/, '');
  } else {
    for (const key of [...shared.searchParams.keys()]) {
      if (key === 'fbclid' || key.startsWith('utm_')) shared.searchParams.delete(key);
    }
  }
  return shared.href;
}

export function facebookShareUrl(url: string): string {
  const share = new URL('https://www.facebook.com/sharer/sharer.php');
  share.searchParams.set('u', url);
  return share.href;
}
