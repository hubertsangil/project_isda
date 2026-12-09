# Project ISDA (Linaw) — iOS & Automated QA Verification Report (`#99`)

- **Baseline commit:** `4d3ea2e` (`main`, 2026-12-08)
- **Host environment:** macOS (Apple Silicon), Node `v26.4.0`, npm `11.17.0`, Xcode `27.2` (`27B52`), CocoaPods `1.15.2`
- **Target iOS device:** iPhone 11 (`com.jimcsy.isda.dev` local dev signing) & iOS 27.2 Simulator (`iPhone 18 Pro`)

---

## Bucket 1 — Automated Verification (Completed)

### 1.1 Baseline Static, Design & Unit Test Gates
| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | **PASS** — 0 errors |
| ESLint | `npm run lint` | **PASS** — 0 errors (13 warnings) |
| Design system | `node .claude/skills/linaw-design-system/scripts/check-design.js ISDA/src` | **PASS** — 101 file(s), 0 findings |
| Full Jest suite | `npm test -- --watchAll=false` | **PASS** — 34/34 suites, 363/363 tests (including new `qaVolumeBenchmark.test.ts`) |

### 1.2 `QA-02` — Optical Reference Baseline (Automated)
- `ISDA/src/services/opticalAnalysis.test.ts` and `ISDA/src/services/reticleRegion.test.ts` pass against the predeclared WACODI reference fixtures (sunny & overcast illumination, FU class boundaries 1–21, glare > 40%, dark > 40%, uniform/heterogeneous tile rejection, and cover-mode letterboxing).
- **Important distinction:** FU color agreement validates relative optical color classification only; it does **not** measure turbidity (JTU/NTU) or biological/chemical water parameters (dissolved oxygen, ammonia, pH, disease).
- *Physical iPhone 11 field/target captures:* Pending in Bucket 3 below.

### 1.3 `QA-03` — Record Volume (200 Surveys) & Low-Storage Behavior (Automated)
Executed via `ISDA/src/services/__tests__/qaVolumeBenchmark.test.ts` on a real SQLite engine (`node:sqlite` via `jest/sqliteStub`) with **200 surveys** for Owner A and **20 foreign surveys** for Owner B.

> **Scope of these timings:** they come from Jest on the Mac host (Node's SQLite, in-memory file system), not from the phone. They show the queries stay flat at 200 records and guard against regressions; they are **not** device evidence for the `QA-03` p95 ≤ 3 s target, which stays pending in Bucket 3.

| Metric | Measured Result | Acceptance Check |
| --- | --- | --- |
| Single-survey `scoreAndSaveAssessmentV2` (200 runs) | **p50 < 1 ms, p95 = 1 ms** | Host timing only (see note above) |
| Paginated History list (200 owned surveys) | **2 ms** | 200/200 returned; 0 foreign records leaked |
| Map marker projection (`listSurveyMapPoints`, 200 surveys) | **2 ms** | 200/200 valid coordinates |
| RFC 7946 GeoJSON export (`writeSurveyExport`, 200 surveys) | **19 ms** | Valid `FeatureCollection`, 200 Point features, no photo paths or account IDs; Owner B's IDs are refused (`unavailable`) |
| Low-storage failure (`ENOSPC` on export write) | **`ExportError` (`diskFull`)** | All 200 SQLite surveys preserved; no partial export file left; the earlier export untouched |
| Low-storage failure (SQLite "disk is full" mid-save) | **Save rejected** | Transaction rolled back whole: no half-saved survey or orphan recommendations; all 200 surveys preserved |

*Physical iPhone 11 Release-build 20-capture optical + end-to-end p95 timing:* Pending in Bucket 3 below.

### 1.4 `QA-04` — Cross-Account, Live Supabase RLS & Log-Redaction Audit
1. **Live Supabase unauthenticated (`anon`) negative tests** against `https://zgoalagtdumqcpqzgdjr.supabase.co`:
   - `ANON SELECT species_profiles` → **HTTP 401 (`42501` permission denied)**
   - `ANON SELECT survey_backups` → **HTTP 401 (`42501` permission denied)**
   - `ANON SELECT backup_accounts` → **HTTP 401 (`42501` permission denied)**
   - `ANON SELECT account_deletion_requests` → **HTTP 401 (`42501` permission denied)**
   - `ANON RPC backup_account` → **HTTP 401 (`42501` permission denied)**
   - `ANON RPC backup_clear` → **HTTP 401 (`42501` permission denied)**
   - `ANON INSERT species_profiles` → **HTTP 401 (`42501` permission denied)**
2. **Local SQLite & service cross-account isolation (automated Jest suites):**
   - `localData.test.ts`, `surveyHistoryV2.test.ts`, `mapAndExport.test.ts`, `qaVolumeBenchmark.test.ts`, `BackupService.test.ts`, `AccountDeletionService.test.ts`, `AuthService.test.ts`: **ALL PASS** (strict `WHERE owner_uid = ?`, logout locks access immediately, orphan photo sweep preserves other accounts' photos).
3. **Log-redaction audit:** `grep` across `ISDA/src/` found **0** `console.*` calls logging anon keys, access/refresh tokens, passwords, or secrets.
4. **Two-account authenticated live-Supabase negative test + admin positive control:**
   - Local Docker was unavailable on this Mac (`supabase/tests/run-db-tests.sh` previously passed 93 Postgres 17 checks in PR #110).
   - *Live two-account + admin token check on production project:* Pending second test account credentials.

---

## Bucket 2 & 3 — Physical iPhone 11 Checks (Completed 2026-12-08)

Executed on a physical **iPhone 11** (`Release` build from `main` @ `4d3ea2e`, unplugged, including Airplane Mode).

| Case | Area | Expected | Actual (iPhone 11, Release build) | Status |
| --- | --- | --- | --- | --- |
| `QA-01-NORM` | Airplane-mode capture → optical → conditions → save → restart → History/Map | 5 ranked species saved atomically; photo & survey persist offline after force-close | Passed: saved survey offline in Airplane Mode, showed 5 ranked species, and persisted in History & Map after app restart | **PASS** |
| `QA-01-REJ` | Rejected photo (glare/dark/non-water), notes edit & delete | Clear rejection message; pending photo deleted; cannot save incomplete record | Partially passed: blocked progression & did not save incomplete survey, and notes edit/delete worked; however, rejection did not clearly state "too dark" or "blurred" to the user (note: `optics-wacodi-1` does not check blur, only glare/dark/water-colour) | **PARTIAL** (expected clear message not met; finding 2) |
| `QA-01-ISO` | Two-account isolation & offline logout | Sign-out locks access; Account B cannot see Account A's surveys in History or Map | Passed: Account A's surveys were not visible under Account B | **PASS** |
| `QA-05-MAP` | Offline Map download, Airplane Mode render, cache delete & GeoJSON export | Cached area renders offline; deleting cache preserves surveys/photos; GeoJSON share sheet opens with disclosure | Passed: offline map region, Airplane Mode render, cache removal, and GeoJSON export/share all worked | **PASS** |
| `QA-05-CLOUD` | Privacy sheet, Cloud backup opt-in & Delete cloud backups | Privacy sheet reachable with backup off; opt-in & clear cloud work cleanly | Passed | **PASS** |
| `QA-02-DEV` | Real iPhone 11 water captures (Sunny & Overcast) | Predeclared dataset across lighting; FU ±1 ≥ 80% | **Partial / field-pending:** Tested on a water basin (not an open pond/river/coastal water body yet); formal 20+ sample field FU ±1 dataset still pending | **PARTIAL** |
| `QA-03-PERF` | Processing time on Release build (p95 ≤ 3,000 ms) | ≥ 20 valid water captures with instrumented `decodeMs`/`analysisMs` p95 | **Partial / informal:** Observed end-to-end latency on iPhone 11 Release build was consistently under 3 s; formal 20-capture instrumented p95 table still pending | **PARTIAL** |

## Open Device Findings (iPhone 11)

1. **Intermittent crash to iOS Home Screen on Retake:** Tapping **Retake** intermittently exits the app straight to the iOS Home Screen (suspected VisionCamera / `CaptureScreen` unmount-remount race on iPhone 11). Needs crash log inspection and fix before release (`#100`). Seen on `main` @ `4d3ea2e`; PR #118 rewrites `CaptureScreen`, so re-test Retake on the iPhone 11 once it lands.
2. **Rejection feedback clarity:** Rejected dark/blurry photos block progression cleanly without saving, but the user-facing reason was not clearly visible on screen (and `optics-wacodi-1` does not currently include blur detection).
3. **Remaining items for full `#99` closure:**
   - Android (Redmi 12 5G) counterpart runs for `QA-01`, `QA-02`, `QA-03`, and `QA-05`.
   - Formal instrumented 20-capture Release p95 timing table and field water-body FU ±1 dataset (`QA-02`/`QA-03`).
   - Live two-account authenticated + admin positive-control RLS run against production Supabase (`QA-04`, supplementing the passing anon live checks and 93 Postgres 17 checks from PR #110).
   - QGIS desktop import screenshot of an exported `.geojson` file (`QA-05`).
