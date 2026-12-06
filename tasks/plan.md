# Project Linaw — Implementation backlog plan

## Tracker and publication status

Tasks belong in **GitHub Issues** at https://github.com/hubertsangil/project_isda, as requested by the user. Source: [PRD.md](../PRD.md), version 0.1. No application implementation is authorized or claimed by this plan.

**Zero issues published.** The GitHub connector returns 404, GitHub CLI is unavailable, and automatic approval review rejected repurposing stored Git credentials for API access. The complete 35 issue drafts are in [github-issues.md](github-issues.md). Restore supported access before publication. Record real issue URLs below and in the draft index after publishing; do not create duplicate tasks/todo.md checklists.

## Approach

Retain layered MVC, offline-first repositories and stable F-01–F-09 IDs. Resolve native feasibility and scientific/policy uncertainties first, then deliver the complete assessment slice, GIS/export and cloud lifecycle. Provider interfaces stay independent of screens. Preserve transaction integrity, account isolation and historical score provenance. Proposed PRD rules require review before implementation; this plan does not approve coefficients, schemas or platform changes.

## Task index

### M0

- **DEC-01** — [M0] Confirm platform, dependency and device feasibility. Depends on: none.
- **DEC-02** — [M0][F-03] Specify the licensed optical algorithm and reference protocol. Depends on: none.
- **DEC-03** — [M0][F-04] Approve numeric suitability curves for all five species. Depends on: DEC-02.
- **DEC-04** — [M0][F-01] Define offline identity, defaults and privacy lifecycle. Depends on: none.
- **DEC-05** — [M0][F-06] Select a permitted offline-map provider and cache budget. Depends on: DEC-01.
- **DEC-06** — [M0][F-09] Specify revision, conflict, restore and deletion rules. Depends on: DEC-03, DEC-04.

### M1

- **APP-01** — [M1] Scaffold a runnable typed Android/iOS application. Depends on: DEC-01.
- **APP-02** — [M1] Add pull-request checks and evidence conventions. Depends on: APP-01.
- **DATA-01** — [M1][F-05] Initialize SQLite with non-destructive migrations. Depends on: APP-01, DEC-03, DEC-04, DEC-06.
- **AUTH-01** — [M1][F-01] Implement online login and secure session persistence. Depends on: APP-01, DEC-04.
- **AUTH-02** — [M1][F-01] Complete sign-up, confirmation and password recovery. Depends on: AUTH-01.
- **AUTH-03** — [M1][F-01] Enforce account-scoped access and offline logout. Depends on: AUTH-01, DATA-01, DEC-04.

### M2

- **CAP-01** — [M2][F-02] Capture guided photos with a precise GPS fix. Depends on: APP-01.
- **CAP-02** — [M2][F-02] Manage temporary and committed photo files safely. Depends on: CAP-01.
- **OPT-01** — [M2][F-03] Implement ROI extraction and optical quality rejection. Depends on: APP-01, DEC-02.
- **OPT-02** — [M2][F-03] Calculate versioned FU and relative turbidity on-device. Depends on: OPT-01, DEC-02.
- **PROF-01** — [M2][F-08] Expose validated offline species profiles. Depends on: DATA-01, DEC-03.
- **HSI-01** — [M2][F-04] Compute reproducible SI scores and ranked HSI results. Depends on: PROF-01, DEC-03.
- **DATA-02** — [M2][F-05] Save a complete assessment atomically. Depends on: DATA-01, AUTH-03, HSI-01.
- **FLOW-01** — [M2][F-02–F-05] Complete the offline assessment-to-results journey. Depends on: AUTH-03, CAP-02, OPT-02, HSI-01, DATA-02, DEC-04.
- **QA-01** — [M2 checkpoint] Prove the complete offline assessment slice. Depends on: APP-02, FLOW-01, REC-01, REC-02.

### M3

- **REC-01** — [M3][F-05] Browse saved surveys with notes and missing-photo states. Depends on: DATA-02, AUTH-03.
- **REC-02** — [M3][F-05] Delete local surveys without losing sync intent. Depends on: REC-01, CAP-02, DEC-06.
- **MAP-01** — [M3][F-06] Display owned survey markers and informative callouts. Depends on: REC-01, DEC-01.
- **MAP-02** — [M3][F-06] Prepare and manage bounded offline map regions. Depends on: MAP-01, DEC-05.
- **EXP-01** — [M3][F-07] Export selected surveys as GeoJSON and share offline. Depends on: REC-01, AUTH-03.

### M4

- **CLOUD-01** — [M4][F-08/F-09] Deploy cloud schema and verify server access policies. Depends on: DEC-06, DEC-03, AUTH-01.
- **PROF-02** — [M4][F-08] Apply validated newer profile updates atomically. Depends on: PROF-01, CLOUD-01.
- **SYNC-01** — [M4][F-09] Back up opted-in survey revisions idempotently. Depends on: CLOUD-01, DATA-02, DEC-06, AUTH-03.
- **SYNC-02** — [M4][F-09] Restore owned records without photos or silent overwrites. Depends on: SYNC-01, REC-01, DEC-06.
- **SYNC-03** — [M4][F-09] Propagate deletion intents and reconcile retry conflicts. Depends on: SYNC-01, SYNC-02, REC-02.
- **PRIV-01** — [M4] Implement privacy, backup-clear and account-deletion controls. Depends on: DEC-04, SYNC-03.

### M5

- **QA-02** — [M5] Measure optical accuracy and assessment performance. Depends on: FLOW-01, DEC-02, DEC-03.
- **QA-03** — [M5] Verify GIS, cloud security and recovery end to end. Depends on: MAP-02, EXP-01, PROF-02, SYNC-03, PRIV-01, APP-02.
- **REL-01** — [M5] Prepare signed tester builds and accurate release documentation. Depends on: QA-01, QA-02, QA-03.

## Verification checkpoints

- DEC-01 / APP-01: confirm native library compatibility and physical-device launch on both platforms.
- DATA-01 / AUTH-01 / AUTH-03: confirm migration/data preservation, offline session restoration and two-account isolation.
- OPT-01 / OPT-02 / HSI-01: compare outputs against independently reviewed numeric/reference fixtures; document research limitations.
- QA-01: verify the full airplane-mode assessment and history workflow, GPS/glare/permission failures, rejected-photo cleanup and rollback.
- MAP-02 / EXP-01: demonstrate prepared offline map areas and GeoJSON positions in QGIS.
- SYNC-01 / SYNC-02 / SYNC-03: demonstrate idempotency, upload-time edits, account filtering, conflicts and non-resurrecting deletions.
- QA-02 / QA-03 / REL-01: publish optical/performance measurements, cloud/GIS/security results and signed tester installation/recovery evidence.

## Risks and open decisions

Scientific equations/profiles remain DEC-02/03 blockers for model acceptance. DEC-04/06 govern account/data/sync boundaries. DEC-05 governs offline tiles. DEC-01 plus QA-02/REL-01 cover devices, budgets and target volumes. Do not convert uncertain inputs into fabricated defaults or passing tests. Device/field verification remains necessary for AI-generated implementations.

## Plan validation

Each task has a stable ID, PRD reference, owner suggestion, priority, acceptance criteria, verification, dependencies and proposed touch points. All dependency IDs exist and the graph is acyclic. Baseline TC-001–TC-016 and additional AT-01–AT-10 are traced to implementation/checkpoint tasks. App scaffolding is a larger setup exception; split any other task further if it exceeds one focused review session. No prior incomplete plan was overwritten.
