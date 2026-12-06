# Project Linaw — Prepared GitHub issue backlog

Status: **Superseded.** The live backlog is the 17 coarse issues #84–#100 (see [coarse-backlog.json](coarse-backlog.json) and [coarsen_backlog.py](coarsen_backlog.py)). The fine-grained #1–#83 are closed.

**December 6 update:** use [issue-backlog.md](issue-backlog.md) and its structured manifest for the current 83-task refinement against the committed application scaffold. The 35 broad drafts below are retained as parent/context references; do not publish both backlogs. GitHub publication remains blocked and no real issue numbers are claimed.

Repository: https://github.com/hubertsangil/project_isda

Source: [PRD.md](../PRD.md), version 0.1. GitHub Issues is the requested task tracker. This file stages publication; it is not a separate completion tracker. After publication, update the index and [plan.md](plan.md) with real issue links.

## Publication blockers and rules

The GitHub connector returns 404 for repository access, GitHub CLI is unavailable, and automatic approval review rejected extracting stored Git credentials for API use. Restore the supported connector's repository access or explicitly authenticate GitHub CLI. Do not bypass the credential rejection.

Before publication, inspect existing open/closed issues and reuse matching tasks. Publish in dependency order, recording every returned number/URL immediately, and replace stable dependency IDs with GitHub links. Stable markers in each issue body allow safe duplicate detection on retry.

Suggested owners are PRD member names, not verified GitHub assignees. M0–M5/P0–P1 are body metadata, not existing labels or milestones. P1 is required for full version 1. No deadline, scientific model or unresolved policy is approved by preparing these issues.

## Index

| ID | Proposed issue title | Phase | Priority | Suggested owner | Depends on |
| --- | --- | --- | --- | --- | --- |
| DEC-01 | [M0] Confirm platform, dependency and device feasibility | M0 | P0 | Team | None |
| DEC-02 | [M0][F-03] Specify the licensed optical algorithm and reference protocol | M0 | P0 | Cuasay | None |
| DEC-03 | [M0][F-04] Approve numeric suitability curves for all five species | M0 | P0 | Busque + Cuasay | DEC-02 |
| DEC-04 | [M0][F-01] Define offline identity, defaults and privacy lifecycle | M0 | P0 | Cuasay + Busque; San Gil for UX | None |
| DEC-05 | [M0][F-06] Select a permitted offline-map provider and cache budget | M0 | P1 | San Gil | DEC-01 |
| DEC-06 | [M0][F-09] Specify revision, conflict, restore and deletion rules | M0 | P1 | Cuasay + Busque | DEC-03, DEC-04 |
| APP-01 | [M1] Scaffold a runnable typed Android/iOS application | M1 | P0 | Team; San Gil for navigation | DEC-01 |
| APP-02 | [M1] Add pull-request checks and evidence conventions | M1 | P0 | Cuasay | APP-01 |
| DATA-01 | [M1][F-05] Initialize SQLite with non-destructive migrations | M1 | P0 | Busque | APP-01, DEC-03, DEC-04, DEC-06 |
| AUTH-01 | [M1][F-01] Implement online login and secure session persistence | M1 | P0 | Cuasay | APP-01, DEC-04 |
| AUTH-02 | [M1][F-01] Complete sign-up, confirmation and password recovery | M1 | P0 | Cuasay; San Gil for screens | AUTH-01 |
| AUTH-03 | [M1][F-01] Enforce account-scoped access and offline logout | M1 | P0 | Cuasay + Busque | AUTH-01, DATA-01, DEC-04 |
| CAP-01 | [M2][F-02] Capture guided photos with a precise GPS fix | M2 | P0 | San Gil; Cuasay for device adapters | APP-01 |
| CAP-02 | [M2][F-02] Manage temporary and committed photo files safely | M2 | P0 | San Gil + Busque | CAP-01 |
| OPT-01 | [M2][F-03] Implement ROI extraction and optical quality rejection | M2 | P0 | Cuasay | APP-01, DEC-02 |
| OPT-02 | [M2][F-03] Calculate versioned FU and relative turbidity on-device | M2 | P0 | Cuasay | OPT-01, DEC-02 |
| PROF-01 | [M2][F-08] Expose validated offline species profiles | M2 | P0 | Cuasay; Busque for repository | DATA-01, DEC-03 |
| HSI-01 | [M2][F-04] Compute reproducible SI scores and ranked HSI results | M2 | P0 | Busque | PROF-01, DEC-03 |
| DATA-02 | [M2][F-05] Save a complete assessment atomically | M2 | P0 | Busque | DATA-01, AUTH-03, HSI-01 |
| FLOW-01 | [M2][F-02–F-05] Complete the offline assessment-to-results journey | M2 | P0 | San Gil + Busque + Cuasay | AUTH-03, CAP-02, OPT-02, HSI-01, DATA-02, DEC-04 |
| REC-01 | [M3][F-05] Browse saved surveys with notes and missing-photo states | M3 | P0 | Busque + San Gil | DATA-02, AUTH-03 |
| REC-02 | [M3][F-05] Delete local surveys without losing sync intent | M3 | P0 | Busque + San Gil | REC-01, CAP-02, DEC-06 |
| MAP-01 | [M3][F-06] Display owned survey markers and informative callouts | M3 | P1 | San Gil | REC-01, DEC-01 |
| MAP-02 | [M3][F-06] Prepare and manage bounded offline map regions | M3 | P1 | San Gil | MAP-01, DEC-05 |
| EXP-01 | [M3][F-07] Export selected surveys as GeoJSON and share offline | M3 | P1 | Busque; San Gil for selection UI | REC-01, AUTH-03 |
| CLOUD-01 | [M4][F-08/F-09] Deploy cloud schema and verify server access policies | M4 | P1 | Cuasay | DEC-06, DEC-03, AUTH-01 |
| PROF-02 | [M4][F-08] Apply validated newer profile updates atomically | M4 | P1 | Cuasay | PROF-01, CLOUD-01 |
| SYNC-01 | [M4][F-09] Back up opted-in survey revisions idempotently | M4 | P1 | Cuasay + Busque | CLOUD-01, DATA-02, DEC-06, AUTH-03 |
| SYNC-02 | [M4][F-09] Restore owned records without photos or silent overwrites | M4 | P1 | Cuasay + Busque | SYNC-01, REC-01, DEC-06 |
| SYNC-03 | [M4][F-09] Propagate deletion intents and reconcile retry conflicts | M4 | P1 | Cuasay + Busque | SYNC-01, SYNC-02, REC-02 |
| PRIV-01 | [M4] Implement privacy, backup-clear and account-deletion controls | M4 | P1 | Cuasay + San Gil; team review | DEC-04, SYNC-03 |
| QA-01 | [M2 checkpoint] Prove the complete offline assessment slice | M2 | P0 | Team; San Gil records demonstration | APP-02, FLOW-01, REC-01, REC-02 |
| QA-02 | [M5] Measure optical accuracy and assessment performance | M5 | P1 | Cuasay + Busque; San Gil device execution | FLOW-01, DEC-02, DEC-03 |
| QA-03 | [M5] Verify GIS, cloud security and recovery end to end | M5 | P1 | Team; Cuasay leads security | MAP-02, EXP-01, PROF-02, SYNC-03, PRIV-01, APP-02 |
| REL-01 | [M5] Prepare signed tester builds and accurate release documentation | M5 | P1 | Team; San Gil compiles docs | QA-01, QA-02, QA-03 |

## DEC-01: [M0] Confirm platform, dependency and device feasibility

### Outcome

Establish a compatible Android/iOS baseline before generating the application scaffold.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §11.2; D-03, D-09, D-11.

**Phase:** M0 · **Priority:** P0 · **Suggested owner:** Team

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Record selected framework/native-library versions, OS minimums, licenses and official documentation sources; do not assume the report's old version set is compatible.
- [ ] Confirm Android device and macOS/Xcode/iPhone access, a release deadline and available accounts/costs.
- [ ] Document a native feasibility-build protocol covering camera pixels, SQLite, secure storage and map tiles; record executed evidence or explicit blockers.

### Verification

Review the compatibility matrix and device/tool access with all three members. Run the protocol in APP-01 before closing native feasibility.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

None. This can start before dependent implementation slices.

### Likely touch points and scope

docs/feasibility.md; docs/decisions/

**Scope:** Decision / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:DEC-01 -->

---

## DEC-02: [M0][F-03] Specify the licensed optical algorithm and reference protocol

### Outcome

Resolve the optical model rather than asking implementation to invent an FU/turbidity formula.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-03; D-02.

**Phase:** M0 · **Priority:** P0 · **Suggested owner:** Cuasay

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Identify a redistributable upstream implementation/license or document an original implementation of published equations and required attribution.
- [ ] Specify sRGB conversion, hue units/convention, FU mapping, glare/shadow thresholds, ROI orientation/mapping and minimum usable pixels.
- [ ] Specify the relative-turbidity formula and its limitations; freeze versioned reference fixtures and an accuracy protocol before implementation.

### Verification

Review equations and fixture expected values against cited primary sources; list unsupported assumptions and avoid claiming calibrated NTU.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

None. This can start before dependent implementation slices.

### Likely touch points and scope

docs/optical-model.md; docs/field-protocol.md; reference-fixture metadata

**Scope:** Decision / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:DEC-02 -->

---

## DEC-03: [M0][F-04] Approve numeric suitability curves for all five species

### Outcome

Define a reproducible four-parameter model before accepting recommendations.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-04; §7; D-01, D-10.

**Phase:** M0 · **Priority:** P0 · **Suggested owner:** Busque + Cuasay

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Provide cited numeric temperature, salinity, FU and relative-turbidity suitability curves for each of the five species, including endpoint and degenerate-range behavior.
- [ ] Document geometric-mean assumptions and the potential double weighting of FU-derived turbidity; specify score classes, ties and all-unsuitable behavior.
- [ ] Approve model/profile version and snapshot format; document any unresolved scientific limitation without inventing missing coefficients.

### Verification

Independently calculate boundary and freshwater/brackish expected scores and review the fixtures before using them in engine tests.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by DEC-02 (issue link to be populated on publication).

### Likely touch points and scope

docs/hsi-model.md; docs/species-sources.md; reference-score fixtures

**Scope:** Decision / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:DEC-03 -->

---

## DEC-04: [M0][F-01] Define offline identity, defaults and privacy lifecycle

### Outcome

Resolve shared-device access, explicit defaults and data-deletion expectations before implementing account/data boundaries.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §5; §10; D-05, D-07, D-08.

**Phase:** M0 · **Priority:** P0 · **Suggested owner:** Cuasay + Busque; San Gil for UX

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Specify prior-session offline access, explicit offline logout, revoked-token reconnect behavior and ownership of retained local data.
- [ ] Confirm whether 28 °C / 0 ppt defaults are offered; require visible confirmation and record assumed/measured provenance.
- [ ] Draft privacy/backup consent and local/cloud/account-deletion semantics, retention and request route; no claim of legal compliance based on draft text.

### Verification

Walk through two-account, lost-connectivity, logout, cloud-clear and account-deletion scenarios with the team.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

None. This can start before dependent implementation slices.

### Likely touch points and scope

docs/account-lifecycle.md; docs/privacy-copy.md; parameter-input contract

**Scope:** Decision / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:DEC-04 -->

---

## DEC-05: [M0][F-06] Select a permitted offline-map provider and cache budget

### Outcome

Prove that the map/tile approach can meet offline requirements legally and technically on both platforms.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-06; D-04.

**Phase:** M0 · **Priority:** P1 · **Suggested owner:** San Gil

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Record provider terms permitting the intended preparation/download, attribution requirements, API configuration and expected costs.
- [ ] Define supported cache regions/zoom levels, storage budget, cancellation/resume/removal behavior and missing-tile UX.
- [ ] Produce an Android/iOS proof-of-concept protocol; do not assume a tile overlay automatically supplies a downloader.

### Verification

Cache a small permitted area, restart in airplane mode and verify it on both platforms during MAP-02.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by DEC-01 (issue link to be populated on publication).

### Likely touch points and scope

docs/offline-maps.md; map adapter proof-of-concept

**Scope:** Decision / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:DEC-05 -->

---

## DEC-06: [M0][F-09] Specify revision, conflict, restore and deletion rules

### Outcome

Replace ambiguous last-write-wins wording with a deterministic contract implementable on client and server.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-09; D-06, D-10.

**Phase:** M0 · **Priority:** P1 · **Suggested owner:** Cuasay + Busque

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Specify revision identity, timestamp authority/clock skew, tie handling and concurrent-edit behavior; ordinary upsert/HTTP 409 is not a conflict policy.
- [ ] Specify tombstone retention, delete-vs-edit precedence, interrupted upload acknowledgment and account-scoped queues.
- [ ] Define restore merging, missing-photo representation, immutable historical recommendations and clear-cloud/re-upload consent.

### Verification

Approve a scenario table for two devices, skewed clocks, offline delete, retries and local edits during upload.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by DEC-03 (issue link to be populated on publication).
- Blocked by DEC-04 (issue link to be populated on publication).

### Likely touch points and scope

docs/sync-contract.md; proposed cloud/local schema migration notes

**Scope:** Decision / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:DEC-06 -->

---

## APP-01: [M1] Scaffold a runnable typed Android/iOS application

### Outcome

Create the minimum native application using the verified baseline, without building placeholder feature implementations.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §4; §11.2–11.4.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Team; San Gil for navigation

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Android and iOS launch with navigation containers and a shared typed domain/error foundation; no production secrets are committed.
- [ ] Provide working install/start/platform/typecheck/lint/test scripts and exact native setup instructions plus a lockfile.
- [ ] Execute the native feasibility checks from DEC-01, recording actual library/device results and resolving incompatibilities.

### Verification

Run clean installation, typecheck, lint, starter tests and Android/iOS builds; capture device/OS/build identifiers.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by DEC-01 (issue link to be populated on publication).

### Likely touch points and scope

package.json/lockfile; native bootstrap; src/app; setup documentation (scaffold exception to normal small task sizing)

**Scope:** Foundation / scaffold. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:APP-01 -->

---

## APP-02: [M1] Add pull-request checks and evidence conventions

### Outcome

Make subsequent AI-assisted changes verify reproducibly without relaxing checks.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §11.4; §12.1.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Cuasay

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Pull requests run typecheck, lint and meaningful automated tests with reproducible installation.
- [ ] Separate test configuration from production secrets; keep fixtures deterministic and failure logs redacted.
- [ ] Document native/field checks that CI cannot prove and an evidence template with commit, device, setup and expected/actual result.

### Verification

Open a test change demonstrating a deliberately failing check blocks success, then restore the passing state.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by APP-01 (issue link to be populated on publication).

### Likely touch points and scope

.github/workflows/ci.yml; test configuration; docs/test-evidence.md

**Scope:** Foundation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:APP-02 -->

---

## DATA-01: [M1][F-05] Initialize SQLite with non-destructive migrations

### Outcome

Introduce the versioned local schema and profile seeds with safe startup and migration failure behavior.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-05; §7; NFR-04.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Busque

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Create profile, survey, recommendation, metadata and agreed sync/provenance structures with owner, uniqueness, foreign-key and numeric constraints.
- [ ] Seed exactly five validated profiles idempotently; enable foreign keys and wrap migrations appropriately.
- [ ] Migration interruption/failure does not silently reset the database or discard existing surveys; expose recoverable error state.

### Verification

Test fresh creation, repeat startup, migration of populated data, invalid constraint writes and forced migration failure against real SQLite.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by APP-01 (issue link to be populated on publication).
- Blocked by DEC-03 (issue link to be populated on publication).
- Blocked by DEC-04 (issue link to be populated on publication).
- Blocked by DEC-06 (issue link to be populated on publication).

### Likely touch points and scope

src/data/db.ts; migrations; seed profiles; migration integration tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:DATA-01 -->

---

## AUTH-01: [M1][F-01] Implement online login and secure session persistence

### Outcome

Deliver the login-to-app flow with secure persistence and prior-session offline startup.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-01; TC-001–TC-003.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Cuasay

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Email/password login returns actionable validation/auth errors; session tokens use the selected Keychain/Keystore-backed adapter.
- [ ] A prior authenticated session restores offline; cloud requests require valid online authorization and refresh handling.
- [ ] No passwords/tokens appear in logs, plain files, exports or repository configuration.

### Verification

Run valid/invalid login and airplane-mode relaunch on both platforms; inspect storage adapter and redacted errors.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by APP-01 (issue link to be populated on publication).
- Blocked by DEC-04 (issue link to be populated on publication).

### Likely touch points and scope

AuthService; secure-storage adapter; login UI; auth tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:AUTH-01 -->

---

## AUTH-02: [M1][F-01] Complete sign-up, confirmation and password recovery

### Outcome

Complete account onboarding and recovery with actual mobile link handling.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-01; AT-01.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Cuasay; San Gil for screens

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Sign-up validates email and the agreed password/backend policy and handles email-confirmation-required state.
- [ ] Confirmation and password-reset links route to and complete the intended flow on Android/iOS.
- [ ] Invalid/expired links, offline requests and rate limits offer recovery without exposing credentials.

### Verification

Complete sign-up/confirmation/reset on a test project on both platforms and exercise invalid/expired-link paths.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by AUTH-01 (issue link to be populated on publication).

### Likely touch points and scope

auth onboarding screens; link routing; AuthService; tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:AUTH-02 -->

---

## AUTH-03: [M1][F-01] Enforce account-scoped access and offline logout

### Outcome

Ensure switching accounts on a shared phone cannot expose or upload another account's data.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-01; §10; AT-01.

**Phase:** M1 · **Priority:** P0 · **Suggested owner:** Cuasay + Busque

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] All repository entry points require the active owner; background operations cannot reuse another account's session or queue.
- [ ] Explicit logout locks local account access immediately, including offline, using the approved retention/revocation policy.
- [ ] Login as B after A cannot list/view/export/sync A's records; reauthentication as A restores only A's retained data.

### Verification

Execute two-account repository/UI tests, logout in airplane mode and revoked-session reconnect checks.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by AUTH-01 (issue link to be populated on publication).
- Blocked by DATA-01 (issue link to be populated on publication).
- Blocked by DEC-04 (issue link to be populated on publication).

### Likely touch points and scope

session/access policy; repository ownership boundary; logout UI; isolation tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:AUTH-03 -->

---

## CAP-01: [M2][F-02] Capture guided photos with a precise GPS fix

### Outcome

Deliver a real camera-to-geotagged-capture result, independent of recommendation or cloud services.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §5.2–5.3; §6 F-02; TC-004–TC-005.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** San Gil; Cuasay for device adapters

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Rear-camera capture shows reticle/daylight guidance and returns a readable JPEG with UTC time and coordinates/accuracy.
- [ ] Require nonnegative GPS accuracy ≤20 m with a 30-second acquisition timeout; never invent missing coordinates.
- [ ] Permission denial, inaccurate/no GPS, camera failure, cancellation and storage failure return actionable states without survey rows.

### Verification

Run TC-004/005 and AT-02 outdoors and with denied permissions/no fix; record both-platform behavior.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by APP-01 (issue link to be populated on publication).

### Likely touch points and scope

CaptureScreen; CameraService; LocationService; capture tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:CAP-01 -->

---

## CAP-02: [M2][F-02] Manage temporary and committed photo files safely

### Outcome

Keep rejected captures from leaking storage and prevent cleanup from removing committed survey photos.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §5.3; §6 F-02/F-05; NFR-06.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** San Gil + Busque

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Define temporary→committed lifecycle and reference ownership; cancellation/rejection queues cleanup.
- [ ] Recover orphaned temporary files after interruption without removing photos referenced by saved surveys.
- [ ] File deletion/write failures and low storage are recoverable; filesystem actions are not presented as SQLite rollback.

### Verification

Interrupt capture/save, relaunch, run cleanup and verify committed photos survive while temporary orphans are removed.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by CAP-01 (issue link to be populated on publication).

### Likely touch points and scope

photo-store adapter; cleanup policy; lifecycle integration tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:CAP-02 -->

---

## OPT-01: [M2][F-03] Implement ROI extraction and optical quality rejection

### Outcome

Extract the camera reticle's actual ROI and enforce approved quality checks before classification.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-03; AT-03.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Cuasay

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Map reticle coordinates to image pixels correctly across orientation/resize and reject unreadable/insufficient/dark ROI.
- [ ] Implement the approved glare/shadow rules, including fraction >0.40 rejection with exact-boundary tests.
- [ ] Return explicit quality errors and metadata using deterministic fixtures; no network analysis or saved survey writes.

### Verification

Check annotated ROI fixtures and quality boundaries, then compare extraction against real captures on both platforms.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by APP-01 (issue link to be populated on publication).
- Blocked by DEC-02 (issue link to be populated on publication).

### Likely touch points and scope

image/ROI adapter; glare/quality functions; optical fixtures/tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:OPT-01 -->

---

## OPT-02: [M2][F-03] Calculate versioned FU and relative turbidity on-device

### Outcome

Implement the reviewed optical equations and output contract for an accepted ROI.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-03; TC-006–TC-007; NFR-03.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Cuasay

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Return finite FU integer 1–21, hue in the approved convention and relative turbidity 0–100 with algorithm version.
- [ ] Use the reviewed equations/coefficients and attribution; do not substitute invented turbidity formulas.
- [ ] Airplane-mode classification works and invalid math returns explicit errors rather than plausible default values.

### Verification

Run frozen reference fixtures including FU plates and device captures; preserve results for later accuracy acceptance.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by OPT-01 (issue link to be populated on publication).
- Blocked by DEC-02 (issue link to be populated on publication).

### Likely touch points and scope

OpticsService; color/FU/turbidity pure functions; model fixtures/tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:OPT-02 -->

---

## PROF-01: [M2][F-08] Expose validated offline species profiles

### Outcome

Let users and the engine read the same five validated local profiles with their sources.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-08; §7; D-01.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Cuasay; Busque for repository

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Repository supplies exactly five complete approved profiles with stable IDs, versions, units and source references.
- [ ] Species list/detail shows ranges and limitations offline; malformed/incomplete data never becomes a usable scoring profile.
- [ ] References required by historical recommendations remain available after profile changes.

### Verification

Seed/relaunch in airplane mode; verify all five displayed profiles match engine input and reject malformed fixtures.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by DATA-01 (issue link to be populated on publication).
- Blocked by DEC-03 (issue link to be populated on publication).

### Likely touch points and scope

SpeciesRepository; profile validation; SpeciesScreen; tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:PROF-01 -->

---

## HSI-01: [M2][F-04] Compute reproducible SI scores and ranked HSI results

### Outcome

Implement the approved numerical model as pure, versioned logic.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-04; TC-008–TC-009; AT-04.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Busque

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Calculate four SIs and geometric-mean HSI with finite 0–1 output; zero factors yield zero.
- [ ] Return five unique species with deterministic descending ranks, correct class thresholds and explicit all-unsuitable behavior.
- [ ] Record model/profile provenance and component SIs; invalid inputs/profiles fail without fabricated recommendations.

### Verification

Run independently calculated fixtures for endpoints, class boundaries, ties, zeros, freshwater/brackish cases and repeated identical inputs.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by PROF-01 (issue link to be populated on publication).
- Blocked by DEC-03 (issue link to be populated on publication).

### Likely touch points and scope

HsiEngine; suitability functions; typed results; HSI tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:HSI-01 -->

---

## DATA-02: [M2][F-05] Save a complete assessment atomically

### Outcome

Implement the repository save contract for a validated survey and five recommendations.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-05; §7; AT-05.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Busque

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Validate owner, UUID, GPS, readings/manual inputs, photo reference, five unique results and provenance before writing.
- [ ] Commit survey/recommendations in one transaction; generate local update/sync metadata and return success only after commit.
- [ ] Duplicate UUID/repeated request cannot create a second record; any recommendation/commit failure leaves no partial rows.

### Verification

Force failures at each write boundary against SQLite; verify restart state, constraint enforcement and owner mismatch rejection.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by DATA-01 (issue link to be populated on publication).
- Blocked by AUTH-03 (issue link to be populated on publication).
- Blocked by HSI-01 (issue link to be populated on publication).

### Likely touch points and scope

SurveyRepository; RecommendationRepository transaction support; save integration tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:DATA-02 -->

---

## FLOW-01: [M2][F-02–F-05] Complete the offline assessment-to-results journey

### Outcome

Connect the implemented providers through SurveyController and show committed results.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §5.2–5.4; §6 F-02–F-05.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** San Gil + Busque + Cuasay

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Progress through capture/location→analysis→confirmed temperature/salinity/type→ranking→atomic save with explicit busy/cancel/error states.
- [ ] Confirm visible defaults/input provenance and reject invalid inputs, quality errors or missing GPS without rows; duplicate taps do not duplicate surveys.
- [ ] Show all five scores/classes, limitations, all-unsuitable and confirmed saved status; local success does not await cloud.

### Verification

Run the full journey in airplane mode and after restart; exercise quality/GPS/input/write failures and verify DB/photo state.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by AUTH-03 (issue link to be populated on publication).
- Blocked by CAP-02 (issue link to be populated on publication).
- Blocked by OPT-02 (issue link to be populated on publication).
- Blocked by HSI-01 (issue link to be populated on publication).
- Blocked by DATA-02 (issue link to be populated on publication).
- Blocked by DEC-04 (issue link to be populated on publication).

### Likely touch points and scope

SurveyController; parameter form; AnalysisResultScreen; workflow tests

**Scope:** Integration / M; provider integration only. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:FLOW-01 -->

---

## REC-01: [M3][F-05] Browse saved surveys with notes and missing-photo states

### Outcome

Provide an owner-scoped History/detail experience for saved and restored survey records.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-05; TC-010; AT-05.

**Phase:** M3 · **Priority:** P0 · **Suggested owner:** Busque + San Gil

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] List/detail load only the active account's surveys and original recommendations/provenance across restart.
- [ ] Edit trimmed notes up to 500 characters without recomputing original scores; changes receive backup revision/pending state.
- [ ] Missing/restored photos show a usable placeholder; empty/loading/query-error states offer recovery.

### Verification

Execute save/restart/edit/restart and missing-file tests, including two-account isolation.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by DATA-02 (issue link to be populated on publication).
- Blocked by AUTH-03 (issue link to be populated on publication).

### Likely touch points and scope

HistoryScreen; SurveyDetailScreen; repository queries/note update; tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:REC-01 -->

---

## REC-02: [M3][F-05] Delete local surveys without losing sync intent

### Outcome

Delete a user's visible survey safely while retaining the metadata needed to propagate an offline deletion.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-05/F-09; AT-05/AT-10.

**Phase:** M3 · **Priority:** P0 · **Suggested owner:** Busque + San Gil

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Confirmation explains local/cloud effects; repository removes visible survey/recommendations using the agreed tombstone/outbox policy.
- [ ] Photo cleanup is retriable and cannot expose/delete another account's files.
- [ ] Deletion intent survives app restart and later restore cannot overwrite it; cancelling delete changes nothing.

### Verification

Test cancel, offline delete/restart, file cleanup failure and retained queue intent; cloud propagation is verified in SYNC-03.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by REC-01 (issue link to be populated on publication).
- Blocked by CAP-02 (issue link to be populated on publication).
- Blocked by DEC-06 (issue link to be populated on publication).

### Likely touch points and scope

survey deletion policy; confirmation UI; photo cleanup integration; deletion tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:REC-02 -->

---

## MAP-01: [M3][F-06] Display owned survey markers and informative callouts

### Outcome

Make saved surveys explorable geographically without blocking assessment when maps fail.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-06; TC-011; AT-06.

**Phase:** M3 · **Priority:** P1 · **Suggested owner:** San Gil

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Render three fixture surveys at verified coordinates with species/score/class and photo availability.
- [ ] All-unsuitable callouts communicate no suitable species; missing API/tiles and query errors have explicit recovery states.
- [ ] Only the current account's markers are shown; offline records/coordinates remain accessible when basemap is unavailable.

### Verification

Check known coordinates and callouts on both platforms, with missing configuration, no network and account switch.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by REC-01 (issue link to be populated on publication).
- Blocked by DEC-01 (issue link to be populated on publication).

### Likely touch points and scope

MapController; MapScreen; SurveyPin; map tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:MAP-01 -->

---

## MAP-02: [M3][F-06] Prepare and manage bounded offline map regions

### Outcome

Implement the approved offline-tile workflow rather than relying on incidental SDK caching.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-06; TC-012; D-04.

**Phase:** M3 · **Priority:** P1 · **Suggested owner:** San Gil

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] User chooses a bounded supported region and sees progress, estimated/bounded storage and attribution.
- [ ] Download handles cancel/resume/errors according to the provider contract; users can inspect/remove cache without deleting surveys.
- [ ] Prepared region renders after restart in airplane mode on Android/iOS; outside coverage shows missing-basemap state.

### Verification

Download a permitted small region, interrupt/resume/remove it and verify the DEC-05 protocol on both platforms.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by MAP-01 (issue link to be populated on publication).
- Blocked by DEC-05 (issue link to be populated on publication).

### Likely touch points and scope

tile-cache adapter; preparation UI; offline-map integration tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:MAP-02 -->

---

## EXP-01: [M3][F-07] Export selected surveys as GeoJSON and share offline

### Outcome

Deliver selected-record GIS export with correct geometry, privacy boundaries and file handling.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-07; TC-013; AT-07.

**Phase:** M3 · **Priority:** P1 · **Suggested owner:** Busque; San Gil for selection UI

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Create RFC 7946 FeatureCollection with longitude/latitude Points, approved attributes, original scores and provenance for selected own surveys.
- [ ] Handle Unicode, empty selection, file-write failure and cancelled sharing; exclude credentials and device-private photo paths.
- [ ] Explain location/notes disclosure and missing-photo/full-backup limits; export works offline and sharing follows platform capability.

### Verification

Export three known surveys, validate JSON and import into QGIS at expected positions; test ownership and share cancellation.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by REC-01 (issue link to be populated on publication).
- Blocked by AUTH-03 (issue link to be populated on publication).

### Likely touch points and scope

GeoJsonSerializer; ExportController; export/share UI; serializer/integration tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:EXP-01 -->

---

## CLOUD-01: [M4][F-08/F-09] Deploy cloud schema and verify server access policies

### Outcome

Provision versioned Supabase tables/policies and prove per-operation authorization before uploading user data.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-08/F-09; §10; TC-014; AT-09.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Schema supports approved backup revisions/provenance/deletions and versioned master profiles without uploaded photos/local paths.
- [ ] Row-level policies enforce owner SELECT/INSERT/UPDATE/DELETE and trusted admin-only profile mutations.
- [ ] Test scripts use separate accounts/test configuration; app ships no service-role key and diagnostics redact secrets.

### Verification

Run direct API negative tests for cross-owner read/insert/update/delete plus ordinary-user profile edits and valid owner/admin controls.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by DEC-06 (issue link to be populated on publication).
- Blocked by DEC-03 (issue link to be populated on publication).
- Blocked by AUTH-01 (issue link to be populated on publication).

### Likely touch points and scope

supabase schema/migrations; RLS policies; backend security integration tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:CLOUD-01 -->

---

## PROF-02: [M4][F-08] Apply validated newer profile updates atomically

### Outcome

Update local reference data safely without changing old recommendations.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-08; AT-08.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Authenticated online fetch validates full schema, curve completeness and monotonic versions before atomic application.
- [ ] Malformed, older, interrupted or partially downloaded updates preserve the last-known-good profile set.
- [ ] Historical score/profile interpretation is unchanged; update/error status is available to the user.

### Verification

Test valid newer/older/malformed payloads, interrupted update and reading an old survey after successful update.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by PROF-01 (issue link to be populated on publication).
- Blocked by CLOUD-01 (issue link to be populated on publication).

### Likely touch points and scope

profile update service; SpeciesRepository version application; status UI; tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:PROF-02 -->

---

## SYNC-01: [M4][F-09] Back up opted-in survey revisions idempotently

### Outcome

Upload only acknowledged versions of the active account's pending records.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-09; TC-015; AT-10.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay + Busque

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Backup starts only after opt-in/manual request or explicit automatic-backup enablement; send batches of 50 excluding photos/private file paths.
- [ ] Same UUID/revision retry is idempotent; server acknowledgment marks only the uploaded version synced, preserving edits made during upload.
- [ ] UI distinguishes pending/syncing/synced/retry and last success; auth refresh retries once and transient retries follow capped 5s/30s/2m policy.

### Verification

Upload three records twice; interrupt a batch, lose connectivity, expire auth and edit during upload; verify no duplicate/lost state.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by CLOUD-01 (issue link to be populated on publication).
- Blocked by DATA-02 (issue link to be populated on publication).
- Blocked by DEC-06 (issue link to be populated on publication).
- Blocked by AUTH-03 (issue link to be populated on publication).

### Likely touch points and scope

SyncService upload; account-scoped outbox/revision acknowledgment; backup status UI; tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:SYNC-01 -->

---

## SYNC-02: [M4][F-09] Restore owned records without photos or silent overwrites

### Outcome

Implement explicit restore using stored recommendations and the approved local/cloud conflict policy.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §5.5; §6 F-09; AT-10.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay + Busque

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Only current-user backups restore; repeat restore merges by UUID/revision without duplicates.
- [ ] Retain original score/profile provenance and show missing-photo state; do not recalculate using current profiles.
- [ ] Malformed/partial data, newer local edits, pending deletes and cancellation obey the reviewed policy without silent loss.

### Verification

Restore on a clean install and onto populated/newer local data; test malformed responses, deletion conflicts and two-device notes.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by SYNC-01 (issue link to be populated on publication).
- Blocked by REC-01 (issue link to be populated on publication).
- Blocked by DEC-06 (issue link to be populated on publication).

### Likely touch points and scope

restore service; repository merge; restore UI; integration tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:SYNC-02 -->

---

## SYNC-03: [M4][F-09] Propagate deletion intents and reconcile retry conflicts

### Outcome

Complete the sync lifecycle for deletions and concurrent changes.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §6 F-09; D-06; AT-10.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay + Busque

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Persist and replay account-scoped deletion intents until acknowledged, following approved tombstone retention.
- [ ] Delete-versus-edit and clock/tie scenarios follow DEC-06 server/client enforcement, not arrival-order upsert assumptions.
- [ ] Offline delete→reconnect→restore does not resurrect a record; interruption/retries do not leak another account's state.

### Verification

Run two-device revision/deletion scenario table with skewed timestamps and partial failures; restart clients between retries.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by SYNC-01 (issue link to be populated on publication).
- Blocked by SYNC-02 (issue link to be populated on publication).
- Blocked by REC-02 (issue link to be populated on publication).

### Likely touch points and scope

sync reconciliation/deletion handlers; outbox/tombstone persistence; integration tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:SYNC-03 -->

---

## PRIV-01: [M4] Implement privacy, backup-clear and account-deletion controls

### Outcome

Make consent and destructive data lifecycle behavior explicit and operational.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §8; §10; D-08.

**Phase:** M4 · **Priority:** P1 · **Suggested owner:** Cuasay + San Gil; team review

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Show approved collection/limitations/privacy text and keep cloud backup off until consent; local assessment remains usable when declined.
- [ ] Clearing cloud backups and deleting local data explain distinct effects, confirmation and whether backup will re-upload retained records.
- [ ] Provide the documented account-deletion request route and retention/revocation behavior; never display a completed action before actual confirmation.

### Verification

Exercise consent decline/enable, clear cloud while local records exist, request deletion and network failure; verify no unexpected re-upload.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by DEC-04 (issue link to be populated on publication).
- Blocked by SYNC-03 (issue link to be populated on publication).

### Likely touch points and scope

Settings/privacy screens; data lifecycle service; privacy acceptance tests

**Scope:** Implementation / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:PRIV-01 -->

---

## QA-01: [M2 checkpoint] Prove the complete offline assessment slice

### Outcome

Provide an evidence-based checkpoint before expanding into map/cloud complexity.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §12; TC-001–TC-010; AT-01–AT-05.

**Phase:** M2 · **Priority:** P0 · **Suggested owner:** Team; San Gil records demonstration

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Capture→analysis→confirmed inputs→five recommendations→atomic save→history works after restart in airplane mode.
- [ ] Permission/GPS/glare/invalid input/write failures create no partial rows, and rejected temporary files are recoverable.
- [ ] Publish actual outcomes with device/OS/commit and two-account checks; do not substitute mock test success for device behavior.

### Verification

Run the scripted journey on Android and iOS and link evidence plus any remaining defects. Do not claim optical scientific acceptance from this checkpoint.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by APP-02 (issue link to be populated on publication).
- Blocked by FLOW-01 (issue link to be populated on publication).
- Blocked by REC-01 (issue link to be populated on publication).
- Blocked by REC-02 (issue link to be populated on publication).

### Likely touch points and scope

docs/test-evidence/core-offline.md; focused integration tests as needed

**Scope:** Checkpoint / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:QA-01 -->

---

## QA-02: [M5] Measure optical accuracy and assessment performance

### Outcome

Measure declared targets on named devices with a frozen protocol and honest failure reporting.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §9; NFR-02/NFR-03; TC-006/TC-016; D-09.

**Phase:** M5 · **Priority:** P1 · **Suggested owner:** Cuasay + Busque; San Gil device execution

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Run the frozen reference dataset; at least 80% of guided captures meet FU ±1, recording all successes/failures and lighting/device conditions.
- [ ] Confirm the proposed timing protocol before measurement; record image size and at least 20 runs with p95 ≤3 seconds excluding GPS/manual-entry delay.
- [ ] Assess approved volume/storage targets and document scientific limitations; failing targets produce tracked defects rather than changed thresholds.

### Verification

Publish raw measurements, summaries, model/app versions and reproducible capture/timing steps.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by FLOW-01 (issue link to be populated on publication).
- Blocked by DEC-02 (issue link to be populated on publication).
- Blocked by DEC-03 (issue link to be populated on publication).

### Likely touch points and scope

docs/test-evidence/optical-accuracy.md; performance dataset/results; measurement harness

**Scope:** Verification / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:QA-02 -->

---

## QA-03: [M5] Verify GIS, cloud security and recovery end to end

### Outcome

Prove remaining version-1 workflows across device/network/account boundaries.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §12.2; TC-011–TC-015; AT-06–AT-10.

**Phase:** M5 · **Priority:** P1 · **Suggested owner:** Team; Cuasay leads security

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Record map/offline-tile and QGIS export results on both platforms, including missing-cache/photo/error states.
- [ ] Run actual direct API owner/admin isolation tests and shared-device access tests; TC-014 alone is insufficient.
- [ ] Verify profile-history preservation, interrupted upload/restore, offline deletion, conflicts and cloud-clear behavior with real integration evidence.

### Verification

Execute PRD TC/AT matrix against test backend/accounts; record expected/actual outcomes and link defects for failures.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by MAP-02 (issue link to be populated on publication).
- Blocked by EXP-01 (issue link to be populated on publication).
- Blocked by PROF-02 (issue link to be populated on publication).
- Blocked by SYNC-03 (issue link to be populated on publication).
- Blocked by PRIV-01 (issue link to be populated on publication).
- Blocked by APP-02 (issue link to be populated on publication).

### Likely touch points and scope

docs/test-evidence/gis-cloud-security.md; E2E/security test fixtures

**Scope:** Checkpoint / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:QA-03 -->

---

## REL-01: [M5] Prepare signed tester builds and accurate release documentation

### Outcome

Deliver the complete product with tested installation/recovery and truthful implementation status.

### PRD traceability

[PRD.md](https://github.com/hubertsangil/project_isda/blob/main/PRD.md) — §12.3; §13 M5; D-09/D-11.

**Phase:** M5 · **Priority:** P1 · **Suggested owner:** Team; San Gil compiles docs

Suggested ownership is informational; GitHub usernames have not been verified. Proposed PRD decisions remain proposals until recorded as reviewed; this issue does not approve them.

### Acceptance criteria

- [ ] Supply signed Android/iOS tester artifacts and clean installation/configuration instructions without secrets.
- [ ] All nine features and PRD TC/AT acceptance evidence are indexed; no unresolved critical/high defect or scientific release blocker is hidden.
- [ ] Document supported devices/OS, visible scientific limitations and a data-preserving recovery/rollback procedure; reconcile final report and obtain course demo review.

### Verification

Install artifacts on named physical Android/iOS devices, run smoke/restore checks and review the PRD release gate with the team.

Use working focused commands established by APP-01; record actual expected/actual results. Never invent scientific coefficients or mark unexecuted checks as passing.

### Dependencies

- Blocked by QA-01 (issue link to be populated on publication).
- Blocked by QA-02 (issue link to be populated on publication).
- Blocked by QA-03 (issue link to be populated on publication).

### Likely touch points and scope

README/setup; docs/release-checklist.md; evidence index; signed artifacts outside source

**Scope:** Release / M. Paths are proposed because the repository has no application scaffold. Keep the change focused; split further if implementation exceeds one reviewable session.

<!-- isda-prd-task:REL-01 -->
