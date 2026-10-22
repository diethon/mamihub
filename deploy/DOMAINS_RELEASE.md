# MamiHub domain release — 22 October 2026

Update 23 October: the active marketplace now uses the full current local source.
Google's origin 403 no longer reproduces in fresh browser checks. See
[CURRENT_RELEASE.md](CURRENT_RELEASE.md) for the active release and its rollback.
The remainder of this file records the original domain release.

Landing: https://mamihub.shop. Marketplace: https://app.mamihub.shop.
Admin feedback: https://app.mamihub.shop/admin/feedback.

This release uses the original running marketplace/backend source, with reviewed
branding and feedback changes backported onto it. It does not deploy unrelated
local marketplace lifecycle changes or activate additional business flags.
The landing build follows `f61631a`; performance baseline `25345e2` stays intact.

## Server layout

- SSH alias: `mamihub`.
- Original project: `/home/mamihubadmin/mamihub-staging-20261013`.
- Release: `/home/mamihubadmin/mamihub-releases/20261022-mamihub`.
- Private backups: `/home/mamihubadmin/mamihub-backups/20261022-mamihub`.
- Docker project remains `mamihub`; the separate SSH preview stack is untouched.

Production secrets remain in the original `.env.production`. Never print full
Compose configuration or commit/download private container snapshots or DB dumps.
The release's `release.env` contains public paths and image tags only.

## Preparation and activation

`prepare-domains.py` prepares isolated sources, snapshots the live configuration
and image IDs, creates a rollback script, applies the reviewed source patch and
copies the built landing. It refuses to overwrite an existing release.

Build landing locally first. Upload its `dist`, the deployment helpers, feedback
module/schema/migration and `AdminFeedback.tsx` in the same payload layout as the
repository. Run preparation on the server, using explicit project/release paths.
The script's directory must be `<payload>/deploy`.

Before activation: create a private PostgreSQL custom-format backup, verify its
archive listing, rehearse the feedback migration on an isolated PostgreSQL 17
copy, build the three images sequentially, and validate Caddy configuration.
Do not reset, seed or push the production database schema.

The common Compose arguments, run from the original project directory, are:

```sh
docker compose --env-file .env.production \
  --env-file /home/mamihubadmin/mamihub-releases/20261022-mamihub/release.env \
  -f compose.production.yml -f compose.ip-preview.yml \
  -f /home/mamihubadmin/mamihub-releases/20261022-mamihub/compose.domains.yml \
  config --quiet
```

Replace `config --quiet` with `build backend`, `build frontend`, then `build migrate`.
Run `activate-domains.py --project <original-project> --release <release>` once
after these checks. Activation verifies migration history, permits only the new
feedback migration, checks that existing submissions are unchanged, then waits
for healthy containers. It deliberately refuses to reapply an activated release.
For later restarts use the same Compose arguments with
`up -d --no-build --wait --wait-timeout 120 backend frontend`.

## Feedback and database safety

- Public submission: `POST /api/feedback`, validation and five requests/minute.
- Admin listing: `GET /api/admin/feedback?page=1&limit=20`, authenticated ADMIN
  only, paginated, newest first and `Cache-Control: no-store`.
- The public `/api/feedback/latest` endpoint is absent and blocked at the proxy.
- The migration adopts an existing compatible Feedback table, preserves its
  submissions, checks schema compatibility, adds a rating constraint and enables
  RLS without browser policies. A visitor's optional `role` label grants no access.
- Never use `migrate resolve` to bypass an unexplained migration failure.

An existing `202610080002_admin_completion` checksum mismatch predates this
release. It exists in the original source, original migration image and archived
upload; it was also recorded in the prior local baseline inventory. The applied
DB checksum is `35e20deb89257b89101a2a7b444ab8c7c75f188ae196a9ff11fe2b764276a1ec`;
the LF source checksum is
`28ad6a42f8c630e486c31b273be0b70ac8f3a94e100776ae48077e93d85c15c1`.
Existing coupon/audit RLS was verified. This release records that exact mismatch
and leaves the migration file/history/schema unchanged. Other differences must
stop activation. Reconciliation of that historical drift is separate follow-up.

## Rollback

```sh
ssh mamihub /home/mamihubadmin/mamihub-backups/20261022-mamihub/rollback.sh
```

This returns the original containers, images, domains and configuration. Old
`latest` image tags were preserved. The additive feedback table/migration and
submissions remain; rollback does not drop data. Do not restore an entire DB just
to roll back frontend routing. Full DB recovery needs the private dump and a
compatible Supabase environment; only its affected feedback table was restored
in the standard PostgreSQL rehearsal, because Supabase Vault is not installed
there.

## Known external configuration

Google Sign-In on the new app domain returns HTTP 403 and explicitly logs:
`The given origin is not allowed for the given client ID.`
The Google OAuth client owner must add `https://app.mamihub.shop` under
**Authorized JavaScript origins**. This cannot be changed through the VPS or a
frontend build. End-to-end Google sign-in remains unverified until then.

No published APK URL was provided; the landing honestly shows the unpublished
state. Set `VITE_APP_DOWNLOAD_URL` to a verified HTTPS release URL and rebuild
when an APK is available. Real-device touch/Safari and real-account admin/email
login remain outside the automated checks. See the release QA report for details.
