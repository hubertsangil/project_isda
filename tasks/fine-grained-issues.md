# Linaw — Fine-grained GitHub issue drafts

Date: December 6, 2026. Baseline inspected: `7d8cb81`.

**Publication status: not published to GitHub Issues.** On this attempt the GitHub connector still returned 404 for repository Issues and no authenticated GitHub CLI is available. Earlier automatic approval review rejected extracting stored Git credentials; that method was not retried. These drafts are staging artifacts, not actual issue numbers or verified completion states.

This is a refinement of the previous 35 broad drafts for the same PRD, updated against the newly committed scaffold. Existing parent draft IDs remain in each issue for traceability; the older file remains as historical context. Use these fine-grained tasks for new publication, not both sets.

## How to use

1. Read the index and resolve scientific/policy decisions before dependent implementation. M0–M5 are phase metadata, not existing GitHub milestones. P1 remains required for full version 1.
2. Restore supported GitHub access. The publisher uses only an installed, explicitly authenticated GitHub CLI; it never extracts Git credentials. Authenticate with `gh auth login` if needed.
3. Preview locally: `py -3.12 tasks/publish_github_issues.py`. Publish with `py -3.12 tasks/publish_github_issues.py --apply` only after reviewing the draft backlog.
4. The publisher reads all remote issues to reuse matching stable markers/titles, creates in dependency order and records actual issue links in `github-issue-publication.json`. If old broad issues were already published, it stops for reconciliation rather than duplicating the parent backlog. No GitHub usernames, labels, milestones or due dates are guessed.
5. Do not mark tasks complete from source presence alone. Each task has focused acceptance and verification; source observations below are not claims that runtime tests were executed.

## Index

| ID | Title | Phase | Priority | Suggested owner | Dependencies |
| --- | --- | --- | --- | --- | --- |
| SET-01 | Confirm native dependency versions and device access | M0 | P0 | Team | None |
| SET-02 | Make the scaffold install and typecheck reproducibly | M1 | P0 | Team | SET-01 |
| SET-03 | Resolve missing navigation imports and icon integration | M1 | P0 | San Gil | SET-02 |
| SET-04 | Add validated runtime configuration for Supabase | M1 | P0 | Cuasay | SET-02 |
| SET-05 | Replace the starter App with bootstrap and auth routing | M1 | P0 | San Gil + Cuasay | SET-03, SET-04, AUTH-01 |
| SET-06 | Add CI typecheck, lint and unit-test gates | M1 | P0 | Cuasay | SET-02 |
| SET-07 | Document a reproducible Android development build | M1 | P0 | Team | SET-02 |
| SET-08 | Document a reproducible iOS development build | M1 | P0 | Team | SET-02 |
| MOD-01 | Specify the licensed optical algorithm and pixel conventions | M0 | P0 | Cuasay | None |
| MOD-02 | Freeze a guided optical reference dataset and protocol | M0 | P0 | Cuasay + San Gil | MOD-01 |
| MOD-03 | Approve temperature and salinity SI curves for five species | M0 | P0 | Busque + Cuasay | None |
| MOD-04 | Approve FU and turbidity SI curves and model assumptions | M0 | P0 | Busque + Cuasay | MOD-01, MOD-03 |
| POL-01 | Define offline session and shared-device logout policy | M0 | P0 | Cuasay + Busque | None |
| POL-02 | Approve manual-input defaults and their provenance | M0 | P0 | Team | None |
| POL-03 | Approve historical result and profile-version representation | M0 | P0 | Busque + Cuasay | MOD-03, MOD-04, POL-02 |
| POL-04 | Specify conflict revisions, acknowledgment and clock handling | M0 | P0 | Cuasay + Busque | POL-01, POL-03 |
| POL-05 | Specify tombstone retention and delete-versus-edit precedence | M0 | P0 | Cuasay + Busque | POL-04 |
| POL-06 | Approve privacy consent, retention and account-deletion copy | M0 | P0 | Team | POL-01, POL-05 |
| AUTH-01 | Consolidate secure session storage with explicit failure handling | M1 | P0 | Cuasay | SET-04, POL-01 |
| AUTH-02 | Implement online sign-in with actionable errors | M1 | P0 | Cuasay + San Gil | AUTH-01 |
| AUTH-03 | Align sign-up policy with backend and email confirmation | M1 | P0 | Cuasay | AUTH-02 |
| AUTH-04 | Handle confirmation and password-reset deep links | M1 | P0 | Cuasay + San Gil | AUTH-03, SET-05 |
| AUTH-05 | Restore prior identity offline after access-token expiry | M1 | P0 | Cuasay | AUTH-01, POL-01 |
| AUTH-06 | Lock account access immediately on offline logout | M1 | P0 | Cuasay | AUTH-05, POL-01 |
| DATA-01 | Align domain types and suitability classes with the PRD | M1 | P0 | Busque | POL-03 |
| DATA-02 | Make SQLite initialization and migrations non-destructive | M1 | P0 | Busque | SET-02, DATA-01 |
| DATA-03 | Enforce survey and recommendation integrity in the schema | M1 | P0 | Busque | DATA-02, POL-05 |
| DATA-04 | Seed five approved profiles idempotently | M1 | P0 | Cuasay + Busque | DATA-03, MOD-04 |
| DATA-05 | Scope detail, update and sync queries by active owner | M1 | P0 | Busque | DATA-03, AUTH-05 |
| DATA-06 | Commit a complete survey and five results in one transaction | M2 | P0 | Busque | DATA-04, DATA-05, HSI-03 |
| CAP-01 | Verify VisionCamera APIs against the selected native build | M2 | P0 | Cuasay + San Gil | SET-01, SET-02 |
| CAP-02 | Request camera and precise-location permissions contextually | M2 | P0 | San Gil | CAP-01 |
| CAP-03 | Enforce fresh accurate GPS with a 30-second timeout | M2 | P0 | San Gil + Cuasay | CAP-02 |
| CAP-04 | Persist capture time, orientation and preview geometry | M2 | P0 | San Gil | CAP-03 |
| CAP-05 | Clean up temporary photos without deleting saved images | M2 | P0 | Busque + San Gil | CAP-04 |
| OPT-01 | Decode captured photos into an orientation-correct ROI | M2 | P0 | Cuasay | MOD-01, CAP-04 |
| OPT-02 | Reject excessive glare, dark and unusable ROI inputs | M2 | P0 | Cuasay | OPT-01 |
| OPT-03 | Compute reviewed FU class and hue from accepted pixels | M2 | P0 | Cuasay | OPT-02 |
| OPT-04 | Implement the approved relative turbidity index | M2 | P0 | Cuasay | OPT-03, MOD-01 |
| HSI-01 | Implement approved per-parameter suitability functions | M2 | P0 | Busque | MOD-03, MOD-04, DATA-04 |
| HSI-02 | Calculate geometric-mean HSI and deterministic classes | M2 | P0 | Busque | HSI-01 |
| HSI-03 | Return immutable model provenance with recommendations | M2 | P0 | Busque | HSI-02, POL-03, DATA-01 |
| FLOW-01 | Add confirmed temperature, salinity and water-body input | M2 | P0 | San Gil + Busque | POL-02, CAP-04, DATA-01 |
| FLOW-02 | Coordinate capture-to-analysis-to-scoring states | M2 | P0 | Busque + Cuasay | OPT-04, HSI-03, FLOW-01 |
| FLOW-03 | Save only complete assessments and prevent duplicate taps | M2 | P0 | Busque + San Gil | FLOW-02, DATA-06, CAP-05 |
| FLOW-04 | Display ranked results with transparent limitations | M2 | P0 | San Gil | FLOW-03 |
| REC-01 | List only the active user's saved surveys | M3 | P0 | Busque + San Gil | DATA-05, SET-05 |
| REC-02 | Show historical survey detail including missing photos | M3 | P0 | Busque + San Gil | REC-01, HSI-03 |
| REC-03 | Edit notes without recalculating original assessments | M3 | P0 | Busque + San Gil | REC-02, POL-04 |
| REC-04 | Confirm survey deletion and retain durable sync intent | M3 | P0 | Busque + San Gil | REC-02, POL-05, CAP-05 |
| PROF-01 | Display five offline profiles with units and sources | M3 | P0 | Cuasay + San Gil | DATA-04, SET-05 |
| MAP-01 | Select and prove the offline map provider | M0 | P0 | San Gil | SET-01 |
| MAP-02 | Render owned surveys as map markers | M3 | P1 | San Gil | MAP-01, REC-01 |
| MAP-03 | Show suitability and photo-aware marker callouts | M3 | P1 | San Gil | MAP-02, REC-02 |
| MAP-04 | Download a bounded offline region with progress | M3 | P1 | San Gil | MAP-01, MAP-02 |
| MAP-05 | Inspect, resume and remove cached map regions | M3 | P1 | San Gil | MAP-04 |
| EXP-01 | Serialize owned survey selections to GeoJSON | M3 | P1 | Busque | DATA-05, REC-02 |
| EXP-02 | Write GeoJSON files and integrate native sharing | M3 | P1 | Busque + San Gil | EXP-01 |
| CLOUD-01 | Deploy versioned backup schema with approved revisions | M4 | P1 | Cuasay | POL-04, POL-05, POL-03 |
| CLOUD-02 | Enforce owner RLS for every backup operation | M4 | P1 | Cuasay | CLOUD-01 |
| CLOUD-03 | Protect master profile edits with admin-only policies | M4 | P1 | Cuasay | CLOUD-01, DATA-04 |
| PROF-02 | Validate downloaded profile versions before acceptance | M4 | P1 | Cuasay | CLOUD-03, DATA-04 |
| PROF-03 | Apply profile updates atomically while preserving history | M4 | P1 | Cuasay + Busque | PROF-02, DATA-03, PROF-01 |
| SYNC-01 | Add explicit backup consent and queue status | M4 | P1 | Cuasay + San Gil | POL-06, CLOUD-02, SET-05 |
| SYNC-02 | Upload bounded record batches idempotently | M4 | P1 | Cuasay + Busque | SYNC-01, DATA-06, CLOUD-02 |
| SYNC-03 | Acknowledge only the revision actually uploaded | M4 | P1 | Cuasay + Busque | SYNC-02, POL-04 |
| SYNC-04 | Handle transient failures and refresh auth once | M4 | P1 | Cuasay | SYNC-02, AUTH-05 |
| SYNC-05 | Validate and merge restored records without duplicate results | M4 | P1 | Cuasay + Busque | SYNC-03, REC-02 |
| SYNC-06 | Propagate offline deletions and prevent restore resurrection | M4 | P1 | Cuasay + Busque | REC-04, SYNC-05, POL-05 |
| PRIV-01 | Show approved collection/limitations and privacy information | M4 | P1 | San Gil + Cuasay | POL-06, SET-05 |
| PRIV-02 | Clear cloud backups with explicit re-upload behavior | M4 | P1 | Cuasay + San Gil | POL-06, SYNC-06 |
| PRIV-03 | Provide account-deletion request and local-data controls | M4 | P1 | Cuasay + San Gil | PRIV-02, AUTH-06 |
| UX-01 | Apply approved Linaw navigation and reusable field controls | M3 | P1 | San Gil | SET-05, FLOW-04, REC-01, PROF-01 |
| UX-02 | Verify accessibility of the core field workflow | M5 | P1 | San Gil | UX-01, FLOW-04, MAP-03 |
| QA-01 | Verify the offline capture-to-saved-result checkpoint | M2 | P0 | Team | SET-06, SET-07, SET-08, FLOW-04, AUTH-06, REC-02, REC-03, REC-04 |
| QA-02 | Measure FU accuracy against the frozen reference protocol | M5 | P1 | Cuasay + Busque | MOD-02, OPT-04 |
| QA-03 | Measure processing time, record-volume and storage behavior | M5 | P1 | Busque + Cuasay | FLOW-04, REC-03, MAP-05, EXP-02 |
| QA-04 | Verify cross-account and admin authorization boundaries | M5 | P1 | Cuasay + Busque | CLOUD-03, DATA-05, SYNC-06, PRIV-03 |
| QA-05 | Verify GIS, profile-update and cloud-recovery scenarios | M5 | P1 | Team | MAP-05, EXP-02, PROF-03, SYNC-06, PRIV-02 |
| REL-01 | Produce signed Android tester artifact and install guide | M5 | P1 | Team | SET-07, QA-01 |
| REL-02 | Produce an iOS tester build with verified device installation | M5 | P1 | Team | SET-08, QA-01 |
| REL-03 | Document and test data-preserving recovery and rollback | M5 | P1 | Busque + Cuasay | REL-01, REL-02, SYNC-06 |
| REL-04 | Reconcile PRD, final report and release evidence | M5 | P1 | Team; San Gil compiles | QA-02, QA-03, QA-04, QA-05, UX-02, REL-03 |

## First work to pick up

Start with **SET-01**, **MOD-01**, **MOD-03**, **POL-01** and **POL-02**, which have no unresolved task dependencies. Then establish the install/typecheck baseline in **SET-02** and follow the dependency links. Camera selection remains a feasibility decision, not a proven native integration. Database save must not be accepted while analysis/manual inputs or five recommendations remain missing.

## SET-01: Confirm native dependency versions and device access

### Outcome

Confirm native dependency versions and device access.

### Current evidence

At baseline `7d8cb81`: The scaffold pins RN 0.88.1 and native libraries, but no build evidence is committed. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §11.2; D-03,D-09,D-11.

**Phase:** M0 · **Priority:** P0 · **Suggested owner:** Team

**Refines previous draft:** DEC-01 / APP-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Record a compatible dependency/OS/toolchain matrix from official docs without installing arbitrary latest versions.
- [ ] Confirm named Android/iOS test devices, macOS access, budget and target delivery date.

### Verification

Review the matrix and record actual Android/iOS feasibility build results or explicit blockers.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

None. Can start independently.

### Likely touch points

ISDA/package.json; docs/feasibility.md

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:SET-01 -->

---

## SET-02: Make the scaffold install and typecheck reproducibly

### Outcome

Make the scaffold install and typecheck reproducibly.

### Current evidence

At baseline `7d8cb81`: Scaffold dependencies and source imports have not been validated together. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §11.4.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Team

**Refines previous draft:** APP-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] A clean npm ci succeeds with the documented Node version.
- [ ] Add a working typecheck command and record unsuppressed baseline diagnostics; route individual navigation/camera/database API blockers to the linked focused tasks.

### Verification

Run clean install and typecheck; keep the initial failure list and final outputs.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SET-01** (replace with actual issue link on publication).

### Likely touch points

ISDA/package.json; package-lock.json; tsconfig.json

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:SET-02 -->

---

## SET-03: Resolve missing navigation imports and icon integration

### Outcome

Resolve missing navigation imports and icon integration.

### Current evidence

At baseline `7d8cb81`: MainNavigator references missing SurveyList/Map/Settings screens and @expo/vector-icons; AuthNavigator imports @react-navigation/stack outside the declared native-stack dependency. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §8; §11.1.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** San Gil

**Refines previous draft:** APP-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Navigation imports use the agreed installed packages; unavailable destinations are visibly marked as not implemented and do not pretend to work.
- [ ] Navigation module typechecks without missing modules; preserve the intended five-tab scope including Species.

### Verification

Render navigation with provider stubs and run typecheck; verify destination labels/disabled states.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SET-02** (replace with actual issue link on publication).

### Likely touch points

ISDA/src/app/navigation/AuthNavigator.tsx; MainNavigator.tsx; package.json

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:SET-03 -->

---

## SET-04: Add validated runtime configuration for Supabase

### Outcome

Add validated runtime configuration for Supabase.

### Current evidence

At baseline `7d8cb81`: The bare RN scaffold reads EXPO_PUBLIC_* variables and constructs a client with empty-string defaults without documented injection. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §10; §11.4.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Cuasay

**Refines previous draft:** APP-01 / AUTH-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Choose and document an actual build-time/runtime configuration mechanism for this scaffold with placeholder examples.
- [ ] Missing/invalid configuration gives a clear startup state; no service-role credentials are bundled.

### Verification

Run configured and unconfigured builds; inspect generated configuration for accidental secret logging.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SET-02** (replace with actual issue link on publication).

### Likely touch points

ISDA/src/services/supabase.ts; configuration module; .env.example

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:SET-04 -->

---

## SET-05: Replace the starter App with bootstrap and auth routing

### Outcome

Replace the starter App with bootstrap and auth routing.

### Current evidence

At baseline `7d8cb81`: App.tsx still renders NewAppScreen and never enters the committed feature screens. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §5.1; §11.1.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** San Gil + Cuasay

**Refines previous draft:** APP-01 / AUTH-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Initialize application/auth lifecycle once with loading and recoverable error states.
- [ ] Route signed-out and signed-in users to the appropriate navigation tree; clean up listeners on unmount.

### Verification

Test initial loading, sign-in/sign-out transitions, bootstrap failure and repeated mounting.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SET-03** (replace with actual issue link on publication).
- Blocked by **SET-04** (replace with actual issue link on publication).
- Blocked by **AUTH-01** (replace with actual issue link on publication).

### Likely touch points

ISDA/App.tsx; bootstrap/auth-state provider; navigation

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:SET-05 -->

---

## SET-06: Add CI typecheck, lint and unit-test gates

### Outcome

Add CI typecheck, lint and unit-test gates.

### Current evidence

At baseline `7d8cb81`: There is no committed workflow establishing the PRD verification contract. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §12.1.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Cuasay

**Refines previous draft:** APP-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Pull requests install from the lockfile and run typecheck, lint and tests in ISDA/.
- [ ] A deliberately failing check blocks the workflow; logs and fixtures contain no real credentials.

### Verification

Demonstrate failing then passing runs; document device checks not proven by CI.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SET-02** (replace with actual issue link on publication).

### Likely touch points

.github/workflows/ci.yml; ISDA/package.json; test configuration

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:SET-06 -->

---

## SET-07: Document a reproducible Android development build

### Outcome

Document a reproducible Android development build.

### Current evidence

At baseline `7d8cb81`: Current README is template guidance and the checked-in Gradle settings need validation. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — NFR-05; §11.4.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Team

**Refines previous draft:** APP-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Record exact SDK/JDK/NDK/device setup and successful install command for the selected baseline.
- [ ] A fresh setup launches the build; local SDK paths and signing secrets stay untracked.

### Verification

Build/install on a named Android device or emulator; record commit/tool versions.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SET-02** (replace with actual issue link on publication).

### Likely touch points

ISDA/README.md; Android build configuration only if required

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:SET-07 -->

---

## SET-08: Document a reproducible iOS development build

### Outcome

Document a reproducible iOS development build.

### Current evidence

At baseline `7d8cb81`: iOS native files exist without demonstrated build/device support. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — NFR-05; §11.4.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Team

**Refines previous draft:** APP-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Record macOS/Xcode/CocoaPods/minimum-OS setup and simulator/device launch steps.
- [ ] Build and launch on the selected iOS environment, or retain an explicit blocker until tested.

### Verification

Record pod installation/build output and named physical-device smoke evidence.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SET-02** (replace with actual issue link on publication).

### Likely touch points

ISDA/README.md; ISDA/ios/Podfile; native configuration as needed

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:SET-08 -->

---

## MOD-01: Specify the licensed optical algorithm and pixel conventions

### Outcome

Specify the licensed optical algorithm and pixel conventions.

### Current evidence

At baseline `7d8cb81`: The PRD has no approved equations/license/complete pixel conventions. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-03; D-02.

**Phase:** M0 · **Priority:** P0 · **Suggested owner:** Cuasay

**Refines previous draft:** DEC-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Identify licensed upstream code or document an original implementation of cited published equations.
- [ ] Specify color space, hue units, FU mapping, glare/shadow thresholds, usable-ROI limits and relative-turbidity formula.

### Verification

Review numerical examples and source/license attribution independently of implementation.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

None. Can start independently.

### Likely touch points

docs/optical-model.md

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:MOD-01 -->

---

## MOD-02: Freeze a guided optical reference dataset and protocol

### Outcome

Freeze a guided optical reference dataset and protocol.

### Current evidence

At baseline `7d8cb81`: Optical accuracy targets cannot be measured without a declared dataset. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-03; NFR-03.

**Phase:** M0 · **Priority:** P0 · **Suggested owner:** Cuasay + San Gil

**Refines previous draft:** DEC-02 / QA-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Record reference labels, devices, daylight/capture guidance, dataset size and inclusion rules before measurement.
- [ ] Include glare/dark/invalid/orientation cases and preserve failed captures in reported results.

### Verification

Review fixture expected outputs and protocol before running algorithm acceptance.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **MOD-01** (replace with actual issue link on publication).

### Likely touch points

docs/field-protocol.md; reference fixture metadata

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:MOD-02 -->

---

## MOD-03: Approve temperature and salinity SI curves for five species

### Outcome

Approve temperature and salinity SI curves for five species.

### Current evidence

At baseline `7d8cb81`: Existing provisional seed values do not establish scientifically approved scoring rules. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-04; D-01.

**Phase:** M0 · **Priority:** P0 · **Suggested owner:** Busque + Cuasay

**Refines previous draft:** DEC-03. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Provide cited numeric curves and exact optimum/tolerance endpoint behavior for all five species.
- [ ] Resolve units, degenerate ranges and the app's 0–40 ppt input restriction versus broader provisional tolerances.

### Verification

Independently compute boundary and freshwater/brackish SI examples.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

None. Can start independently.

### Likely touch points

docs/hsi-model.md; profile source registry

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:MOD-03 -->

---

## MOD-04: Approve FU and turbidity SI curves and model assumptions

### Outcome

Approve FU and turbidity SI curves and model assumptions.

### Current evidence

At baseline `7d8cb81`: FU/turbidity descriptions are incomplete and may double weight correlated optical information. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-04; D-01.

**Phase:** M0 · **Priority:** P0 · **Suggested owner:** Busque + Cuasay

**Refines previous draft:** DEC-03. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Provide cited numeric optical SI curves for each species without inventing unsupported coefficients.
- [ ] Review four-factor geometric mean, correlated-input implications, zero/tie behavior and no-suitable-species interpretation.

### Verification

Review independent full-HSI fixtures and record unresolved scientific limitations.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **MOD-01** (replace with actual issue link on publication).
- Blocked by **MOD-03** (replace with actual issue link on publication).

### Likely touch points

docs/hsi-model.md; optical-profile fixtures

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:MOD-04 -->

---

## POL-01: Define offline session and shared-device logout policy

### Outcome

Define offline session and shared-device logout policy.

### Current evidence

At baseline `7d8cb81`: Offline access must not depend on cloud JWT validity or leak data across accounts. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-01; D-05.

**Phase:** M0 · **Priority:** P0 · **Suggested owner:** Cuasay + Busque

**Refines previous draft:** DEC-04. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Specify prior-login offline access, explicit logout, reconnect/revocation and retained per-account records.
- [ ] Define how background queues/listeners react to account switch and loss of cloud authorization.

### Verification

Walk through A→logout offline→B→A scenarios and remote revocation while offline.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

None. Can start independently.

### Likely touch points

docs/account-lifecycle.md

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:POL-01 -->

---

## POL-02: Approve manual-input defaults and their provenance

### Outcome

Approve manual-input defaults and their provenance.

### Current evidence

At baseline `7d8cb81`: CaptureScreen leaves manual values null; PRD proposes confirmed 28 °C/0 ppt defaults. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-04; D-07.

**Phase:** M0 · **Priority:** P0 · **Suggested owner:** Team

**Refines previous draft:** DEC-04. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Decide whether defaults are offered; require visible user confirmation and measured/assumed labeling.
- [ ] Define persisted input-source fields and allowed water-body types without claiming sensor measurement.

### Verification

Review the form and example persisted input values with the team.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

None. Can start independently.

### Likely touch points

docs/assessment-inputs.md

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:POL-02 -->

---

## POL-03: Approve historical result and profile-version representation

### Outcome

Approve historical result and profile-version representation.

### Current evidence

At baseline `7d8cb81`: Current recommendation types lack model/profile provenance and per-parameter SI. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-04,F-05,F-08,F-09; D-10.

**Phase:** M0 · **Priority:** P0 · **Suggested owner:** Busque + Cuasay

**Refines previous draft:** DEC-03 / DEC-06. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Define immutable model/profile versions or snapshots, component SIs and restored-photo availability.
- [ ] Historical results remain interpretable after profile edits/retirement and are not silently recalculated.

### Verification

Review old-result, profile-update and photo-less-restore examples.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **MOD-03** (replace with actual issue link on publication).
- Blocked by **MOD-04** (replace with actual issue link on publication).
- Blocked by **POL-02** (replace with actual issue link on publication).

### Likely touch points

docs/data-contract.md

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:POL-03 -->

---

## POL-04: Specify conflict revisions, acknowledgment and clock handling

### Outcome

Specify conflict revisions, acknowledgment and clock handling.

### Current evidence

At baseline `7d8cb81`: Last-write-wins wording alone is not an implementable conflict protocol. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-09; D-06.

**Phase:** M0 · **Priority:** P0 · **Suggested owner:** Cuasay + Busque

**Refines previous draft:** DEC-06. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Define revision identity, timestamp authority/skew/ties and two-device note-edit handling.
- [ ] Define idempotency and acknowledgment of the exact uploaded version so in-flight edits stay pending.

### Verification

Review a deterministic scenario table for retry, concurrent edits and skewed clocks.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **POL-01** (replace with actual issue link on publication).
- Blocked by **POL-03** (replace with actual issue link on publication).

### Likely touch points

docs/sync-contract.md

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:POL-04 -->

---

## POL-05: Specify tombstone retention and delete-versus-edit precedence

### Outcome

Specify tombstone retention and delete-versus-edit precedence.

### Current evidence

At baseline `7d8cb81`: No existing pending/synced flag can represent durable offline deletion intent. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-05,F-09; D-06.

**Phase:** M0 · **Priority:** P0 · **Suggested owner:** Cuasay + Busque

**Refines previous draft:** DEC-06. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Define durable owner-scoped deletion intents and server acknowledgment/retention.
- [ ] Define restore and delete-vs-edit outcomes that prevent silent resurrection after offline deletion.

### Verification

Review offline-delete→restart→reconnect→restore and two-device delete/edit scenarios.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **POL-04** (replace with actual issue link on publication).

### Likely touch points

docs/sync-contract.md

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:POL-05 -->

---

## POL-06: Approve privacy consent, retention and account-deletion copy

### Outcome

Approve privacy consent, retention and account-deletion copy.

### Current evidence

At baseline `7d8cb81`: Data lifecycle wording and a usable deletion-request route are not established. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §10; D-08.

**Phase:** M0 · **Priority:** P0 · **Suggested owner:** Team

**Refines previous draft:** DEC-04 / PRIV-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Specify local/cloud/photo retention, opt-in backup, exports and lost-device limitations accurately.
- [ ] Define clear-cloud/re-upload behavior and an operational account-deletion request process without certifying legal compliance.

### Verification

Review consent-decline, delete-all, retained-local-data and offline-failure scenarios.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **POL-01** (replace with actual issue link on publication).
- Blocked by **POL-05** (replace with actual issue link on publication).

### Likely touch points

docs/privacy-copy.md

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:POL-06 -->

---

## AUTH-01: Consolidate secure session storage with explicit failure handling

### Outcome

Consolidate secure session storage with explicit failure handling.

### Current evidence

At baseline `7d8cb81`: Two storage services cache tokens separately; key mapping and swallowed storage failures need review. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-01; §10.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Cuasay

**Refines previous draft:** AUTH-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Use an agreed key-safe secure-storage adapter without collisions or silently accepted write failure.
- [ ] Session events/cache operations have typed, awaited lifecycle handling and redact tokens from errors.

### Verification

Test multiple keys, persistence failure, token rotation and storage read/delete failure.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SET-04** (replace with actual issue link on publication).
- Blocked by **POL-01** (replace with actual issue link on publication).

### Likely touch points

ISDA/src/services/supabase.ts; AuthService.ts; secure-storage tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:AUTH-01 -->

---

## AUTH-02: Implement online sign-in with actionable errors

### Outcome

Implement online sign-in with actionable errors.

### Current evidence

At baseline `7d8cb81`: Auth scaffolding exists but is not verified against the configured backend. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-01; TC-001,TC-002.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Cuasay + San Gil

**Refines previous draft:** AUTH-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Valid credentials establish active local identity; invalid credentials/unconfirmed email/network errors are distinguishable.
- [ ] Loading prevents duplicate submissions and error UI never exposes backend tokens or raw secrets.

### Verification

Run valid/invalid login against the test project and component error-state tests.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **AUTH-01** (replace with actual issue link on publication).

### Likely touch points

AuthScreen; AuthService; sign-in tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:AUTH-02 -->

---

## AUTH-03: Align sign-up policy with backend and email confirmation

### Outcome

Align sign-up policy with backend and email confirmation.

### Current evidence

At baseline `7d8cb81`: AuthService currently imposes uppercase/lowercase/special-character requirements beyond the PRD baseline. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-01; AT-01.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Cuasay

**Refines previous draft:** AUTH-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Resolve/document password policy with backend configuration and show matching user guidance.
- [ ] Sign-up handles confirmation-required, duplicate/rate-limit and network states without treating an unconfirmed user as active.

### Verification

Exercise accepted/rejected passwords and actual email-confirmation onboarding.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **AUTH-02** (replace with actual issue link on publication).

### Likely touch points

AuthService password validation; AuthScreen sign-up; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:AUTH-03 -->

---

## AUTH-04: Handle confirmation and password-reset deep links

### Outcome

Handle confirmation and password-reset deep links.

### Current evidence

At baseline `7d8cb81`: No verified end-to-end confirmation or password-reset routing exists. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-01; AT-01.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Cuasay + San Gil

**Refines previous draft:** AUTH-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Confirmation/reset links open the intended screen and complete the authenticated recovery flow.
- [ ] Expired/malformed links offer retry; URLs/session secrets never appear in routine logs.

### Verification

Complete each link flow and expired-link case on Android and iOS.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **AUTH-03** (replace with actual issue link on publication).
- Blocked by **SET-05** (replace with actual issue link on publication).

### Likely touch points

auth link handler; password-reset view; Android/iOS link configuration

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:AUTH-04 -->

---

## AUTH-05: Restore prior identity offline after access-token expiry

### Outcome

Restore prior identity offline after access-token expiry.

### Current evidence

At baseline `7d8cb81`: restoreOfflineSession currently rejects an expired access token and isAuthenticated always returns false. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-01; TC-003.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Cuasay

**Refines previous draft:** AUTH-01 / AUTH-03. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] An approved cached identity permits local work offline after access-token expiry; cloud authorization remains separate.
- [ ] Active auth state is observable rather than hardcoded, and reconnect refresh failure preserves local records while blocking sync.

### Verification

Test airplane-mode relaunch before/after token expiry, no prior login and revoked refresh token.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **AUTH-01** (replace with actual issue link on publication).
- Blocked by **POL-01** (replace with actual issue link on publication).

### Likely touch points

AuthService.restoreOfflineSession; identity state; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:AUTH-05 -->

---

## AUTH-06: Lock account access immediately on offline logout

### Outcome

Lock account access immediately on offline logout.

### Current evidence

At baseline `7d8cb81`: Existing signOut delegates remotely before cache clearing and lacks verified offline behavior. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-01; AT-01.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Cuasay

**Refines previous draft:** AUTH-03. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Explicit logout clears active access even when the server is unreachable; remote revocation follows policy.
- [ ] Account switch cancels/rebinds subscriptions and background work without discarding private retained survey data.

### Verification

Test offline logout, remote failure, A→B switch and later A login.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **AUTH-05** (replace with actual issue link on publication).
- Blocked by **POL-01** (replace with actual issue link on publication).

### Likely touch points

AuthService.signOut; session/access provider; logout tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:AUTH-06 -->

---

## DATA-01: Align domain types and suitability classes with the PRD

### Outcome

Align domain types and suitability classes with the PRD.

### Current evidence

At baseline `7d8cb81`: Current classes are Excellent/Good/Fair/Poor and complete surveys allow null analysis inputs. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §7; F-04,F-05.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Busque

**Refines previous draft:** DATA-01 / HSI-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Represent drafts separately from complete assessments; use the four PRD suitability classes and typed water-body values.
- [ ] Add reviewed provenance and photo-availability types without weakening validation using arbitrary casts.

### Verification

Typecheck all affected boundaries and test complete-versus-draft validation.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **POL-03** (replace with actual issue link on publication).

### Likely touch points

ISDA/src/types/database.ts; domain validators; type tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:DATA-01 -->

---

## DATA-02: Make SQLite initialization and migrations non-destructive

### Outcome

Make SQLite initialization and migrations non-destructive.

### Current evidence

At baseline `7d8cb81`: Database code assumes an unverified op-sqlite API and startup migration behavior. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-05; NFR-04.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Busque

**Refines previous draft:** DATA-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Use the installed library's verified API, enable foreign keys and serialize initialization safely.
- [ ] Versioned migration failure preserves existing data and reports recovery without reset.

### Verification

Test fresh/repeated/concurrent startup, upgrade of populated DB and forced migration failure using SQLite.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SET-02** (replace with actual issue link on publication).
- Blocked by **DATA-01** (replace with actual issue link on publication).

### Likely touch points

ISDA/src/services/database.ts; migrations; integration tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:DATA-02 -->

---

## DATA-03: Enforce survey and recommendation integrity in the schema

### Outcome

Enforce survey and recommendation integrity in the schema.

### Current evidence

At baseline `7d8cb81`: Current surveys accept null readings and lack range checks; profile FK cascades could remove history. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §7; F-05.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Busque

**Refines previous draft:** DATA-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Constrain complete-survey values, score/rank uniqueness and reviewed provenance/deletion fields.
- [ ] Protect historical recommendations during profile update/retirement and distinguish restored missing photos from new capture requirements.

### Verification

Attempt invalid writes and profile deletion; verify old results and valid restored records survive.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **DATA-02** (replace with actual issue link on publication).
- Blocked by **POL-05** (replace with actual issue link on publication).

### Likely touch points

local schema migration; integrity integration tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:DATA-03 -->

---

## DATA-04: Seed five approved profiles idempotently

### Outcome

Seed five approved profiles idempotently.

### Current evidence

At baseline `7d8cb81`: Current seed values are embedded in database.ts and not approved against the complete optical model. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-08.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Cuasay + Busque

**Refines previous draft:** DATA-01 / PROF-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Load exactly five complete cited/versioned profiles from reviewed seed data.
- [ ] Repeated initialization adds no duplicates and rejects invalid seed data without partial replacement.

### Verification

Test first/repeated startup plus malformed/incomplete fixtures.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **DATA-03** (replace with actual issue link on publication).
- Blocked by **MOD-04** (replace with actual issue link on publication).

### Likely touch points

species seed data; seed validator; initialization tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:DATA-04 -->

---

## DATA-05: Scope detail, update and sync queries by active owner

### Outcome

Scope detail, update and sync queries by active owner.

### Current evidence

At baseline `7d8cb81`: List/pending queries filter owner, while several ID-based reads/updates accept only a survey ID. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §10; AT-01.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Busque

**Refines previous draft:** AUTH-03. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Every survey/recommendation read/write requires validated current owner and bound parameters.
- [ ] A foreign survey ID cannot be viewed, updated, marked synced or exported; queue metadata is account-scoped.

### Verification

Use two accounts and direct repository calls to test each operation, not only list filtering.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **DATA-03** (replace with actual issue link on publication).
- Blocked by **AUTH-05** (replace with actual issue link on publication).

### Likely touch points

repository access boundary; database.ts getSurvey/updateSurvey/markSurveySynced

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:DATA-05 -->

---

## DATA-06: Commit a complete survey and five results in one transaction

### Outcome

Commit a complete survey and five results in one transaction.

### Current evidence

At baseline `7d8cb81`: createSurvey and createRecommendations are separate writes without the required complete-result transaction. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-05; AT-05.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Busque

**Refines previous draft:** DATA-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Validate complete inputs/owner/provenance and insert survey plus five unique results atomically.
- [ ] Return success only after commit; duplicate UUID and write failure cannot leave partial or duplicate records.

### Verification

Inject failure at each write/commit boundary; restart and inspect SQLite rows.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **DATA-04** (replace with actual issue link on publication).
- Blocked by **DATA-05** (replace with actual issue link on publication).
- Blocked by **HSI-03** (replace with actual issue link on publication).

### Likely touch points

SurveyRepository save; recommendation transaction support; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:DATA-06 -->

---

## CAP-01: Verify VisionCamera APIs against the selected native build

### Outcome

Verify VisionCamera APIs against the selected native build.

### Current evidence

At baseline `7d8cb81`: The scaffold declares VisionCamera V5 but capture uses API patterns that need version validation. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-02; D-03.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Cuasay + San Gil

**Refines previous draft:** CAP-01 / APP-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Implement selected rear-camera discovery/permissions/photo capture using matching official version APIs.
- [ ] Produce a readable photo on a real device; record any Android/iOS compatibility blockers.

### Verification

Typecheck and capture on both platforms; compare device output/orientation.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SET-01** (replace with actual issue link on publication).
- Blocked by **SET-02** (replace with actual issue link on publication).

### Likely touch points

CaptureScreen camera adapter; native camera configuration

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:CAP-01 -->

---

## CAP-02: Request camera and precise-location permissions contextually

### Outcome

Request camera and precise-location permissions contextually.

### Current evidence

At baseline `7d8cb81`: Existing permission UI is not integrated or proven on both platforms. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-02; TC-005.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** San Gil

**Refines previous draft:** CAP-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Explain requests and distinguish denied/restricted/cannot-ask-again states with settings guidance.
- [ ] No microphone permission is required for still-photo assessment; denial cannot create survey rows.

### Verification

Test fresh/denied/revoked/return-from-settings permissions on Android/iOS.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **CAP-01** (replace with actual issue link on publication).

### Likely touch points

CaptureScreen permission UI; device permission adapters; manifests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:CAP-02 -->

---

## CAP-03: Enforce fresh accurate GPS with a 30-second timeout

### Outcome

Enforce fresh accurate GPS with a 30-second timeout.

### Current evidence

At baseline `7d8cb81`: The capture flow needs a verified timeout, valid finite coordinates and lifecycle cleanup. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-02; AT-02.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** San Gil + Cuasay

**Refines previous draft:** CAP-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Require finite nonnegative accuracy ≤20m and valid coordinates; define fix freshness and expire stale fixes.
- [ ] Timeout/retry and unmount stop location work; no invented zero-coordinate fallback or indefinite wait.

### Verification

Test >20m/exact20m/no-fix/stale-fix/timeout and component disposal.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **CAP-02** (replace with actual issue link on publication).

### Likely touch points

LocationService; capture GPS states; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:CAP-03 -->

---

## CAP-04: Persist capture time, orientation and preview geometry

### Outcome

Persist capture time, orientation and preview geometry.

### Current evidence

At baseline `7d8cb81`: Existing captured_at is generated on save rather than retained at shutter time. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-02; §5.2.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** San Gil

**Refines previous draft:** CAP-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Keep shutter-time UTC and camera/preview orientation/size metadata for deterministic ROI mapping.
- [ ] Preview/retake uses the correct saved photo and preserves the GPS fix associated with that capture.

### Verification

Delay saving and rotate device; verify timestamp and annotated preview geometry.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **CAP-03** (replace with actual issue link on publication).

### Likely touch points

capture result model; CaptureScreen preview; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:CAP-04 -->

---

## CAP-05: Clean up temporary photos without deleting saved images

### Outcome

Clean up temporary photos without deleting saved images.

### Current evidence

At baseline `7d8cb81`: Photos remain as camera paths with no verified temporary-to-committed lifecycle. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-02,F-05; NFR-06.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Busque + San Gil

**Refines previous draft:** CAP-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Handle retake/cancel/rejection and adopt committed photo references explicitly.
- [ ] Relaunch cleanup removes orphan temporary files but preserves referenced photos; deletion failures remain retryable.

### Verification

Interrupt capture/save and force file-operation failure; inspect survivor files after restart.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **CAP-04** (replace with actual issue link on publication).

### Likely touch points

photo-store adapter; cleanup queue; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:CAP-05 -->

---

## OPT-01: Decode captured photos into an orientation-correct ROI

### Outcome

Decode captured photos into an orientation-correct ROI.

### Current evidence

At baseline `7d8cb81`: Frame processor is a no-op and no saved-photo pixel extraction is implemented. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-03; D-02.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Cuasay

**Refines previous draft:** OPT-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Extract pixel data from the accepted capture and map the visible reticle exactly through crop/rotation/mirroring.
- [ ] Bound working image size and reject unreadable/empty ROI rather than returning fake colors.

### Verification

Use annotated rotated/cropped fixtures and compare a real-device reticle to extracted pixels.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **MOD-01** (replace with actual issue link on publication).
- Blocked by **CAP-04** (replace with actual issue link on publication).

### Likely touch points

image decoder; ROI mapper; annotated fixtures

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:OPT-01 -->

---

## OPT-02: Reject excessive glare, dark and unusable ROI inputs

### Outcome

Reject excessive glare, dark and unusable ROI inputs.

### Current evidence

At baseline `7d8cb81`: No optical quality gate currently prevents invalid capture from saving. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-03; TC-007.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Cuasay

**Refines previous draft:** OPT-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Implement approved quality rules with explicit error codes and usable-pixel accounting.
- [ ] Reject fraction >0.40 glare; exactly0.40 is governed by remaining checks, with dark/invalid ROI rejected.

### Verification

Run boundary/dark/glare/unreadable fixtures and confirm no persistence side effects.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **OPT-01** (replace with actual issue link on publication).

### Likely touch points

glare/shadow/quality functions; quality fixtures/tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:OPT-02 -->

---

## OPT-03: Compute reviewed FU class and hue from accepted pixels

### Outcome

Compute reviewed FU class and hue from accepted pixels.

### Current evidence

At baseline `7d8cb81`: FU/hue fields are currently saved null. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-03; TC-006.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Cuasay

**Refines previous draft:** OPT-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Implement approved equations and hue convention with FU integer1–21, algorithm version and finite outputs.
- [ ] No network dependency or silent numeric fallback; preserve attribution.

### Verification

Compare independently reviewed numeric/reference fixtures in airplane mode.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **OPT-02** (replace with actual issue link on publication).

### Likely touch points

color conversion; FU lookup; OpticsService; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:OPT-03 -->

---

## OPT-04: Implement the approved relative turbidity index

### Outcome

Implement the approved relative turbidity index.

### Current evidence

At baseline `7d8cb81`: Relative turbidity is unspecified in running code and must not be guessed. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-03; D-02.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Cuasay

**Refines previous draft:** OPT-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Implement the reviewed 0–100 formula and version/calibration limitations.
- [ ] Display relative-index units rather than NTU; non-finite math produces an explicit failure.

### Verification

Run formula fixtures and range/non-finite tests; document remaining scientific uncertainty.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **OPT-03** (replace with actual issue link on publication).
- Blocked by **MOD-01** (replace with actual issue link on publication).

### Likely touch points

turbidity calculation; optical output model; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:OPT-04 -->

---

## HSI-01: Implement approved per-parameter suitability functions

### Outcome

Implement approved per-parameter suitability functions.

### Current evidence

At baseline `7d8cb81`: There is no HSI implementation and optical breakpoints are incomplete. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-04; AT-04.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Busque

**Refines previous draft:** HSI-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Calculate temperature/salinity/FU/turbidity SI within0–1 using the approved endpoints.
- [ ] Reject missing/invalid/degenerate unsupported profiles instead of inventing a score.

### Verification

Compare each species/parameter's independently calculated optimum/tolerance boundary fixtures.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **MOD-03** (replace with actual issue link on publication).
- Blocked by **MOD-04** (replace with actual issue link on publication).
- Blocked by **DATA-04** (replace with actual issue link on publication).

### Likely touch points

suitability pure functions; curve fixtures/tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:HSI-01 -->

---

## HSI-02: Calculate geometric-mean HSI and deterministic classes

### Outcome

Calculate geometric-mean HSI and deterministic classes.

### Current evidence

At baseline `7d8cb81`: Types currently name different classes and no ranking behavior is implemented. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-04; TC-008,TC-009.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Busque

**Refines previous draft:** HSI-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Return exactly five distinct species with finite scores and unique deterministic ranks.
- [ ] Apply0.75/0.50/0.25 class boundaries, zero-factor rule and all-unsuitable state correctly.

### Verification

Test thresholds/ties/zero/all-unsuitable and full freshwater/brackish fixtures.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **HSI-01** (replace with actual issue link on publication).

### Likely touch points

HsiEngine; rank/class helpers; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:HSI-02 -->

---

## HSI-03: Return immutable model provenance with recommendations

### Outcome

Return immutable model provenance with recommendations.

### Current evidence

At baseline `7d8cb81`: Saved results need to remain explainable after species/profile changes. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-04,F-05; D-10.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Busque

**Refines previous draft:** HSI-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Include four component SIs and the reviewed profile/model version or snapshot in result output.
- [ ] Equal readings and versions produce identical results without mutating referenced profiles.

### Verification

Re-score frozen inputs and mutate later profile versions; verify original result remains unchanged.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **HSI-02** (replace with actual issue link on publication).
- Blocked by **POL-03** (replace with actual issue link on publication).
- Blocked by **DATA-01** (replace with actual issue link on publication).

### Likely touch points

recommendation result contract; HsiEngine; provenance tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:HSI-03 -->

---

## FLOW-01: Add confirmed temperature, salinity and water-body input

### Outcome

Add confirmed temperature, salinity and water-body input.

### Current evidence

At baseline `7d8cb81`: CaptureScreen currently saves null temperature/salinity values. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-04; D-07.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** San Gil + Busque

**Refines previous draft:** FLOW-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Require finite0–45°C and0–40ppt plus approved body type before scoring.
- [ ] Defaults, if approved, require confirmation and record assumed/measured provenance; notes follow500-character policy.

### Verification

Test blank/non-finite/boundary/default-confirmation and accessible validation states.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **POL-02** (replace with actual issue link on publication).
- Blocked by **CAP-04** (replace with actual issue link on publication).
- Blocked by **DATA-01** (replace with actual issue link on publication).

### Likely touch points

parameter form; domain validation; component tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:FLOW-01 -->

---

## FLOW-02: Coordinate capture-to-analysis-to-scoring states

### Outcome

Coordinate capture-to-analysis-to-scoring states.

### Current evidence

At baseline `7d8cb81`: CaptureScreen directly handles save and does not run the PRD pipeline. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §5.2–5.3; F-02–F-04.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Busque + Cuasay

**Refines previous draft:** FLOW-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Use explicit acquisition/analyzing/parameter-confirmation/scoring/rejected/cancelled states behind provider interfaces.
- [ ] Missing GPS/quality/model/input failures prevent save eligibility; cancellation does not accept stale asynchronous results.

### Verification

Use provider failure/cancel fixtures and verify transitions without database writes.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **OPT-04** (replace with actual issue link on publication).
- Blocked by **HSI-03** (replace with actual issue link on publication).
- Blocked by **FLOW-01** (replace with actual issue link on publication).

### Likely touch points

SurveyController; assessment state contract; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:FLOW-02 -->

---

## FLOW-03: Save only complete assessments and prevent duplicate taps

### Outcome

Save only complete assessments and prevent duplicate taps.

### Current evidence

At baseline `7d8cb81`: Existing saveSurvey creates UUIDs and saves null optical fields before scoring. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-05; AT-05.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Busque + San Gil

**Refines previous draft:** FLOW-01 / DATA-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Replace incomplete direct createSurvey path with complete-result transaction; preserve capture-time metadata.
- [ ] Hold one submission identity and busy state across repeated taps/retries; show success only after commit.

### Verification

Double-tap/retry, force rollback and cancel/restart; inspect survey/result/file counts.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **FLOW-02** (replace with actual issue link on publication).
- Blocked by **DATA-06** (replace with actual issue link on publication).
- Blocked by **CAP-05** (replace with actual issue link on publication).

### Likely touch points

SurveyController save integration; CaptureScreen save UI; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:FLOW-03 -->

---

## FLOW-04: Display ranked results with transparent limitations

### Outcome

Display ranked results with transparent limitations.

### Current evidence

At baseline `7d8cb81`: There is no results screen in src and save success currently promises future sync. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-04; §8.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** San Gil

**Refines previous draft:** FLOW-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Show five scores/classes, component inputs/provenance and explicit all-unsuitable/relative-index limitations.
- [ ] Distinguish confirmed local save from backup state; do not promise sync without opt-in/implemented service.

### Verification

Test all score classes, all-unsuitable, missing data/error and saved-pending-cloud states.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **FLOW-03** (replace with actual issue link on publication).

### Likely touch points

AnalysisResultScreen; result presentation tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:FLOW-04 -->

---

## REC-01: List only the active user's saved surveys

### Outcome

List only the active user's saved surveys.

### Current evidence

At baseline `7d8cb81`: MainNavigator imports a SurveyListScreen that does not exist. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-05; TC-010.

**Phase:** M3 · **Priority:** P0 · **Suggested owner:** Busque + San Gil

**Refines previous draft:** REC-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Add an owner-filtered list using real saved rows with stable order and bounded loading.
- [ ] Provide empty/loading/error/retry states and refresh after create/delete/account switch.

### Verification

Test two owners, empty DB, read failure and return from capture.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **DATA-05** (replace with actual issue link on publication).
- Blocked by **SET-05** (replace with actual issue link on publication).

### Likely touch points

SurveyListScreen/HistoryScreen; list repository; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:REC-01 -->

---

## REC-02: Show historical survey detail including missing photos

### Outcome

Show historical survey detail including missing photos.

### Current evidence

At baseline `7d8cb81`: No detail view exists and photo_uri is always required even for future restored data. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-05; AT-05.

**Phase:** M3 · **Priority:** P0 · **Suggested owner:** Busque + San Gil

**Refines previous draft:** REC-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Show original measurements/recommendations/provenance using an owner-validated detail query.
- [ ] Missing/restored photos have a useful placeholder; absent/foreign survey IDs reveal no private data.

### Verification

Test original/result versions, missing photo, foreign ID and deleted record.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **REC-01** (replace with actual issue link on publication).
- Blocked by **HSI-03** (replace with actual issue link on publication).

### Likely touch points

SurveyDetailScreen; detail repository; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:REC-02 -->

---

## REC-03: Edit notes without recalculating original assessments

### Outcome

Edit notes without recalculating original assessments.

### Current evidence

At baseline `7d8cb81`: Current partial update contract does not yet prove note-only behavior or safe revision handling. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-05; TC-010.

**Phase:** M3 · **Priority:** P0 · **Suggested owner:** Busque + San Gil

**Refines previous draft:** REC-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Trim and limit notes to500 agreed characters while preserving immutable readings/results.
- [ ] Update revision/pending status only for the owned record and recover from write failure.

### Verification

Edit/restart, invalid length/Unicode, foreign ID and failed write cases.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **REC-02** (replace with actual issue link on publication).
- Blocked by **POL-04** (replace with actual issue link on publication).

### Likely touch points

note editor; owner-scoped update; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:REC-03 -->

---

## REC-04: Confirm survey deletion and retain durable sync intent

### Outcome

Confirm survey deletion and retain durable sync intent.

### Current evidence

At baseline `7d8cb81`: No complete deletion operation exists in the current data service. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-05,F-09.

**Phase:** M3 · **Priority:** P0 · **Suggested owner:** Busque + San Gil

**Refines previous draft:** REC-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Explain local/cloud effects, allow cancellation and remove owned visible survey/results transactionally.
- [ ] Retain deletion intent across restart and retry file cleanup without deleting other surveys' photos.

### Verification

Test cancel, failed transaction, restart and eventual pending intent; cloud acknowledgment tested separately.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **REC-02** (replace with actual issue link on publication).
- Blocked by **POL-05** (replace with actual issue link on publication).
- Blocked by **CAP-05** (replace with actual issue link on publication).

### Likely touch points

delete repository; confirmation UI; tombstone/photo cleanup tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:REC-04 -->

---

## PROF-01: Display five offline profiles with units and sources

### Outcome

Display five offline profiles with units and sources.

### Current evidence

At baseline `7d8cb81`: The intended Species tab and profile screen are absent. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-08.

**Phase:** M3 · **Priority:** P0 · **Suggested owner:** Cuasay + San Gil

**Refines previous draft:** PROF-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] List/detail the exact five approved profiles with source references, units, versions and model limitations offline.
- [ ] Handle empty/corrupt/read failure without exposing malformed profiles as approved benchmarks.

### Verification

Open in airplane mode after restart and compare displayed profiles with scoring inputs.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **DATA-04** (replace with actual issue link on publication).
- Blocked by **SET-05** (replace with actual issue link on publication).

### Likely touch points

SpeciesScreen; profile repository queries; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:PROF-01 -->

---

## MAP-01: Select and prove the offline map provider

### Outcome

Select and prove the offline map provider.

### Current evidence

At baseline `7d8cb81`: Scaffold selects MapLibre while the report names react-native-maps; offline behavior/terms need review. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-06; D-04.

**Phase:** M0 · **Priority:** P0 · **Suggested owner:** San Gil

**Refines previous draft:** DEC-05. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Record library/provider rationale, permitted caching/attribution, API costs and platform support.
- [ ] Prove a small local-region display on both platforms before approving a production downloader.

### Verification

Record online→download→restart→airplane-mode proof and explicit compatibility blockers.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SET-01** (replace with actual issue link on publication).

### Likely touch points

docs/offline-maps.md; MapLibre/native proof-of-concept

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:MAP-01 -->

---

## MAP-02: Render owned surveys as map markers

### Outcome

Render owned surveys as map markers.

### Current evidence

At baseline `7d8cb81`: MapScreen is imported but missing. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-06; TC-011.

**Phase:** M3 · **Priority:** P1 · **Suggested owner:** San Gil

**Refines previous draft:** MAP-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Plot three owned fixtures at verified coordinates and update on save/delete/account switch.
- [ ] Basemap failure never blocks assessment/history; records/coordinates remain accessible.

### Verification

Verify known markers online/offline/without provider config and with two accounts.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **MAP-01** (replace with actual issue link on publication).
- Blocked by **REC-01** (replace with actual issue link on publication).

### Likely touch points

MapScreen; MapController; marker tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:MAP-02 -->

---

## MAP-03: Show suitability and photo-aware marker callouts

### Outcome

Show suitability and photo-aware marker callouts.

### Current evidence

At baseline `7d8cb81`: No marker callout presentation exists. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-06; AT-06.

**Phase:** M3 · **Priority:** P1 · **Suggested owner:** San Gil

**Refines previous draft:** MAP-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Show correct species/score/class/photo availability and detail action for each marker.
- [ ] Use text alongside color; all-unsuitable records are not presented as positive recommendations.

### Verification

Compare seeded results against callouts including missing-photo/all-zero cases.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **MAP-02** (replace with actual issue link on publication).
- Blocked by **REC-02** (replace with actual issue link on publication).

### Likely touch points

SurveyPin/callout; marker state tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:MAP-03 -->

---

## MAP-04: Download a bounded offline region with progress

### Outcome

Download a bounded offline region with progress.

### Current evidence

At baseline `7d8cb81`: Offline tiles require explicit preparation, not incidental cache assumptions. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-06; TC-012.

**Phase:** M3 · **Priority:** P1 · **Suggested owner:** San Gil

**Refines previous draft:** MAP-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Let users choose a supported bounded region and see storage estimate, progress and provider attribution.
- [ ] Handle unreachable provider, insufficient storage and cancellation according to approved provider contract.

### Verification

Prepare/interupt/cancel a permitted region and verify completed coverage after restart offline.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **MAP-01** (replace with actual issue link on publication).
- Blocked by **MAP-02** (replace with actual issue link on publication).

### Likely touch points

tile preparation service; download UI; integration tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:MAP-04 -->

---

## MAP-05: Inspect, resume and remove cached map regions

### Outcome

Inspect, resume and remove cached map regions.

### Current evidence

At baseline `7d8cb81`: Cache lifecycle controls are absent. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-06; NFR-06.

**Phase:** M3 · **Priority:** P1 · **Suggested owner:** San Gil

**Refines previous draft:** MAP-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Show downloaded coverage/state/size and implement supported retry/resume and deletion.
- [ ] Deleting map cache preserves surveys/photos; uncached areas have a clear basemap-unavailable state.

### Verification

Test interrupted download recovery, remove cache then relaunch offline and inspect survey counts.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **MAP-04** (replace with actual issue link on publication).

### Likely touch points

cache registry; map settings; integration tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:MAP-05 -->

---

## EXP-01: Serialize owned survey selections to GeoJSON

### Outcome

Serialize owned survey selections to GeoJSON.

### Current evidence

At baseline `7d8cb81`: No GeoJSON serializer exists. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-07; TC-013.

**Phase:** M3 · **Priority:** P1 · **Suggested owner:** Busque

**Refines previous draft:** EXP-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Build RFC7946 Point FeatureCollection in longitude/latitude order for selected owned IDs.
- [ ] Include agreed readings/parameters/results/provenance; exclude credentials/private photo paths and reject empty/foreign selections.

### Verification

Validate known three-point fixtures, Unicode/special characters and ownership; import in QGIS.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **DATA-05** (replace with actual issue link on publication).
- Blocked by **REC-02** (replace with actual issue link on publication).

### Likely touch points

GeoJsonSerializer; export selection query; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:EXP-01 -->

---

## EXP-02: Write GeoJSON files and integrate native sharing

### Outcome

Write GeoJSON files and integrate native sharing.

### Current evidence

At baseline `7d8cb81`: File/share dependencies exist but export is not implemented. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-07; AT-07.

**Phase:** M3 · **Priority:** P1 · **Suggested owner:** Busque + San Gil

**Refines previous draft:** EXP-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Save named .geojson files offline and expose platform sharing with location/notes disclosure.
- [ ] Handle full disk/write failure/cancelled sharing without deleting original records; describe export as interchange, not full backup.

### Verification

Export/import three real records and test no selection, failure and share cancellation.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **EXP-01** (replace with actual issue link on publication).

### Likely touch points

ExportController; export/share UI; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:EXP-02 -->

---

## CLOUD-01: Deploy versioned backup schema with approved revisions

### Outcome

Deploy versioned backup schema with approved revisions.

### Current evidence

At baseline `7d8cb81`: Client helpers exist but no committed server schema/migrations are present. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-09; §7.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay

**Refines previous draft:** CLOUD-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Create reviewed owner/revision/provenance/tombstone structures with required constraints.
- [ ] Schema excludes images and device-local photo paths; restores can represent missing photos.

### Verification

Apply migrations to a test project and validate valid/malformed backup payloads.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **POL-04** (replace with actual issue link on publication).
- Blocked by **POL-05** (replace with actual issue link on publication).
- Blocked by **POL-03** (replace with actual issue link on publication).

### Likely touch points

supabase/migrations; backup payload validator; schema tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:CLOUD-01 -->

---

## CLOUD-02: Enforce owner RLS for every backup operation

### Outcome

Enforce owner RLS for every backup operation.

### Current evidence

At baseline `7d8cb81`: A client comment claiming RLS does not implement backend policies. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §10; AT-09.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay

**Refines previous draft:** CLOUD-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Enable policies enforcing trusted user ownership for SELECT/INSERT/UPDATE/DELETE including forged owner IDs.
- [ ] No service-role credential is included in mobile configuration or test fixtures.

### Verification

Directly attempt each operation as owner, different user and anonymous client.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **CLOUD-01** (replace with actual issue link on publication).

### Likely touch points

supabase/rls_policies.sql; direct API security tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:CLOUD-02 -->

---

## CLOUD-03: Protect master profile edits with admin-only policies

### Outcome

Protect master profile edits with admin-only policies.

### Current evidence

At baseline `7d8cb81`: No server-side master-profile policy evidence exists. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-08; TC-014.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay

**Refines previous draft:** CLOUD-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Authenticated field users can read profiles but only trusted administrator claims permit mutations.
- [ ] Master profile rows include reviewed complete curves, sources and monotonically managed versions.

### Verification

Directly test field-user/anonymous/admin read and mutation cases.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **CLOUD-01** (replace with actual issue link on publication).
- Blocked by **DATA-04** (replace with actual issue link on publication).

### Likely touch points

cloud profile schema/seeds; profile RLS; security tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:CLOUD-03 -->

---

## PROF-02: Validate downloaded profile versions before acceptance

### Outcome

Validate downloaded profile versions before acceptance.

### Current evidence

At baseline `7d8cb81`: Cloud profile helper does not prove complete schema/version validation. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-08; AT-08.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay

**Refines previous draft:** PROF-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Fetch only online/authenticated and validate complete numeric curve/source/version data.
- [ ] Older/malformed/incomplete payloads produce a recoverable error without changing local profiles.

### Verification

Test higher/equal/lower versions, malformed numbers and partial responses.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **CLOUD-03** (replace with actual issue link on publication).
- Blocked by **DATA-04** (replace with actual issue link on publication).

### Likely touch points

profile update fetcher; payload validator; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:PROF-02 -->

---

## PROF-03: Apply profile updates atomically while preserving history

### Outcome

Apply profile updates atomically while preserving history.

### Current evidence

At baseline `7d8cb81`: Live-profile replacement can otherwise alter or delete historical interpretations. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-08; D-10.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay + Busque

**Refines previous draft:** PROF-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Commit the approved profile set/version update atomically and expose update status.
- [ ] Interrupted update keeps last-known-good data; existing survey results retain original snapshots/versions.

### Verification

Force mid-update failure and read an old survey before/after a valid update.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **PROF-02** (replace with actual issue link on publication).
- Blocked by **DATA-03** (replace with actual issue link on publication).
- Blocked by **PROF-01** (replace with actual issue link on publication).

### Likely touch points

SpeciesRepository version transaction; update status UI; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:PROF-03 -->

---

## SYNC-01: Add explicit backup consent and queue status

### Outcome

Add explicit backup consent and queue status.

### Current evidence

At baseline `7d8cb81`: SettingsScreen is missing and capture currently implies automatic sync without opt-in. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-09; §10.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay + San Gil

**Refines previous draft:** SYNC-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Backup defaults off; manual backup and explicit automatic enablement have clear records-only/photo-excluded messaging.
- [ ] Display pending/syncing/synced/retry and last-success state without exposing another account's queue.

### Verification

Test consent decline/enable/restart/account switch with no unintended requests.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **POL-06** (replace with actual issue link on publication).
- Blocked by **CLOUD-02** (replace with actual issue link on publication).
- Blocked by **SET-05** (replace with actual issue link on publication).

### Likely touch points

SettingsScreen; account-scoped backup preferences; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:SYNC-01 -->

---

## SYNC-02: Upload bounded record batches idempotently

### Outcome

Upload bounded record batches idempotently.

### Current evidence

At baseline `7d8cb81`: Current helpers do not implement full batched version-safe backup. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-09; TC-015.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay + Busque

**Refines previous draft:** SYNC-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Upload only current-owner pending records in batches of50 with stable UUID/revision and no photos/local paths.
- [ ] Repeated identical uploads create no duplicate records or recommendations.

### Verification

Upload3 then retry; test51 records/batch boundary, wrong owner and payload exclusion.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SYNC-01** (replace with actual issue link on publication).
- Blocked by **DATA-06** (replace with actual issue link on publication).
- Blocked by **CLOUD-02** (replace with actual issue link on publication).

### Likely touch points

SyncService uploader; outbox payload mapping; integration tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:SYNC-02 -->

---

## SYNC-03: Acknowledge only the revision actually uploaded

### Outcome

Acknowledge only the revision actually uploaded.

### Current evidence

At baseline `7d8cb81`: markSurveySynced currently updates by survey ID without proving owner/revision identity. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-09; AT-10.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay + Busque

**Refines previous draft:** SYNC-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Server acknowledgment clears pending state only when the same owner/revision remains current.
- [ ] Edits during upload and partial-batch acknowledgment retain retryable pending work.

### Verification

Pause upload, edit notes/switch account, acknowledge old result and inspect local state.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SYNC-02** (replace with actual issue link on publication).
- Blocked by **POL-04** (replace with actual issue link on publication).

### Likely touch points

revision acknowledgment; owner-scoped mark-synced query; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:SYNC-03 -->

---

## SYNC-04: Handle transient failures and refresh auth once

### Outcome

Handle transient failures and refresh auth once.

### Current evidence

At baseline `7d8cb81`: Connectivity and auth failures need explicit bounded behavior. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-09; §9.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay

**Refines previous draft:** SYNC-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Apply approved5s/30s/2m backoff with capped attempts; detect actual request failure instead of trusting connectivity alone.
- [ ] Refresh once on expired authorization; failed refresh requests login and preserves local work; logout cancels old-account retries.

### Verification

Use fake time and test backend faults for unreachable server, rate limits,401 and app/account lifecycle.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SYNC-02** (replace with actual issue link on publication).
- Blocked by **AUTH-05** (replace with actual issue link on publication).

### Likely touch points

sync retry policy; lifecycle cancellation; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:SYNC-04 -->

---

## SYNC-05: Validate and merge restored records without duplicate results

### Outcome

Validate and merge restored records without duplicate results.

### Current evidence

At baseline `7d8cb81`: Restore must operate on agreed revisions and original stored recommendations. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-09; §5.5.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay + Busque

**Refines previous draft:** SYNC-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Explicit Restore accepts only validated owned records and merges by UUID/revision without silent overwrite of newer local work.
- [ ] Restore original scores/provenance with photo-unavailable state rather than recalculating.

### Verification

Restore twice on clean and populated installs; test malformed/partial/newer-local cases.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SYNC-03** (replace with actual issue link on publication).
- Blocked by **REC-02** (replace with actual issue link on publication).

### Likely touch points

restore service; merge transaction; restore UI; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:SYNC-05 -->

---

## SYNC-06: Propagate offline deletions and prevent restore resurrection

### Outcome

Propagate offline deletions and prevent restore resurrection.

### Current evidence

At baseline `7d8cb81`: Offline visible deletion alone leaves cloud backups restorable. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-09; AT-10.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay + Busque

**Refines previous draft:** SYNC-03. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Replay durable owner-scoped deletion intents until acknowledgment under the reviewed retention policy.
- [ ] Concurrent delete/edit, retries and restore follow the specified precedence; deleted records do not reappear.

### Verification

Run offline delete→restart→reconnect→restore plus skewed-clock two-device cases.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **REC-04** (replace with actual issue link on publication).
- Blocked by **SYNC-05** (replace with actual issue link on publication).
- Blocked by **POL-05** (replace with actual issue link on publication).

### Likely touch points

tombstone uploader/reconciler; acknowledgment store; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:SYNC-06 -->

---

## PRIV-01: Show approved collection/limitations and privacy information

### Outcome

Show approved collection/limitations and privacy information.

### Current evidence

At baseline `7d8cb81`: No implemented first-use privacy/limitations flow is connected to the entry point. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §8; §10.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** San Gil + Cuasay

**Refines previous draft:** PRIV-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Explain email/GPS/photos/notes collection, optical/model limitations and cloud photo exclusion in approved copy.
- [ ] Declining optional backup leaves local assessment usable; privacy information remains accessible.

### Verification

Review content with team and test first-use/returning/offline navigation.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **POL-06** (replace with actual issue link on publication).
- Blocked by **SET-05** (replace with actual issue link on publication).

### Likely touch points

onboarding/About/privacy views; consent state tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:PRIV-01 -->

---

## PRIV-02: Clear cloud backups with explicit re-upload behavior

### Outcome

Clear cloud backups with explicit re-upload behavior.

### Current evidence

At baseline `7d8cb81`: Cloud-clear behavior must not silently re-upload retained local records. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — F-09; §10.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay + San Gil

**Refines previous draft:** PRIV-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Explain/confirm whether local data remains and what happens to backup enablement/queues.
- [ ] Confirm success only after backend acknowledgment; offline/partial failure remains explicit and recoverable.

### Verification

Clear backups with retained local data, reconnect/retry and verify the approved no-surprise re-upload policy.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **POL-06** (replace with actual issue link on publication).
- Blocked by **SYNC-06** (replace with actual issue link on publication).

### Likely touch points

SettingsScreen destructive cloud-clear flow; service; tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:PRIV-02 -->

---

## PRIV-03: Provide account-deletion request and local-data controls

### Outcome

Provide account-deletion request and local-data controls.

### Current evidence

At baseline `7d8cb81`: No operational account-deletion route exists in current source. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §10; D-08.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay + San Gil

**Refines previous draft:** PRIV-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Expose the approved working deletion-request route and explain retention, photos and irreversible effects.
- [ ] Local-data clearing and logout respect owner boundaries; do not claim remote deletion completed before verified confirmation.

### Verification

Exercise the request route and local clear with two accounts and network failures.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **PRIV-02** (replace with actual issue link on publication).
- Blocked by **AUTH-06** (replace with actual issue link on publication).

### Likely touch points

account lifecycle settings; request route; retention/help copy

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:PRIV-03 -->

---

## UX-01: Apply approved Linaw navigation and reusable field controls

### Outcome

Apply approved Linaw navigation and reusable field controls.

### Current evidence

At baseline `7d8cb81`: Scaffold uses hardcoded colors and four tabs while design/PRD define five destinations. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §8; docs/DESIGN_SYSTEM.md.

**Phase:** M3 · **Priority:** P1 · **Suggested owner:** San Gil

**Refines previous draft:** FLOW-01 / REC-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Reconcile Capture/Map/History/Species/Settings labels and shared controls with the approved design system.
- [ ] Use consistent offline/busy/error/save-status wording without implying unfinished features are available.

### Verification

Review actual rendered navigation/controls against design references on both platforms.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SET-05** (replace with actual issue link on publication).
- Blocked by **FLOW-04** (replace with actual issue link on publication).
- Blocked by **REC-01** (replace with actual issue link on publication).
- Blocked by **PROF-01** (replace with actual issue link on publication).

### Likely touch points

navigation labels/theme; shared field/status components

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:UX-01 -->

---

## UX-02: Verify accessibility of the core field workflow

### Outcome

Verify accessibility of the core field workflow.

### Current evidence

At baseline `7d8cb81`: No screen-reader/font-scaling/color-independent verification is recorded. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §8; NFR-08.

**Phase:** M5 · **Priority:** P1 · **Suggested owner:** San Gil

**Refines previous draft:** QA-01 / QA-03. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Main journey controls have accessible names/order and remain usable with text scaling and platform touch targets.
- [ ] Suitability/status is conveyed with words as well as color; permission/error/retry flows are screen-reader reachable.

### Verification

Run TalkBack/VoiceOver and font-scaling checks on actual devices; record failures/fixes.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **UX-01** (replace with actual issue link on publication).
- Blocked by **FLOW-04** (replace with actual issue link on publication).
- Blocked by **MAP-03** (replace with actual issue link on publication).

### Likely touch points

accessibility fixes in affected views; evidence checklist

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:UX-02 -->

---

## QA-01: Verify the offline capture-to-saved-result checkpoint

### Outcome

Verify the offline capture-to-saved-result checkpoint.

### Current evidence

At baseline `7d8cb81`: No native end-to-end evidence establishes the current scaffold as a working assessment product. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — TC-001–TC-010; AT-01–AT-05.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Team

**Refines previous draft:** QA-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Complete normal/rejected journeys after restart in airplane mode on named Android/iOS devices.
- [ ] Record GPS/glare/input/write failure and two-account outcomes with commit/setup/expected/actual results.

### Verification

Execute scripted physical-device runs and link any remaining defects; do not infer field accuracy from this checkpoint.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SET-06** (replace with actual issue link on publication).
- Blocked by **SET-07** (replace with actual issue link on publication).
- Blocked by **SET-08** (replace with actual issue link on publication).
- Blocked by **FLOW-04** (replace with actual issue link on publication).
- Blocked by **AUTH-06** (replace with actual issue link on publication).
- Blocked by **REC-02** (replace with actual issue link on publication).
- Blocked by **REC-03** (replace with actual issue link on publication).
- Blocked by **REC-04** (replace with actual issue link on publication).

### Likely touch points

docs/test-evidence/core-offline.md

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:QA-01 -->

---

## QA-02: Measure FU accuracy against the frozen reference protocol

### Outcome

Measure FU accuracy against the frozen reference protocol.

### Current evidence

At baseline `7d8cb81`: Accuracy is a target, not an established property of the implementation. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — NFR-03; TC-006.

**Phase:** M5 · **Priority:** P1 · **Suggested owner:** Cuasay + Busque

**Refines previous draft:** QA-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Evaluate the predeclared dataset across named devices/lighting with all failures retained.
- [ ] Report FU±1 agreement and require≥80% before target acceptance; distinguish from turbidity/biological validation.

### Verification

Publish raw labels/outputs/versions, counts and reproducible guided capture steps.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **MOD-02** (replace with actual issue link on publication).
- Blocked by **OPT-04** (replace with actual issue link on publication).

### Likely touch points

docs/test-evidence/optical-accuracy.md; raw result registry

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:QA-02 -->

---

## QA-03: Measure processing time, record-volume and storage behavior

### Outcome

Measure processing time, record-volume and storage behavior.

### Current evidence

At baseline `7d8cb81`: Proposed p95/volume targets and low-storage behavior need reviewed measurement. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — NFR-02,NFR-06; D-09.

**Phase:** M5 · **Priority:** P1 · **Suggested owner:** Busque + Cuasay

**Refines previous draft:** QA-02. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Approve device/record count/measurement boundaries first; measure≥20 runs and report p95 target≤3s excluding GPS/manual entry.
- [ ] Measure list/map/export at agreed volume and low-storage failures without silent data deletion.

### Verification

Publish device/build/image sizes/raw timings and storage-failure observations; do not lower failed targets silently.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **FLOW-04** (replace with actual issue link on publication).
- Blocked by **REC-03** (replace with actual issue link on publication).
- Blocked by **MAP-05** (replace with actual issue link on publication).
- Blocked by **EXP-02** (replace with actual issue link on publication).

### Likely touch points

performance protocol/harness; docs/test-evidence/performance.md

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:QA-03 -->

---

## QA-04: Verify cross-account and admin authorization boundaries

### Outcome

Verify cross-account and admin authorization boundaries.

### Current evidence

At baseline `7d8cb81`: Profile-write denial alone does not prove survey privacy. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — AT-01,AT-09; TC-014.

**Phase:** M5 · **Priority:** P1 · **Suggested owner:** Cuasay + Busque

**Refines previous draft:** QA-03. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Execute local detail/update/export/sync and backend SELECT/INSERT/UPDATE/DELETE negative tests across accounts.
- [ ] Verify field-user profile mutation denial, trusted admin positive control, redacted diagnostics and logout isolation.

### Verification

Use two field accounts/admin/anonymous clients; record actual server responses and DB state.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **CLOUD-03** (replace with actual issue link on publication).
- Blocked by **DATA-05** (replace with actual issue link on publication).
- Blocked by **SYNC-06** (replace with actual issue link on publication).
- Blocked by **PRIV-03** (replace with actual issue link on publication).

### Likely touch points

docs/test-evidence/security.md; direct API/local isolation tests

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:QA-04 -->

---

## QA-05: Verify GIS, profile-update and cloud-recovery scenarios

### Outcome

Verify GIS, profile-update and cloud-recovery scenarios.

### Current evidence

At baseline `7d8cb81`: GIS/import/restore/retry behavior has no recorded system evidence. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — TC-011–TC-015; AT-06–AT-10.

**Phase:** M5 · **Priority:** P1 · **Suggested owner:** Team

**Refines previous draft:** QA-03. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Verify known map coordinates, prepared offline area and QGIS import on named platforms.
- [ ] Execute partial uploads/restores, old profile history, missing photos, concurrent edits/deletes and clear-cloud retry scenarios.

### Verification

Run the reviewed scenario matrix on test devices/backend and link failures as defects.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **MAP-05** (replace with actual issue link on publication).
- Blocked by **EXP-02** (replace with actual issue link on publication).
- Blocked by **PROF-03** (replace with actual issue link on publication).
- Blocked by **SYNC-06** (replace with actual issue link on publication).
- Blocked by **PRIV-02** (replace with actual issue link on publication).

### Likely touch points

docs/test-evidence/gis-cloud.md

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:QA-05 -->

---

## REL-01: Produce signed Android tester artifact and install guide

### Outcome

Produce signed Android tester artifact and install guide.

### Current evidence

At baseline `7d8cb81`: Only debug/scaffold configuration is present. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §12.3.

**Phase:** M5 · **Priority:** P1 · **Suggested owner:** Team

**Refines previous draft:** REL-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Build a signed tester APK using keys kept outside repository and document exact supported OS/setup.
- [ ] Fresh-install/upgrade smoke tests preserve expected local data and point to the correct test backend.

### Verification

Install on physical Android, record artifact hash/build commit and startup/local-flow results.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SET-07** (replace with actual issue link on publication).
- Blocked by **QA-01** (replace with actual issue link on publication).

### Likely touch points

Android release configuration; docs/install-android.md; artifact link

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:REL-01 -->

---

## REL-02: Produce an iOS tester build with verified device installation

### Outcome

Produce an iOS tester build with verified device installation.

### Current evidence

At baseline `7d8cb81`: No iOS tester distribution evidence exists. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §12.3.

**Phase:** M5 · **Priority:** P1 · **Suggested owner:** Team

**Refines previous draft:** REL-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Archive/distribute through the agreed valid signing route without committed private keys.
- [ ] Install on a physical iPhone and document supported OS, account/access steps and app-data behavior.

### Verification

Record archive/install evidence, device/build identifiers and basic offline-flow smoke results.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **SET-08** (replace with actual issue link on publication).
- Blocked by **QA-01** (replace with actual issue link on publication).

### Likely touch points

iOS signing/distribution notes; docs/install-ios.md; artifact link

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:REL-02 -->

---

## REL-03: Document and test data-preserving recovery and rollback

### Outcome

Document and test data-preserving recovery and rollback.

### Current evidence

At baseline `7d8cb81`: Uninstall-based downgrade cannot be described as preserving local survey photos/data. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §12.3; NFR-04.

**Phase:** M5 · **Priority:** P1 · **Suggested owner:** Busque + Cuasay

**Refines previous draft:** REL-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Define tested recovery for failed migration/build and device reinstall with explicit unsynced/photo limitations.
- [ ] Document signed-build/version constraints and restore verification without silent local reset.

### Verification

Rehearse upgrade failure/recovery and photo-less cloud restore on test data.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **REL-01** (replace with actual issue link on publication).
- Blocked by **REL-02** (replace with actual issue link on publication).
- Blocked by **SYNC-06** (replace with actual issue link on publication).

### Likely touch points

docs/recovery.md; migration/recovery fixtures

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:REL-03 -->

---

## REL-04: Reconcile PRD, final report and release evidence

### Outcome

Reconcile PRD, final report and release evidence.

### Current evidence

At baseline `7d8cb81`: PRD still describes the scaffold as uncommitted and several labels/stack choices differ from code. These are source observations, not executed runtime failures.

### Scope and traceability

[PRD](https://github.com/hubertsangil/project_isda/blob/7d8cb81/PRD.md) — §12.3; §16.

**Phase:** M5 · **Priority:** P1 · **Suggested owner:** Team; San Gil compiles

**Refines previous draft:** REL-01. These are local draft IDs, not existing GitHub issue numbers. Use existing matching issues when publishing; do not create duplicate parent work.

### Acceptance criteria

- [ ] Reconcile approved platform/map/model/naming choices and mark planned/implemented/verified separately.
- [ ] Index TC-001–TC-016/AT-01–AT-10 evidence, resolve critical/high defects and record course demo/team release review.

### Verification

Audit all nine feature criteria and unresolved decisions against actual artifacts and device results.

Run focused checks using verified project scripts and attach actual results. Proposed model/policy choices still require review; passing AI-generated tests alone does not validate science or native behavior.

### Dependencies

- Blocked by **QA-02** (replace with actual issue link on publication).
- Blocked by **QA-03** (replace with actual issue link on publication).
- Blocked by **QA-04** (replace with actual issue link on publication).
- Blocked by **QA-05** (replace with actual issue link on publication).
- Blocked by **UX-02** (replace with actual issue link on publication).
- Blocked by **REL-03** (replace with actual issue link on publication).

### Likely touch points

PRD.md; evidence index; final-report updates; release checklist

Target one focused session and roughly 1–5 source/test files. Device evidence may require external access. Split further if scope grows; do not add unrelated implementation or lower acceptance criteria.

<!-- linaw-fine-task:REL-04 -->
