# MamiHub directional heading motion

Baseline: `978fc15`. Landing-only change; typography, text, colors, section
geometry, marketplace and APIs remain unchanged.

- Heading lines arrive from alternating left/right directions, with staggered
  Vietnamese words and a small spring rotation. Lateral travel scales with line
  width; the line settles in 650ms without fading or blurring reading content.
- Story paragraphs and benefit rows enter gently from the right. Each transform
  belongs to its own wrapper. Existing motion preferences control all movement.
- Section-edge clipping prevents temporary horizontal overflow without introducing
  another scroll container. No dependency, RAF loop or scroll listener was added.
- Reveal starts 24px before the viewport; it runs once. Navy download surface
  remains static. Reduced motion and pause immediately settle both motion layers.

## Verification

Executed successfully: `npm run build`, `npm run lint`, `npm run test:motion`,
`npm run test:production`, `npm run test:directional-motion`, `npm run qa:motion`,
and `git diff --check`.

Directional QA samples live transforms and overflow at 320/390/768/1440px,
observes both negative and positive translations, checks unchanged heading text
and dimensions against production, and verifies pause/reduced-motion settlement.
Production regression covers 320/375/390/430/768/1024/1440px, native touch,
carousel, menus, FAQ, anchor/history, keyboard, feedback (mock API), and APK UI.

An initial concurrent motion run failed its native Home-key timing check. The
sequential complete rerun passed; no application workaround was introduced.
The older QA assertion that an offscreen heading wrapper has no transform was
updated for deliberate lateral entrances: it now verifies the first line has
settled just before entering the viewport. Readability assertions are retained.

Slow/fast desktop and native-touch emulation recordings report zero faded
content, zero navy failures and zero horizontal overflow. A desktop CDP run
without recording/polling measured median frame interval 20.09ms and p95 28.14ms
in this headless environment. This is diagnostic data, not a 60 FPS claim or a
measurement on a physical phone. Screenshots were visually reviewed at 390px
and 1440px. Raw recordings/traces and JSON live in `.tmp/wow-motion-qa`.

## Landing-only deployment

Release directory: `/home/mamihubadmin/mamihub-releases/20261023-wow-motion`.
Its `compose.landing.yml` is an additional overlay **after** the existing
`20261022-local-ui/compose.domains.yml`; it changes only `/srv-landing`.
Continue using the existing release's environment, image tags and Caddy file.
Previous hashed assets are retained for clients with an earlier page loaded.

The activation helper verifies all 120 payload files, compares effective Compose
configuration privately, preserves frontend image/backend image and backend start
time, waits for health, then compares public HTML and bundle SHA256 values.
Health or served-content verification failure restores the previous landing.
No backend restart, image build, schema operation or migration is required.

Landing rollback:

```sh
ssh mamihub /home/mamihubadmin/mamihub-backups/20261023-wow-motion/rollback.sh
```

This restores the `20261022-local-ui` landing while retaining its marketplace
and backend. The older whole-project rollback in `CURRENT_RELEASE.md` has a
different purpose. Physical mobile/Safari testing remains unverified.
