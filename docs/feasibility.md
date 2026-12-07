# Native Dependency, Toolchain & Device Feasibility (`SET-01`)

Date: 2026-12-06  
Baseline inspected: `ISDA/package.json`, `ISDA/android/build.gradle`, `ISDA/ios/Podfile`, `ISDA/Gemfile`.

## 1. Pinned Dependency & Toolchain Matrix

| Layer / Package | Pinned Version | Notes / Native Requirements |
| --- | --- | --- |
| Node.js | `>= 22.11.0` | Local verified: `v26.4.0` (`npm 11.17.0`). CI targets Node 22 LTS. |
| React / React Native | `19.3.0` / `0.88.1` | Bare React Native CLI (`@react-native-community/cli 20.2.0`), New Architecture default. |
| TypeScript | `^6.0.3` | Extends `@react-native/typescript-config` (`0.88.1`). |
| Android Gradle config | `minSdk 24`, `compileSdk 37`, `targetSdk 36`, `buildTools 37.0.0`, `NDK 27.1.12297006`, `Kotlin 2.2.0` | Requires JDK 17+ and Android Studio SDK/NDK installed locally. |
| iOS Podfile / Ruby | `min_ios_version_supported`, Ruby `>= 2.6.10`, CocoaPods `>= 1.13` (`!= 1.15.0`, `!= 1.15.1`) | Requires macOS with full Xcode and CocoaPods (`bundle exec pod install`). |
| Navigation | `@react-navigation/native ^7.5.2`, `native-stack ^7.21.1`, `bottom-tabs ^7.22.0`, `react-native-safe-area-context ^5.5.2` | `AuthNavigator.tsx` previously imported `@react-navigation/stack` (not installed) and `MainNavigator.tsx` imported `@expo/vector-icons` (not installed) — tracked in `SET-03`. |
| Database | `@op-engineering/op-sqlite ^19.0.7` | Native C++/JSI SQLite binding; requires native build verification. |
| Camera | `react-native-vision-camera ^5.2.5` | Native camera + frame processor; API compatibility with RN 0.88 tracked in `CAP-01`. |
| Graphics / ROI | `@shopify/react-native-skia ^2.14.0` | Native Skia binary; requires native build verification. |
| Maps | `@maplibre/maplibre-react-native ^11.5.2` | Native MapLibre SDK with OpenFreeMap tiles; provider terms and offline limits in [MAP_PROVIDER.md](MAP_PROVIDER.md). |
| Auth / Storage / Net | `@supabase/supabase-js ^2.120.0`, `react-native-keychain ^11.0.0`, `@react-native-community/netinfo ^12.0.1`, `react-native-url-polyfill ^4.0.0` | Runtime config mechanism tracked in `SET-04`. |
| Location / FS / Share | `@react-native-community/geolocation ^3.4.0`, `react-native-fs ^2.20.0`, `react-native-share ^12.3.1` | Requires Android/iOS runtime permissions and native linking. |

## 2. Local Environment Check (2026-12-06)

- **OS:** macOS (Apple Silicon / local dev machine)
- **Node.js / npm:** `v26.4.0` / `11.17.0` — available.
- **Java / Android SDK:** **Blocker** — No Java Runtime (`java -version` failed) and Android SDK not yet configured on this machine.
- **Xcode / CocoaPods:** **Verified (2026-12-06)** — Xcode `27.2` (`27B52`), Ruby `2.6.10`, CocoaPods `1.15.2`. Added `react-native-nitro-modules@0.37.2`, `react-native-nitro-image@0.15.2`, and `$MLRN.post_install(installer)` in `ISDA/ios/Podfile`; `pod install` (`98` pods) and `npm run ios` (iOS `27.2` Simulator) built and launched cleanly.

## 3. Team Confirmations Pending (D-03, D-09, D-11)

- [ ] **Named Android physical test device(s):** TBD (model + Android OS version).
- [ ] **Named iOS physical test device(s):** TBD (model + iOS version) and Apple Developer signing access.
- [ ] **Budget:** TBD (assumed \$0 / free tiers for Supabase and map tiles unless updated).
- [ ] **Target delivery date:** TBD (confirm academic/project milestone deadline).

## 4. Baseline Verification Diagnostics (`SET-02`, 2026-12-06)

- **`npm ci`:** Passed (`924` packages installed cleanly on Node `v26.4.0` / npm `11.17.0`).
- **`npm test -- --watchAll=false`:** Passed (`4` suites, `15` tests).
- **`npm run typecheck` (`tsc --noEmit`):** 5 remaining pre-existing native API errors routed to focused tasks (0 errors in navigation or runtimeConfig):
  - `ISDA/src/services/AuthService.ts` (lines 91, 120) & `ISDA/src/services/supabase.ts` (lines 32, 43): `react-native-keychain` v11 `GetOptions`/`BaseOptions` no longer accepts `account` -> routed to **AUTH-01** (Issue #87).
  - `ISDA/src/services/database.ts` (line 7): `@op-engineering/op-sqlite` v19 has no exported member `openDatabase` -> routed to **DATA-02** (Issue #88).
- **`npm run lint` (`eslint .`):** 2 pre-existing errors (`AUTH_TOKEN_KEY` unused in `AuthService.ts`, `AppMeta` unused in `database.ts`) + 2 warnings (`radix` in `database.ts`, `tabBarIcon` inline render in `MainNavigator.tsx`).
