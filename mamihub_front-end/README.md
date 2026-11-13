# Mamihub frontend

VPS deployment: [Docker Compose, HTTPS and production configuration](../deploy/README.md).
Facebook preview: [configuration, routing and verification](../deploy/SOCIAL_SHARING.md).

React 19, TypeScript, Vite, Tailwind CSS 4, shadcn/ui, Lucide, Sonner, TanStack
Query, React Hook Form and Zod. Existing Stitch typography, palette and page
components are retained. The default application reads server state from the
NestJS API; it has no automatic mock fallback when a request fails.

```sh
# Node 22.22.3+; install the backend as well.
npm ci
# Copy .env.example to .env and configure the public API URL / Google client ID.
npm run dev
```

Start the backend with the exact frontend origin in `FRONTEND_URL`. Frontend env
contains public settings such as `VITE_API_URL` (ending `/api`),
`VITE_GOOGLE_CLIENT_ID` and `VITE_SITE_URL` (marketplace origin for share links); no
database/JWT/SMTP/Cloudinary/Supabase service credentials. Auth stores JWTs in
sessionStorage and clears cached private data on logout. `api/client.ts`
centralizes HTTP errors and refresh rotation; TanStack Query owns server state.

Integrated features: authentication and email verification/reset, catalog and
search/filter/detail, categories, seller/user profiles and addresses, owned
listing uploads/submission/edit/delete, favorites, cart/quote/COD checkout,
buyer/seller orders, receipt confirmation, free exchange requests, reports and
admin moderation/users/categories/basic statistics and name/email user search.
Chat at `/messages` uses persisted REST histories plus authenticated Socket.IO
delivery, text/images, product context and unread/read state. Profile supports
owned avatar uploads, change password and saved/default addresses. Checkout and
listing forms share current Province Open API v2 province/ward selectors through
the backend. Free Photon/OpenStreetMap supplies detailed address suggestions;
manual entry works when suggestions are unavailable. No Maps API key is needed.
Optional reviews/recommendations, barter, escrow/card/QR/vouchers/courier services
are unavailable. See [extended API contract](../mamihub_back-end/docs/API.md).

The existing `DemoContext` interface is a compatibility adapter for presentation
components. `MarketplaceProvider` projects API responses into that interface;
it does not seed mock users, orders, products, carts or authenticated state.
Old demo fixtures/view templates remain as presentation references and opt-in
development seed input, not as the running application's server state.

```sh
npm run typecheck
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

`test:e2e` builds backend/frontend and tests browser → NestJS → PostgreSQL on
ports 4173 and 3100, then restores the normal frontend bundle. It requires the
backend .env and a development database. Test fixtures are uniquely identified
and removed, with no table reset. SMTP/Cloudinary are mocked in this isolated
test harness. Reports/traces are ignored in Git. Historical demo/Stitch tests
are retained as reference; the real integration suite uses
`playwright.api.config.ts` and `tests/api-integration.spec.ts`.

See [API contract](../mamihub_back-end/docs/API.md),
[implementation map](../mamihub_back-end/docs/IMPLEMENTATION.md),
[UI stack](docs/UI_STACK.md) and [Stitch conversion](docs/STITCH_CONVERSION.md).
