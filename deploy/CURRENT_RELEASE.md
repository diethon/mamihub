# MamiHub — current local UI release, 23 October 2026

Update 24 October: marketplace/backend now run `20261024-social-sharing`, with
the existing APK/QR landing preserved. See the
[production deployment and rollback report](reports/2026-10-24-social-sharing.md).
The remainder below records the preceding UI release.

Live release: `20261022-local-ui` (prepared before midnight). Landing is at
https://mamihub.shop; the current marketplace is at https://app.mamihub.shop.
Public build evidence: https://app.mamihub.shop/release-info.json.

Landing uses the `20261023-apk-qr` overlay after `20261023-wow-motion`; the
marketplace/backend remain on `20261022-local-ui`. See
[APK/QR QA and rollback](reports/2026-10-23-apk-qr.md), and the earlier
[motion QA](reports/2026-10-23-wow-motion.md).

The prior release backported branding/feedback onto the server's October 13
marketplace source. That intentionally limited deployment also omitted newer
local UI changes, including hiding free exchange. This release corrects that
selection: frontend and compatible backend come from the current local sources.
Application source hashes are verified, rather than assuming an old server
checkout is current. The previous release remains available for rollback.

## Workflow

1. Read repository rules, compare current API consumers/providers and schemas.
2. Build and test both applications. Include landing `dist` in the payload.
   Archive tracked working-tree files only; exclude secrets and dependencies.
   Record a SHA256 `source-manifest.json` for the payload.
3. Upload/extract safely, then run `prepare-current-release.py` with explicit
   `--project`, `--previous`, `--release` and `--payload` paths. It verifies the
   unchanged Prisma schema, snapshots the effective containers/config privately,
   copies exact local sources, creates public version metadata and rollback.
4. Make and verify a fresh private PostgreSQL backup. Build backend then frontend
   with the same Compose overlays as the previous release, selecting the new
   release's `release.env` and `compose.domains.yml`. No production migrations
   are required for this release.
5. Validate Caddy, source hashes, effective configuration and compiled API/Google
   settings. Use `activate-current-release.py --release <absolute-release>`.
   It checks applied migration names, unchanged schema and effective environment
   before activation. It waits for healthy containers and restores the previous
   release if health checks fail.
6. Verify HTTPS, served asset hashes, responsive UI, Google button, feedback
   privacy and the public version marker. Save screenshots, videos and JSON.

Docker CLI `--env-file` does not parse quotes like Compose. The environment
preflight therefore uses values from the effective running backend in memory;
values are passed by environment-variable names, never printed or placed in
command arguments. Full Compose configuration must likewise remain private.

## Current behavior

- `FREE_EXCHANGE_ENABLED` is false in local source and public version metadata.
  Marketplace navigation, home, listing filters and guides hide free exchange;
  `/giveaway` redirects to `/products`. Existing data/backend support is retained.
- Compatible current backend includes the APIs consumed by the updated UI,
  including admin seller-group cancellation and explicit market refresh.
- Landing headings use staggered, spring-driven Vietnamese word transforms.
  Markup/emphasis/line breaks, colors and dimensions remain unchanged. Words
  remain opaque; reduced motion and pause settle them without movement. The
  navy download surface never animates opacity.
- No additional dependencies, production migration, business flag changes or
  optional Model B activation. Feedback remains ADMIN-only.

## Google OAuth

Fresh browser checks on both 390px and 1440px now receive HTTP 200 from Google's
button iframe, with no origin error. The earlier 403 no longer reproduces.
Actual account sign-in has not been performed. The frontend client ID matches
the backend audience; the OAuth Console was not changed through the VPS.

Google Cloud settings for the existing **Web application** OAuth client:

| Location | Value |
| --- | --- |
| Google Auth Platform → Branding → Authorized domains | `mamihub.shop` |
| Google Auth Platform → Clients → Web client → Authorized JavaScript origins | `https://app.mamihub.shop` |

Authorized domains uses the top private domain. JavaScript origins includes the
scheme and full hostname, without a path or trailing route. The app uses the
Google JavaScript popup/callback flow, so a new redirect endpoint is not needed.
Client ID currently used:
`589931511858-i27gl1al6cgfjgj1lj0tqhqmv15ir4qj.apps.googleusercontent.com`.

References: [Google setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid),
[authorized domain rules](https://developers.google.com/identity/verification/authentication-verification).

## Rollback

```sh
ssh mamihub /home/mamihubadmin/mamihub-backups/20261022-local-ui/rollback.sh
```

This restores the immediately preceding domain release (`20261022-mamihub`),
including its frontend/backend image tags and Caddy configuration. It does not
restore/drop the database. The earlier release's own rollback to the original
server remains separate. Production secrets and private backup files stay on
the server.

See [QA results](reports/2026-10-23-current-ui.md), including limits and the two
timeouts in an unchanged, unregistered Model B test suite. Do not interpret
current MVP validation as authorization or validation to activate Model B.
