# Mamihub Backend

NestJS modular monolith, strict TypeScript, Prisma **7.10**, PostgreSQL hosted
on Supabase. `USER` accounts can buy and sell; `ADMIN` moderates listings,
categories, users and reports. SALE checkout and FREE_EXCHANGE requests are
separate flows over the same Listing model.

Chat is now part of the MVP: REST persistence/history and Socket.IO `/chat`
delivery use JWT plus live-session verification and conversation membership.
Saved/default addresses share Province Open API **v2** administrative validation
with listings. Detailed suggestions use free Photon/OpenStreetMap, configurable
with `PHOTON_API_BASE_URL`; no Google Maps key/billing is required. Provider calls
have timeouts/caching and autocomplete failure never disables manual entry.
See [API contract](docs/API.md) for endpoints, events and privacy rules.

## Local setup

Use Node **22.22.3+** (supported Node 24/26 also work). Node 20 cannot run this
Prisma/NestJS toolchain. Install dependencies in both frontend and backend.

```sh
npm ci
# Copy .env.example to .env and fill your own credentials; never commit .env.
npm run prisma:generate
npm run prisma:validate
npm run prisma:migrate
npm run prisma:seed
npm run start:dev
```

Set `NODE_ENV=development` for the seed. Default seed creates categories only
and preserves existing records. Optional `SEED_DEMO_DATA=true` adds curated
sample listings and four verified, usable accounts. Set `SEED_DEMO_PASSWORD`
(12+ characters) in the ignored .env before running it; passwords are never
printed or committed. See [demo data](docs/DEMO.md) for accounts and scenarios.
To create a separate admin, set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` (12+ characters) in the
ignored .env and rerun seed. An existing USER is never silently promoted.
Do not reset a shared database. Use reviewed migrations, never `db push` as the
deployment workflow. Production deployment is outside this task.

`FRONTEND_URL` must match the exact frontend origin (default local example
`http://localhost:5173`). Set frontend `VITE_API_URL` to the backend `/api` URL
and `VITE_GOOGLE_CLIENT_ID` to the same public Google client ID as the backend.
Configure that origin in Google OAuth's authorized JavaScript origins. Google
credentials, JWT/mail secrets and Cloudinary keys never belong in frontend env.

Required backend configuration is validated before startup. Supabase SDK keys
are optional and unused: Prisma uses `DATABASE_URL`. Use Supabase's direct or
session-pooler PostgreSQL connection with a database owner/backend role that
bypasses RLS. Migration 003 enables RLS without browser policies on marketplace
tables; Supabase anon/authenticated Data API clients cannot access them.

## API and behavior

[API contract](docs/API.md) documents every implemented endpoint and request /
response behavior. [Implementation map](docs/IMPLEMENTATION.md) maps React
consumers to NestJS modules and database entities. Runtime Swagger is available
at `/api/docs`, JSON at `/api/docs-json`.

Auth includes Argon2 passwords, access/rotating refresh JWT sessions, Google ID
token verification, emailed verification codes and password reset links.
Sensitive routes are throttled. Cart/order prices, shipping and stock come from
the backend; serializable checkout prevents overselling. Uploads validate image
signature/type/size and use Cloudinary. Images are referenced by owned upload
IDs. Listings remain nonpublic until admin approval.

MVP payments are **COD only**. Shipping is **30,000 VND per seller**. Chat,
reviews, recommendations, courier integration, vouchers, escrow, bank/card
payments and automated refunds are not implemented; real UI does not claim
these are operating services.

## Verification

VPS production deployment: [Compose, HTTPS, migrations and rollback](../deploy/README.md).

```sh
npm run lint
npm test
npm run test:e2e
npm run build
npm run start:prod
```

HTTP tests use the configured PostgreSQL database, create uniquely identified
fixture users/records and clean up only those records. They never truncate/reset
tables. Mail is mocked; no external emails are sent. Use a development database.
From the frontend, `npm run test:e2e` builds both projects and checks live
browser → NestJS → PostgreSQL flows on loopback ports 4173/3100. Its test-only
server mocks email/image providers; it is never imported into the real app.

SMTP `verify()` and Cloudinary `api.ping()` were checked against supplied env.
Live Cloudinary upload, PostgreSQL metadata persistence and resource cleanup
also passed. Mailbox receipt and real Google consent/login need a manual
provider check. npm audit reports upstream Prisma CLI transitive advisories
(deepmerge-ts/mysql2) plus pre-existing deployment tooling dependencies; no
forced downgrade to Prisma 6 or incompatible override was applied.
