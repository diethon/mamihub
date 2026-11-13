# Facebook sharing previews

Production update, 24 October 2026: `20261024-social-sharing` is deployed and
healthy. Raw metadata, two public products, PENDING/HIDDEN privacy, browser UI
and preserved landing/APK passed live checks. See the
[deployment report](reports/2026-10-24-social-sharing.md).

The landing page and marketplace home include default Open Graph and Twitter
metadata directly in the built HTML. Both use the existing 2000×2000 PNG mascot
(copied unchanged into the landing public assets). The landing origin uses
`VITE_SITE_URL` with its existing default `https://mamihub.shop`. The marketplace
uses `VITE_SITE_URL`, defaulting to `https://app.mamihub.shop` for builds. Set it
to the marketplace origin when self-hosting; Compose passes the app domain as
a build argument. It must be an HTTPS origin without credentials, path, query
or fragment.

The product share dialog offers **Chia sẻ Facebook** and copy-link actions.
Product links use the public marketplace origin and stored slug, excluding
tracking parameters and fragments. Native builds also share the public HTTPS
page. Opening Facebook does not post automatically and does not require a
Facebook SDK, app secret or access token.

## Product previews

Sharing `https://app.mamihub.shop/products/:id` returns a complete HTML document
with product metadata before JavaScript runs. IDs and slugs use the same public
lookup as `GET /api/products/:id`; pending, rejected, hidden, deleted, suspended
seller and hidden category listings stay private. Existing public sold/reserved
detail pages remain shareable.

## Request flow

1. Caddy proxies `/products/:id` to NestJS `/api/social/products/:id` internally.
2. NestJS loads the public listing and the currently deployed Vite `index.html`.
3. It replaces title/default social tags with escaped product metadata, then
   returns the SPA shell with its original scripts, styles and React root.

The response is the same for browsers, Facebook/Messenger and Zalo. No user-agent
matching or JavaScript redirect is needed. The JSON product API is unchanged.
Successful HTML responses use the existing static SPA policy for CSP, referrers
and popup isolation, so entering the app through a product URL does not inherit
the stricter JSON API policy and interfere with assets or popup sign-in.

The preview title includes the name and VND price; description includes the
price, product condition and a short plain-text product description. Free exchange is labelled 0đ.
The first valid image in the existing gallery order is used. Ordinary versioned
Cloudinary upload URLs get a padded 1200×630 JPEG transformation, preserving the
whole product photo. Signed/already transformed URLs are preserved. Invalid or
missing images use the existing public MamiHub PNG mascot. Dimensions are only
declared for images with known dimensions, including the Cloudinary transformation.
Legacy Cloudinary HTTP uploads are upgraded to HTTPS; authenticated/private
delivery URLs and expiring Cloudinary access tokens are excluded from cards.

`og:*`, `product:price:*`, canonical and Twitter Card metadata are emitted in the
raw HTML head. Canonical URLs use `FRONTEND_URL` and the stored slug; request
hosts, query strings, tokens and frontend-supplied prices are never used.

## Configuration and rollout

Production Compose sets:

```env
SOCIAL_PREVIEW_TEMPLATE_URL=http://frontend:8080/index.html
```

The internal Caddy listener serves only the built shell on port 8080. Keep that
port unpublished. Do not configure this URL to the public product route, which
would recurse. Local backend development reads
`../mamihub_front-end/dist/index.html` if the URL is unset; build the frontend
first. The loader rereads the shell on every request so release asset hashes
cannot remain stale in a backend cache.

Both backend and Caddy changes must be released together. Standard installations
use `mamihub_front-end/Caddyfile`; the current domain release uses
`deploy/Caddyfile.domains`. The IP/SSH preview configurations are also updated.
Follow [the current release workflow](CURRENT_RELEASE.md) for the pinned domain
deployment and its rollback. There is no Prisma schema change or migration.

The pinned release overlay `deploy/compose.domains.yml` explicitly sets the
internal shell URL too: the existing base Compose file on the VPS predates this
feature. Include **all new files** in `src/modules/social` in the release payload;
an archive of tracked files alone omits these until they are added to Git.

For the existing multi-domain VPS, prepare a new pinned release first, preserving
the currently mounted landing assets and APK/QR overlay. Do not replace that
stack with the single-file Compose commands below. From the existing project
directory, use the same overlays for validation, build and activation:

```sh
RELEASE=/home/mamihubadmin/mamihub-releases/NEW_RELEASE
docker compose --env-file .env.production --env-file "$RELEASE/release.env" \
  -f compose.production.yml -f compose.ip-preview.yml -f "$RELEASE/compose.domains.yml" config --quiet
docker compose --env-file .env.production --env-file "$RELEASE/release.env" \
  -f compose.production.yml -f compose.ip-preview.yml -f "$RELEASE/compose.domains.yml" build backend frontend
# After the release workflow's source/configuration and backup checks:
python3 /path/to/payload/deploy/activate-current-release.py --release "$RELEASE"
```

Rebuild and activate backend/frontend together. Keep port 8080 internal; do not
run database migrations for this change. Preserve a rollback to the effective
running Compose overlays, including the current landing mount.

For a standard Compose installation, after reviewing its environment:

```sh
docker compose --env-file .env.production -f compose.production.yml config --quiet
docker compose --env-file .env.production -f compose.production.yml build backend frontend
docker compose --env-file .env.production -f compose.production.yml up -d --wait backend frontend
```

Responses use `Cache-Control: no-store`. Missing/non-public products return a
generic HTML 404 with `noindex`; shell/database failures return generic HTML 503
with `Retry-After`. No listing details appear in these error pages.

## Verification after rollout

Local verification:

```sh
cd mamihub_back-end
npm test -- src/modules/social src/config/env.validation.spec.ts
npm run build
cd ../mamihub_front-end
npm run test:social
cd ../mamihub-landing-page
npm run build
npm run test:config
```

The social check verifies built HTML and PNG dimensions, public origin settings,
share URL encoding, clipboard success, dialog keyboard/focus behavior,
mobile/desktop overflow and browser errors. UI tests mock API responses and
do not create a Facebook post.

Use a real public product ID or slug:

```sh
curl -i -A 'facebookexternalhit/1.1' https://app.mamihub.shop/products/PRODUCT_ID
curl -i -A 'Zalo' https://app.mamihub.shop/products/PRODUCT_ID
curl -I https://app.mamihub.shop/products/PRODUCT_ID
node deploy/check-social-sharing.mjs https://app.mamihub.shop PRODUCT_ID_1 PRODUCT_ID_2
```

Omit the IDs to check the first two public products automatically. This read-only
smoke check compares raw HTML for Facebook, Zalo and browser user agents, checks
authoritative names/prices/conditions, canonical ID/slug routes, HEAD, public
image downloads, missing-product 404s, SPA routes and a protected API's 401.

The pre-deployment inspection on 24 October 2026 found the running backend and
marketplace images still pinned to `20261022-local-ui`, with Caddy mounted from
the `20261023-apk-qr` release. Product URLs returned generic Vite HTML without
Open Graph tags; the smoke check correctly fails against that undeployed version.
The existing Cloudinary product image was fetched anonymously through the new
transformation and verified as HTTP 200, JPEG, **1200×630**, 95,377 bytes. The
fallback PNG was HTTP 200, **2000×2000**. The subsequent rollout passed the smoke
command against the live release; see the deployment report linked above.

The local ingress regression check runs real Caddy with loopback test servers:

```sh
node deploy/verify-social-routing.mjs /path/to/caddy
```

It checks all four Caddy configurations; the IP fixture excludes its optional
server-owned domain import, whose domain configuration is checked separately.

Check HTTP 200, `text/html`, unique `og:title`, `og:description`, `og:image`,
canonical URL and the original `/assets/` script. Open the image URL without a
session and verify it returns an image. Check a second product has different
metadata, a private/missing product returns 404, and a normal browser still
opens the interactive product page. If a CDN sits in front, purge existing
product HTML and exclude these responses from forced HTML caching.

Use [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/)
with the full public product URL, choose **Debug**, then **Scrape Again** for URLs
previously cached by Facebook. Confirm the fetched response is 200 and the
displayed title, description, canonical URL and image belong to that product;
repeat with a second product. Finally send the
URL in Messenger and Zalo. Metadata supplies the preview fields; each platform
controls card layout and its own cache, so local tests do not establish the
final live card presentation.

References: [Open Graph protocol](https://ogp.me/),
[Caddy request matchers](https://caddyserver.com/docs/caddyfile/matchers),
[Cloudinary image transformations](https://cloudinary.com/documentation/image_transformations),
[Google popup/referrer requirements](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).
