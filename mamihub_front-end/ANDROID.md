# MamiHub Android

Capacitor 8 packages the current marketplace UI into an installable Android app.
App name: **MamiHub**. Application ID: **`shop.mamihub.app`**.
Minimum Android: 7.0 / API 24. Target SDK: 36. Version: 1.0.0 (1).

The UI is bundled in the APK (`dist-android`), with no remote `server.url`.
Its local HTTPS origin is `https://app.mamihub.shop`, matching the backend's
existing CORS policy. Requests go to `https://api.mamihub.shop/api`; this is a
different host so Capacitor does not intercept API requests as bundled files.
No backend/CORS changes or production web deployment are required.

## Build

Prerequisites: Node 22+, Java 21, Android SDK platform/build tools 36, and accepted
Android SDK licenses. Android Studio can install them. Set `ANDROID_HOME` or
`ANDROID_SDK_ROOT` on Linux/macOS. Windows also discovers `%LOCALAPPDATA%/Android/Sdk`.

From `mamihub_front-end`:

```sh
npm ci
npm run android:apk
```

Output: `artifacts/MamiHub-1.0.0-debug.apk` and its `.sha256` checksum. This is a
debug-signed test APK that can be installed directly. It is not a signed Play
Store release. The debug keystore stays in the developer's Android user profile;
never commit it. Rebuilding on a different machine may use a different debug key.

The script builds TypeScript/Vite, syncs plugins/assets, invokes the checked-in
Gradle wrapper and copies the APK. It generates a local, ignored SDK path if
necessary. Normal `npm run build` still writes the separate website `dist`.

Public build overrides are `MAMIHUB_ANDROID_API_URL` (HTTPS URL ending in `/api`,
host different from `app.mamihub.shop`) and `MAMIHUB_ANDROID_GOOGLE_CLIENT_ID`
(Web OAuth client ID). Their defaults match the existing production services.
Never provide a client secret or service-account key to a frontend build.

Other commands:

```sh
npm run android:sync
npm run android:open
cd android
./gradlew :app:lintDebug
./gradlew signingReport
```

Use `gradlew.bat` on Windows. To install, run
`adb install -r artifacts/MamiHub-1.0.0-debug.apk`. To automate the installed app
on a running emulator, run `npm run qa:android`. Selecting real hardware requires
an explicit `ANDROID_SERIAL`. Screenshots and JSON are saved to `.tmp/android-qa`.

## Google login

Android uses native Google Credential Manager through the SocialLogin plugin,
then passes its ID token to the **existing** `/auth/google` API for verification.
The browser retains its original Google Identity Services button. Google/Back
listeners and pending UI are isolated from ordinary web operation. No additional
social providers are enabled. No Google token is logged by application code.

One external configuration step is required in the **same Google Cloud project**
as the existing Web OAuth client:

1. Google Auth Platform → Clients → Create client → **Android**.
2. Package name: `shop.mamihub.app`.
3. SHA-1 for the debug APK built in this workspace:
   `76:84:9C:58:6C:B3:82:71:85:E4:F2:42:CC:72:CA:0C:7D:89:8B:8D`.
4. Keep the existing Web client and its `https://app.mamihub.shop` origin.
   The Android client ID is registered in the console, not passed as `webClientId`.

See [native Google configuration](https://capgo.app/docs/plugins/social-login/google/android/).
Actual Google account sign-in requires that console configuration and a test
account on a device with Google Play Services; a visible native button alone
does not establish that sign-in succeeds.

## Release signing and limits

For a production APK/AAB, configure a separately backed-up release keystore in
Android Studio's Generate Signed Bundle/APK workflow. Supply passwords locally;
keystores, signing properties and APK/AAB outputs must stay out of Git. Register
the release certificate SHA-1 in another Android OAuth client; Play distribution
also needs the Play App Signing certificate. Increase `versionCode` for updates.
Do not replace the website download CTA with a debug build presented as a final
release.

The app keeps existing API permissions, session behavior and business rules.
Native system-bar insets protect fixed UI, Android Back follows navigation and
closes dialogs first. Existing sessionStorage means closing the app may require
signing in again; this change does not introduce a new token storage mechanism.

## Build verification (23 October 2026)

- Executed `npm run lint`, `npm run typecheck`, `npm run build`,
  `npm run android:apk`, and `npx playwright test --config playwright.current.config.ts`
  (6 tests passed).
- Android `:app:lintDebug` passed with 0 errors and 31 warnings, mostly SDK/template
  resource and dependency notices. The initial Windows SDK property escaping
  error was fixed in both the local file and the reproducible packaging script.
  The generated example tests (including an incorrect template package assertion)
  were omitted; actual WebView/ADB regression is in `qa:android`.
- APK: 18,891,737 bytes; SHA256
  `134206327d281fd8168d488a990802564aa7f56170443e006b5a169ce483a63c`.
  `apksigner verify --verbose --print-certs` verified APK Signature Scheme v2 and
  the SHA-1 above. `aapt dump badging` verified package/name/version/SDK values.
- Checked packaged configuration/assets: local bundled UI, HTTPS API, no development
  API URL, bridge logging disabled, and Facebook SDK absent from DEX files.
- An Android 17 WebView installed/launched the APK, reported native Android,
  secure context, correct origin, zero overflow and a live categories API 200.
  Android 17 emulator runs at both 1 GB and 2 GB encountered a **System UI** ANR
  and timed out on the hardware Back assertion. Keyboard/Back behavior remains
  unverified; the failures and screenshots are retained under `.tmp/android-qa`.
  `qa:android` is not recorded as passing in this environment. The Google native
  button was enabled and no browser Google iframe was mounted before that failure.
- The user reports registering the Android OAuth client. Actual Google account
  sign-in and physical-device compatibility remain unverified.
- `npm audit` currently reports 11 advisories (6 high / 5 moderate), including
  existing frontend/tooling dependencies and CLI transitive dependencies. No
  unrelated dependency upgrade or `audit fix --force` was applied in this change.

See `.tmp/android-qa/apk-metadata.json` and `.tmp/android-qa/report.json` for the
exact APK and native QA evidence. The APK is intentionally outside Git.
