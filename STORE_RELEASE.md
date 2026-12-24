# TipWiz — Android & iOS App Store Release Guide

TipWiz is configured as an **offline-first PWA** and a **Capacitor** hybrid app so one React codebase ships to **Google Play** and the **Apple App Store**.

## Ready in this repository
- `capacitor.config.ts` (`appId: com.tipwiz.app`, `appName: TipWiz`, `webDir: dist`)
- `public/app-store-icon-1024.png` (1024×1024, RGB, no alpha — ready for App Store Connect & Play Console)
- `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/pwa-maskable-512x512.png`, `public/apple-touch-icon.png`
- `vite-plugin-pwa` service worker for full offline execution
- `src/lib/adGate.ts` once-a-day date gate adapter ready for AdMob
- `PRIVACY.md` template for your hosted privacy policy URL
- `package-lock.json` locked and verified at **0 npm audit vulnerabilities** (`esbuild` aligned for Vite 8, `glob` and `minimatch` overridden to patched versions, build tools moved to `devDependencies`)
- Safe-area insets (`viewport-fit=cover`, `env(safe-area-inset-*)`) and React `ErrorBoundary`

## Prerequisites
- **Node.js `>= 24.0.0`** (required by `@capacitor/cli` v9; running Node 22 will show an `EBADENGINE` warning — upgrade Node or pin `@capacitor/cli` and `@capacitor/core` to v8 if you must stay on Node 22)
- **Android**: [Android Studio](https://developer.android.com/studio)
- **iOS**: a Mac with [Xcode](https://developer.apple.com/xcode/)

## 1. Install, audit & build the production web bundle
```bash
npm ci
npm audit
npm run lint
npm run build
```
> Keep `overrides` for `glob` and `minimatch` in `package.json` until `workbox-build` updates them upstream. Unused template packages (`@google/genai`, `express`, `dotenv`) are not imported by TipWiz and are excluded from the compiled `dist/` bundle shipped to Android and iOS.

## 2. Add native iOS and Android projects (on your computer)

```bash
npm install @capacitor/android @capacitor/ios
npx cap add android
npx cap add ios
npx cap sync
```

Whenever you update the web app:
```bash
npm run build && npx cap sync
```

## 3. Generate native icons & splash screens
```bash
npm install -D @capacitor/assets
# Put public/app-store-icon-1024.png in assets/icon-only.png (or assets/icon.png)
npx capacitor-assets generate
```

## 4. Open & ship to each store

### Google Play (Android)
```bash
npx cap open android
```
1. Confirm `applicationId` matches `com.tipwiz.app` (or your own reverse-domain ID in `capacitor.config.ts` and `android/app/build.gradle`).
2. Create an upload keystore in Android Studio (**Build → Generate Signed Bundle / APK → Android App Bundle (.aab)**).
3. Upload the `.aab` to [Google Play Console](https://play.google.com/console), complete the **Data Safety** form (no user data collected unless AdMob is enabled), add screenshots, and link your hosted `PRIVACY.md`.

### Apple App Store (iOS)
```bash
npx cap open ios
```
1. Select your Apple Developer Team under **Signing & Capabilities** in Xcode.
2. Confirm **Bundle Identifier** (`com.tipwiz.app` or your own ID), **Version** (`1.0.0`), and **Build** (`1`).
3. Choose **Product → Archive → Distribute App → App Store Connect**.
4. In [App Store Connect](https://appstoreconnect.apple.com), fill out App Privacy (matching whether AdMob is enabled), upload iPhone screenshots, attach your privacy policy URL, and submit for review.

## 5. Enabling the once-a-day Google AdMob ad (optional)
1. Create an **App Open** ad unit for Android and another for iOS in [Google AdMob](https://admob.google.com).
2. Install the Capacitor plugin:
   ```bash
   npm install @capacitor-community/admob
   npx cap sync
   ```
3. Add your AdMob App IDs to `AndroidManifest.xml` (Android) and `Info.plist` (iOS, plus `NSUserTrackingUsageDescription` for Apple's ATT prompt).
4. In `src/lib/adGate.ts`, call `AdMob.initialize(...)` and trigger the App Open ad only when `isDailyAdEligible()` returns `true`, then call `markDailyAdShown()`.
5. Always use Google's official **test ad unit IDs** during development so your account stays in good standing.
