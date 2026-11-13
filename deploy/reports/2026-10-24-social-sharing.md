# Social sharing production release — 24 October 2026

Deployed `20261024-social-sharing` to https://app.mamihub.shop. Backend and
frontend are healthy. Verification completed at 00:34 ICT on 24 October 2026
(17:34 UTC on 23 October). [Machine-readable evidence](2026-10-24-social-sharing.json).

## Release contents

- Applied 27 reviewed social-sharing source/configuration files onto the deployed
  `20261022-local-ui` application sources in a new release directory.
- Kept the production dependency manifests/lockfiles, Prisma schema, migrations,
  secrets, Google OAuth audience and business flags unchanged. The only backend
  environment addition is `SOCIAL_PREVIEW_TEMPLATE_URL`.
- Preserved the active `20261023-apk-qr` landing assets byte for byte, including
  the APK, and retained its download routing. The separate SSH preview stack was
  not changed.
- Created and validated a fresh private PostgreSQL backup before activation.
  No production migrations, seeds or application-data edits were performed.

The new pinned image tags are `mamihub-backend:20261024-social-sharing` and
`mamihub-frontend:20261024-social-sharing`. Release files are at
`/home/mamihubadmin/mamihub-releases/20261024-social-sharing`.

## Verification performed

- Docker Compose effective-configuration checks: only the intended backend
  environment key changed; backend/8080 ports remain unpublished.
- Backend and frontend Docker builds succeeded on the VPS.
- Candidate Caddy validation ran in an isolated container; compiled backend
  metadata renderer and built SPA assets/origin/OAuth audience passed preflight.
- Activation checked migration history and unchanged schema; both live
  containers reached healthy status.
- `node deploy/check-social-sharing.mjs https://app.mamihub.shop` passed against
  two real products: the Cloudinary scooter listing and IKEA ANTILOP listing.
  Facebook/Facebot, Zalo and browser requests received independent metadata in
  raw HTML, including name, authoritative price, condition, image and canonical.
  ID/slug routes, trailing slash, HEAD, public image retrieval, missing-product
  404, SPA routes and protected API 401 all passed.
- Read-only database sampling found PENDING and HIDDEN products. Their actual
  public URLs returned HTML 404/noindex without private product metadata.
- Playwright CLI checked the live product/share dialog on desktop and 375px
  mobile. No horizontal overflow or console errors were observed. The Facebook
  share URL points to the public product; no Facebook post was created.
- The landing HTML retained SHA256
  `a59b038df608cf800bc5aa2d8d348540c71aced7001e167f09cc3c0378207498`.
  APK HEAD returned 200, attachment content disposition and the correct Android
  package content type (18,891,737 bytes).

Browser artifacts: [desktop](../../output/playwright/social-production-desktop.png),
[mobile](../../output/playwright/social-production-mobile.png).

## Rollback

```sh
ssh mamihub /home/mamihubadmin/mamihub-backups/20261024-social-sharing/rollback.sh
```

The script restores the exact preceding application image tags and complete
active Compose overlay chain, including both landing overlays. It does not
restore/drop the database. The rollback command was prepared, not executed.
Private backups and logs remain on the VPS.

## Facebook cache

Open [Sharing Debugger](https://developers.facebook.com/tools/debug/), enter a
public product URL and choose **Debug → Scrape Again**. Compare two products,
then check Messenger/Zalo cards. Production HTML and image responses have been
verified during deployment.

Subsequent live investigation verified the same scooter URL in the authenticated
Facebook web share composer: its product image, title and price displayed.
Sharing Debugger was also opened and **Scrape Again** executed successfully:
HTTP 200, correct canonical, product title, description and Cloudinary image.

An explicitly authorized single Messenger web message reproduced the reported
issue in an encrypted chat: the sent attachment contained the domain without
the product image/title. Rescraping and reloading Messenger did not restore the
rich preview. A comparison using `https://ogp.me/` in an unsent draft also showed
only the domain/URL. Drafts were cleared; no comparison message was sent.
These observations point to the tested Messenger web preview flow, but do not
establish its underlying cause. No additional application code or production
configuration was changed during this investigation. Private chat contents,
recipient identifiers and screenshots are intentionally excluded from this report.
