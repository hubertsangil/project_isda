# Project Linaw — Product Requirements Document

| Field | Value |
| --- | --- |
| Full name | Image-based Water Assessment and Fish Habitat Suitability Mapping System |
| Name | *Linaw* (Filipino: "clarity", as in clear water). Renamed from "Project ISDA" in v0.3 because the earlier name and "Species Determination" suggested fish identification from images, which is a non-goal (§2). |
| Version | 0.5 — implementation baseline draft (science model and data policy proposed) |
| Date | December 6, 2026 |
| Status | Draft for team review; no feature is claimed as implemented or tested |
| Product owners | Busque, Eon Maxell P.; Cuasay, Genesis Jim C.; San Gil, Hubert Ross O. |
| Delivery context | CS 413 — Advanced Software Engineering; three-person, one-semester project |
| Platforms | Android and iOS mobile application |

## 1. Purpose and source of requirements

This PRD defines the whole product the team intends to build, including all nine features F-01–F-09. It is the starting point for implementation planning, module specifications, acceptance testing and the final demonstration. The committed repository contains project documents rather than an application scaffold; commands, libraries, release artifacts and test results described in those reports are not evidence of an existing implementation. An uncommitted, unreviewed React Native scaffold exists in at least one local working copy (`ISDA/`). It selects library versions and a map library that differ from the report, and its data types already conflict with this PRD (for example, suitability classes `Excellent/Good/Fair/Poor` instead of the F-04 classes). It must not be treated as the baseline until the team reviews it against this PRD and resolves D-03 and D-04.

The primary source is `Busque_Cuasay_San Gil_CS413_FinalProject.docx`, particularly §§2–7 and §§9–12. `LA2_HANDOFF_BRIEF.md` supplies team ownership and the selected integration workflow. `ASE LA2.docx` supplies academic integration and documentation expectations. The companion PDFs remain reference artifacts. This draft was derived from the Word report and handoff; a spot check of key values in the final-project PDF text matched the Word report, but the embedded diagrams (Appendices A and B) have not been independently reviewed.

Existing feature IDs are retained. Requirements inherited from the report are the baseline; additions that close gaps are labeled **proposed**. Numeric scientific values, package compatibility and legal compliance are not independently certified by this document. Unresolved choices are listed in §15. Once reviewed, changes to this PRD and the final report should be reconciled so implementation does not follow conflicting specifications.

## 2. Problem and product outcome

Fishpond operators and municipal fisheries staff need an inexpensive way to record water-body observations, compare candidate fish species and share geotagged assessment records. Field connectivity is unreliable, and a photograph alone cannot establish all conditions needed for successful stocking.

Project Linaw will let a previously authenticated user capture a water-surface photograph, obtain a GPS fix, estimate Forel-Ule water color on the phone, enter temperature and salinity, and receive five ranked habitat-suitability estimates. The app will save the assessment locally, display it on a map and export it for desktop GIS. Supabase Auth provides the required online sign-in, which is needed once before offline use. Optional cloud services provide reference-profile updates and backup of survey records without photographs.

### Goals

- Complete the assessment → recommendation → save → map workflow without internet after initial authentication and local setup.
- Make the inputs, scoring basis, limitations and storage status of every result understandable.
- Preserve complete surveys and their recommendations across app restarts and interrupted writes.
- Support repeatable field records and standards-based sharing for GIS users.
- Demonstrate a working Android and iOS implementation with recorded test evidence.

### Non-goals for version 1

- Measuring dissolved oxygen, pH, ammonia, pesticides, heavy metals or other dissolved contaminants from a photo.
- Claiming calibrated NTU turbidity, laboratory equivalence, guaranteed stocking success or complete water safety.
- Identifying a fish species from an image of a fish; the image input is a water surface.
- Hardware probes, automated feeders, IoT control or continuous monitoring.
- Web/desktop clients, an LGU aggregation dashboard, payments or social features.
- Cloud photo backup, shared survey ownership or collaborative survey editing.
- More than the five baseline fish species, on-device ML, Filipino localization or SQLCipher in the initial release.

## 3. Users, roles and needs

| Role | Primary needs | Permissions |
| --- | --- | --- |
| Field User | Assess ponds, rivers, lakes or coastal sites; revisit observations; share spatial records | Capture/analyze; view species profiles; create, read, edit notes and delete own surveys; map/export own surveys; opt into backup and restore own records |
| Administrator | Maintain validated reference data and manage accounts | Field User permissions plus master-profile maintenance and account administration through Supabase tools; no general survey-browsing UI |
| Unauthenticated Visitor | Understand the app and create/recover an account | About, privacy information, sign-up, login and password reset; assessment requires a prior authenticated session |

Primary audiences are small-scale fishpond operators, LGU municipal agriculture/fisheries staff, sanctuary managers and fisheries students. Users are assumed to have a camera/GPS-capable phone and to follow a daylight capture guide. Temperature and salinity are user inputs, not camera measurements.

## 4. Scope, capability map and delivery priorities

All F-01–F-09 features are in the intended version 1 scope. P0 identifies the first usable assessment slice; P1 identifies the remaining requirements needed to complete version 1. P1 does not mean optional for the complete release. The map below is a draft derived from the report's existing boundaries; it needs review before separate module specifications or coding.

| Stable module ID | Feature coverage and responsibility | Depends on | Priority |
| --- | --- | --- | --- |
| local-data | F-05; database setup, migrations, profile seed, survey/recommendation persistence and account filtering | None | P0 |
| identity | F-01; online accounts, secure session storage, offline access and account lifecycle | None | P0 |
| capture | F-02; camera, capture guidance, GPS and temporary-photo lifecycle | None | P0 |
| optical-analysis | F-03; ROI validation, glare/dark rejection, WACODI hue angle and FU class | None; accepts capture output | P0 |
| species-profiles | F-08; read validated local profiles and apply validated newer profiles | local-data | P0 seed/read; P1 updates |
| recommendations | F-04; suitability functions, HSI calculation and ranking | species-profiles | P0 |
| assessment-workflow | F-02–F-05; orchestrate capture, analysis, manual input, scoring and atomic save | identity, capture, optical-analysis, recommendations, local-data | P0 |
| habitat-map | F-06; survey markers, callouts, offline tile preparation | local-data | P1 |
| geojson-export | F-07; selected-record export and sharing | local-data | P1 |
| cloud-backup | F-09; opt-in backup, restore, retries and deletion propagation | identity, local-data, species-profiles | P1 |

Dependency direction is from each module to its listed providers. Providers do not call the workflow or screens. Build order is local data/identity/capture and optical feasibility → profiles/recommendations → assessment workflow → map/export → profile updates and backup/restore → full release verification. This is a product dependency sequence, not a task list or schedule commitment.

### Five baseline species

| Common name | Local name | Scientific name (genus expanded from the report's FishBase reference) |
| --- | --- | --- |
| Nile Tilapia | Tilapia | Oreochromis niloticus |
| Milkfish | Bangus | Chanos chanos |
| African Catfish | Hito | Clarias gariepinus |
| Striped Snakehead | Dalag | Channa striata |
| Common Carp | — (none given in the report) | Cyprinus carpio |

Tolerance values in Appendix E of the report were provisional and several were wrong; the cited replacement curves are in [docs/SCIENCE_MODEL.md](docs/SCIENCE_MODEL.md) §3 (issue #85). Version 1 must use exactly five validated profiles.

## 5. Core journeys and application states

### 5.1 First use

1. Explain what the app measures, what it cannot measure, local data handling and optional backup.
2. User signs up and confirms email, or logs in online; password recovery is available.
3. Persist the authenticated session securely; create/migrate the local database and seed five profiles.
4. Present Capture, Map, History, Species and Settings navigation. Explain camera/location permission needs before requesting access.
5. Offer offline-map preparation while online; do not require cloud backup to use assessments.

### 5.2 Normal assessment

1. User opens Capture and follows the reticle/daylight/glare guidance.
2. Capture a JPEG and obtain coordinates with reported accuracy ≤ 20 m within a 30-second location timeout.
3. Extract the intended ROI; reject unusable input before computing accepted optical readings. The user states whether the sky is sunny or overcast, which selects the WACODI illumination correction.
4. Display FU as water appearance. User confirms temperature, salinity and water-body type; the report's defaults are "freshwater and 28 °C"; representing freshwater as 0 ppt is a **proposed** interpretation (D-07). Defaults must be visibly confirmed.
5. Load five validated profiles, compute temperature and salinity suitability indices per species, calculate HSI and rank results.
6. Write the survey and all five recommendation rows in one transaction.
7. Show ranked results and confirmed local save status; the saved survey is available in History and on the map.
8. If backup is enabled, queue the record for a separate online sync. Backup failure must not undo local success.

### 5.3 Rejection, cancellation and failure

No GPS fix, accuracy > 20 m, denied required permissions, excessive glare, an unreadable/dark ROI, invalid manual values or missing profiles must stop the workflow with an actionable message. No survey/recommendation rows are saved for a rejected assessment. A write failure must roll back all survey/recommendation inserts. Temporary captures must be cleaned up after rejection/cancellation or by a recoverable cleanup process; filesystem changes are not assumed to roll back with SQLite.

**Proposed workflow states:** idle → acquiring photo/location → analyzing → awaiting confirmed parameters → scoring → saving → saved. Any pre-save stage can become rejected, cancelled or failed. Repeated shutter/save taps must not produce duplicate surveys; the UI must expose busy states and allow safe recovery after restart.

### 5.4 Offline field use and reconnect

A previously authenticated account can relaunch, capture, analyze, score, save, browse and export in airplane mode. Map markers remain usable; the basemap requires previously cached tiles. On reconnect, refresh the cloud session before synchronization. If refresh fails, keep local records and require reauthentication for cloud operations. A fresh install cannot complete initial sign-in offline.

### 5.5 Restore on another installation

After online sign-in and explicit Restore, download only the current user's backups into the local database (report baseline). **Proposed:** merge by survey UUID without duplicates or silent replacement of newer local data. Restore stored recommendations rather than recalculating with today's profiles. Photos are absent from cloud backups: restored detail views and map callouts must show an explicit photo-unavailable state, and restored records must remain usable without a local photo path.

## 6. Functional requirements and acceptance criteria

### F-01 — Authentication and Offline Session

**Requirements**

- Support email/password sign-up, email confirmation, login, logout and password reset through Supabase Auth.
- Validate email and the report's minimum password rule of eight characters with letters and numbers; align actual backend policy before release.
- Store session tokens in Keychain/Keystore-backed secure storage; do not store or log passwords.
- Support prior-session offline access and refresh the cloud session when connectivity returns.
- Enforce account separation for local reads, writes, map markers, exports, backups and restores. Local cached identity does not authorize a cloud request.
- **Proposed:** logout immediately removes local access to the current account, even offline; preserve its records privately for that account's later login. Do not let the next account inherit an offline session or pending uploads. Remote token revocation requires connectivity and must be handled explicitly.

**Acceptance**

- Correct online credentials open the application; wrong credentials and unconfirmed email return an actionable error.
- Relaunching in airplane mode after a successful login allows the full local workflow.
- A revoked/expired cloud refresh token prevents sync without deleting local work.
- On one device, account B cannot view, export or sync account A's records; logging out clears active session access.
- Password reset and confirmation links complete the intended account flow on both platforms.

### F-02 — Geotagged Photo Capture

**Requirements**

- Use the rear camera with a framing reticle and concise daylight/angle/glare instructions.
- Capture a JPEG and associate latitude, longitude, accuracy and UTC capture time with the assessment. The report also describes writing an EXIF geotag into the photo; whether to embed GPS in the image file is an open decision (D-12) because shared photos would then disclose the location.
- Require precise location with accuracy ≤ 20 m; time out after 30 seconds rather than waiting indefinitely.
- Handle camera/GPS permission denial, unavailable camera, location failure and low storage without partial saved surveys.
- **Proposed:** distinguish temporary photos from committed survey photos and recover orphaned files after interruption.

**Acceptance**

- A valid outdoor capture supplies a readable photo and valid coordinates/accuracy/time.
- Denied permissions, missing location or insufficient accuracy prevents saving and offers retry/settings guidance.
- Cancelling or retrying a capture does not create a survey or indefinitely retain rejected photos.

### F-03 — Optical Water Analysis

**Requirements**

- Analyze the reticle ROI on-device, with no network analysis request or image upload.
- Use the team's own implementation of WACODI (Novoa et al. 2015) and the Novoa et al. 2013 FU hue-angle table, as specified in [docs/SCIENCE_MODEL.md](docs/SCIENCE_MODEL.md) §1 (`optics-wacodi-1`). Do not copy GPL-licensed optical code.
- Exclude clipped pixels; reject glare ratio (share of ROI pixels with a channel at 255) > 0.40, dark ratio (share with a channel at 0) > 0.40, unreadable images and ROIs where no tile passes WACODI's tile-selection rules. The executable reference is `docs/science/wacodi_reference.py`; the TypeScript implementation must pass the fixtures in `docs/science/test_wacodi_reference.py`.
- Convert accepted ROI color to hue angle (degrees) and FU class 1–21, using the sunny or overcast illumination correction the user selected.
- Do not compute turbidity in version 1: no published method derives it from a single uncalibrated photo. A grey-card calibrated mode (Leeuw & Boss 2018) is a post-v1 candidate. Show capture-quality errors instead of fabricated readings.
- Freeze and version the implemented algorithm, thresholds, ROI rules and reference fixtures before accuracy acceptance.

**Acceptance**

- All valid outputs are finite and within documented ranges; invalid input produces an explicit error.
- Glare ratio above 0.40 is rejected when ratios are represented as fractions; exactly 0.40 is not rejected by this threshold alone. Other quality checks still apply.
- On a predeclared reference dataset, at least 80% of eligible guided captures produce FU within ±1 of the physical reference (validation target from the report). The denominator is every eligible guided capture, and a guided capture the app rejects counts as a miss; report the guided-capture rejection rate separately. Deliberately invalid photos form a separate rejection test set and are reported separately. Record dataset size, devices, lighting and failures; do not select only successful photos after testing. Until results exist, ±1 FU is described as a target, not as Linaw's accuracy (docs/SCIENCE_MODEL.md §1.2, §2).
- Airplane-mode optical processing succeeds. Dark/invalid/glare fixtures fail without saved survey rows.

### F-04 — HSI Species Recommendation

**Requirements**

- Use confirmed temperature and confirmed salinity against all five profiles. FU is shown as water-appearance information and is not scored: no published source links FU or photo-derived turbidity to suitability for these species.
- Compute each parameter SI with a piecewise-linear curve through cited breakpoints `(x, SI)`; the report's trapezoid is the four-point case. Curves, endpoint and degenerate-range rules are in [docs/SCIENCE_MODEL.md](docs/SCIENCE_MODEL.md) §3 (`hsi-ts-1`).
- Calculate `HSI = (SI_temperature × SI_salinity)^(1/2)`; a zero SI yields zero HSI. Assign classes from the unrounded score. If a validated optical factor is added later, it enters as one factor with weight ≤ 1/3 under a new model version.
- Rank descending and assign classes: Highly Suitable ≥ 0.75; Moderately Suitable ≥ 0.50; Marginally Suitable ≥ 0.25; otherwise Unsuitable.
- Deterministic ties use stable species ID order; tied results are flagged so the UI shows them as equally suitable. Persist algorithm/profile provenance and per-parameter scores so results can be explained later.
- If all scores are zero, display the five results as Unsuitable with a no-suitable-species message; do not promote the first entry as a positive recommendation.
- Do not infer unmeasured dissolved oxygen, contaminants or guaranteed biological survival from HSI.

**Acceptance**

- Each successful assessment returns exactly five distinct species, scores 0–1 and unique ranks 1–5.
- Boundary fixtures verify every optimum/tolerance endpoint and class threshold; NaN, missing/invalid profiles and out-of-range inputs return explicit failures.
- Equal inputs and profile/model versions produce identical rankings.
- Freshwater and brackish fixtures corresponding to TC-008/TC-009 are evaluated against an independently reviewed numeric profile set. Expected results must follow the approved model rather than hardcoded species ordering.

### F-05 — Survey Records Management

**Requirements**

- Create, list and view own surveys offline; edit notes; delete with confirmation.
- Store each survey plus five recommendation rows atomically with UUID identity, UTC timestamps and enforced relationships.
- Persist data across app restarts; manage versioned migrations without silently resetting user data.
- Trim notes and enforce a 500-character limit. Editing notes does not silently alter original measurements or recompute HSI.
- **Proposed:** preserve recommendation/profile provenance and mark edits for backup. Coordinate photo cleanup and deletion synchronization without assuming a filesystem transaction.
- Treat missing/restored photos as a recoverable display condition; newly captured surveys must have a valid photo before commit.

**Acceptance**

- Save, restart, edit notes, restart and delete retain the expected state; deletion removes associated recommendations.
- Forced failure during recommendation insertion leaves no partial survey or recommendation rows.
- Duplicate submission of the same survey UUID does not create a second record.
- A migration failure preserves recoverable data and reports the problem instead of wiping the database.

### F-06 — GIS Habitat Map View

**Requirements**

- Plot the current user's saved surveys as markers, colored/labeled by suitability and showing species, score and photo availability in callouts.
- Provide online basemaps and explicitly prepared offline tiles. Expose download progress, cancellation, cache availability and cache removal.
- Without usable tiles, show a clear basemap-unavailable state while retaining survey records and coordinate access.
- Use a tile provider whose terms and technical support allow the required caching; display required attribution.
- Do not require map service success to capture or save a survey.

**Acceptance**

- Three seeded surveys display three markers at correct locations with the corresponding results.
- A prepared area remains viewable in airplane mode; an unprepared area explains missing tiles without crashing.
- Missing API configuration or failed tile downloads do not block History or assessment.
- A survey with all species Unsuitable is presented accordingly, not as a suitable top-species location.

### F-07 — GeoJSON Export and Share

**Requirements**

- Export selected own surveys to an RFC 7946 FeatureCollection with Point coordinates in longitude, latitude order, using WGS 84 coordinates.
- Include survey ID, capture time, FU, hue angle, illumination setting, manual parameters, species scores/classes and model/profile provenance when available.
- Write a `.geojson` file offline; sharing is available when the platform share capability is installed/configured.
- Explain that exported locations/notes leave the app's account protections. Do not include tokens or credentials. **Proposed:** omit device-private photo paths, which the report's serializer reads (§3.8) but which are unusable outside the device.
- Treat GeoJSON as an interchange artifact, not a complete backup of local photos or application state.

**Acceptance**

- Exporting three selected surveys creates exactly three valid features; QGIS imports them at the expected locations.
- Unicode notes and special characters survive JSON serialization; cancelled sharing does not delete original records.
- Empty selection and write failure produce clear messages; account B cannot export account A's records.

### F-08 — Species Profile Library

**Requirements**

- Bundle five validated profiles for offline first use and display names, ranges, units, source references and versions.
- Administrators maintain master profiles using Supabase tools; an in-app admin editor is outside version 1 scope.
- Fetch updates only when online; validate schema, numeric ranges, curve completeness and version monotonicity before replacing local profiles.
- Apply an update atomically; retain last-known-good profiles if the payload fails validation or the download is interrupted.
- **Proposed:** prevent deletion/retirement of a profile from breaking historical results; preserve snapshots or immutable referenced versions.

**Acceptance**

- A seeded installation can view profiles and score offline.
- Standard users cannot mutate master profiles, including through direct backend requests.
- Higher valid versions update successfully; malformed or older versions do not replace good data.
- Old saved results retain their original interpretation after a profile update.

### F-09 — Cloud Backup and Sync

**Requirements**

- Backup is opt-in and covers records/recommendations only, excluding photos and local file paths. Manual backup is available; automatic backup runs only when explicitly enabled.
- Send only the current user's pending changes over authenticated HTTPS, in batches of 50 as specified in the report.
- Repeated uploads of the same survey ID are idempotent. Mark a local version synced only after that version is acknowledged; edits made during an upload remain pending.
- Expose pending, syncing, synced and failed/retry states and a last-successful-sync time. Connectivity detection alone is not proof of server reachability.
- Retry transient errors with the report's backoff sequence (5 seconds, 30 seconds, 2 minutes); cap repeat attempts per run and allow manual retry. Refresh an expired token once before requiring sign-in.
- Restore only owned data, merge safely and disclose missing photos.
- **Proposed:** persist deletion intents/tombstones until acknowledged; prevent deleted records from reappearing on restore. Keep an offline deletion queue even after local photos/visible rows are removed.
- Conflicts, clocks, ties, deletion precedence and clearing follow [docs/DATA_POLICY.md](docs/DATA_POLICY.md) §4–§6 (**proposed**, #86): compare-and-set uploads against a server revision, deletion beats edits, permanent content-free tombstones and a per-account backup epoch. Do not assume an upsert or HTTP 409 implements this policy.
- Provide deletion of cloud backups and a documented account-deletion request route. Explain whether keeping backup enabled will re-upload retained local records; require an explicit choice.

**Acceptance**

- Three pending records upload once; a repeated backup creates no duplicates and includes no image data.
- Offline, unreachable-server, expired-session and partial-batch failures preserve local data and retryable state.
- Account A cannot read, insert under, update or delete account B's backups through direct API tests.
- Offline delete → reconnect → restore does not resurrect a deleted survey.
- Two-device note edits, edits during upload and restoring against newer local data follow the selected conflict policy with recorded test evidence.

## 7. Data requirements and validation

### 7.1 Logical records

| Entity | Required information | Integrity/lifecycle |
| --- | --- | --- |
| Species profile | Stable species ID, common/local/scientific name, SI curve breakpoints for temperature and salinity, units, citations, version, update time | Five current validated profiles; preserve historical provenance; reject invalid updates |
| Survey | UUID v4, owner UID, capture UTC time, coordinates, GPS accuracy, optical outputs, temperature, salinity, water-body type, notes, local photo reference/availability, update time, synchronization state | Owner-scoped access; immutable original assessment inputs for version 1; notes editable |
| Recommendation | Survey/species IDs, HSI score, class and rank | Five unique species per complete survey; foreign keys; unique survey/species pair |
| Recommendation provenance — proposed | Model version, profile version or snapshot, component SIs, tie flag, manual-input source/default confirmation | Must support interpretation after profile updates and restore |
| App metadata | Schema/seed versions, sync cursor(s), tile-cache metadata and preferences; the report has one global `last_sync_at`, and making it account-scoped is **proposed** | Migrations and sync state must not mix accounts |
| Sync operation/deletion intent — proposed | Owner, survey ID, operation/version, retry/acknowledgment state | Survives restart; supports safe retry and deletion propagation |
| Cloud backup | Survey data and recommendations, owner, stable UUID, revision/update information | No photos or device-private photo paths; server-enforced ownership |

Physical schemas, indexes and API signatures belong in implementation specifications. SQLite constraints and backend validation must reinforce these requirements rather than relying solely on form validation.

### 7.2 Validation rules

| Input/output | Rule |
| --- | --- |
| Temperature | Required, finite number; 0–45 °C inclusive |
| Salinity | Required, finite number; 0–40 ppt inclusive; document that the current input range is narrower than some species' provisional tolerances |
| FU class | Integer 1–21 inclusive |
| Hue angle | Finite number 0 ≤ α < 360 degrees; accepted water hues lie between 21 and 230 degrees (WACODI tile rules) |
| Illumination | sunny or overcast |
| Glare/dark ratio | Finite fraction 0–1; reject > 0.40 |
| GPS coordinates | Finite latitude −90…90 and longitude −180…180; never substitute missing GPS with zero coordinates |
| GPS accuracy | Finite, nonnegative, ≤ 20 m; acquisition timeout 30 seconds |
| Water-body type | pond, river, lake or coastal |
| Notes | Trimmed, at most 500 characters; define character-count convention in implementation |
| SI/HSI and ranks | Finite score 0–1; five distinct species; ranks 1–5 without duplicates; classes match thresholds |
| Time/identity | Valid UTC ISO 8601 time; stable UUID; owner derived from the active account rather than trusted from arbitrary input |
| Hue/ROI/profile curves | As specified in [docs/SCIENCE_MODEL.md](docs/SCIENCE_MODEL.md); curve breakpoints strictly increasing, SI values 0–1 |

Reject non-finite values, malformed payloads and incomplete profiles explicitly. Error codes must be stable within module contracts; product messages should say what happened and how the user can recover.

## 8. UX and accessibility requirements

- Use Capture, Map, History, Species and Settings as the main tabs, with authentication screens before account access and survey detail/results screens within the relevant flow.
- Make permission requests contextual and provide a path to retry or device settings.
- Display progress for analysis, save, tile preparation, backup and restore; distinguish a saved survey from an unsaved result.
- Show offline status without blocking local actions. Identify cached map coverage and photo-unavailable restored records.
- Explain suitability class, input values and relative measurement units in results. Show all five ranked species and an all-unsuitable state when applicable.
- Require confirmation for destructive deletes and make cloud/local effects explicit.
- **Proposed acceptance baseline:** controls have accessible names, screen-reader navigation works through the main journey, text scales without hiding required actions, and suitability is conveyed with words as well as color. Use platform-appropriate touch targets and contrast; verify on both platforms.
- Provide empty, loading, failure and retry states in History, Species, Map, Export and Settings. Do not expose stack traces, raw tokens or internal database messages to users.

## 9. Nonfunctional requirements

| ID | Requirement | Acceptance method |
| --- | --- | --- |
| NFR-01 Offline operation | After initial login/setup, capture, analysis, recommendation, local save/history and export work without network | Physical-device airplane-mode end-to-end run, including app restart |
| NFR-02 Processing time | Report target (TC-016): "time from capture to ranked results" ≤ 3 seconds on a mid-range phone. Because the report's flow places manual parameter entry between capture and results, **proposed:** exclude user entry and GPS wait, and name the test phone | Proposed measurement: from submission of a valid captured image with confirmed parameters to ranked results; record image size, device, app build and timing distribution over at least 20 runs; target p95 ≤ 3 seconds |
| NFR-03 Optical acceptance | FU within ±1 for at least 80% of eligible guided captures, with rejected guided captures counted as misses | Freeze fixtures and protocol before measurement; publish counts and device/lighting conditions |
| NFR-04 Integrity | No partial survey/recommendation writes or duplicate records after retry | Transaction-failure, restart and duplicate-ID tests |
| NFR-05 Compatibility | Both Android and iOS supported; report proposes Android API 24+ and iOS 15.1+ | Confirm achievable minimum versions against the selected framework/libraries before setup; install and test on at least one physical device per platform |
| NFR-06 Storage | Handle the report's 500 MB free-storage assumption, photo growth, full disk and tile-cache growth | Low-storage tests and documented cache/photo cleanup behavior; never delete surveys silently |
| NFR-07 Maintainability | Typed module boundaries, isolated HSI/optical logic, repository-only SQL, versioned migrations | Review architecture and run typecheck, lint, unit/integration tests |
| NFR-08 Security/privacy | Secure tokens, owner isolation locally/in cloud, opt-in backup, redacted diagnostics | Tests in §10 and §12; no assertion of compliance based only on this document |
| NFR-09 Diagnostics | Diagnose failed operations without collecting private survey content | Proposed: operation/error codes and durations; omit credentials, photos, precise locations and free-text notes from routine logs |

There is no established fleet size or maximum local survey count in the report. Select a representative dataset and list/map/export responsiveness targets before performance sign-off; do not invent an unlimited-scale claim.

## 10. Security, privacy and account lifecycle

- Use Supabase Auth for online identity. Cache tokens in platform secure storage and keep service-role credentials and signing keys out of the app/repository.
- Enforce authenticated ownership on every local repository query, export and sync operation. Device sandboxing alone does not separate two app accounts sharing one installation.
- Enable and test cloud row-level policies for each operation; distinguish administrator profile maintenance from ordinary field-user rights. Use trusted server-controlled role metadata.
- Use bound SQL parameters, validate restored data/profile payloads at boundaries, and validate coordinates and numeric values before persistence.
- Explain collection of email, photos, GPS, times and notes; explain that backup excludes photos and exports can reveal private locations.
- Backup must be off until opted into; local assessment must remain available when it is declined.
- Support local survey deletion, synchronized cloud deletion, clearing all cloud backups and an account-deletion request process. Define what is retained, what is irreversible and how pending changes are handled before exposing these controls.
- Store no password in local storage, logs, analytics or exports. Release diagnostics must redact personal data and tokens.
- The report identifies RA 10173 as a project requirement. The team must review consent language, retention, deletion and handling practices before distribution; this PRD does not establish legal compliance.
- Threat-focused acceptance must cover cross-account data leakage, unauthorized profile changes, malformed sync data, revoked sessions and lost-device limitations. Optional database encryption remains future work, with its absence documented accurately.

## 11. Architecture and implementation constraints

### 11.1 Architecture baseline

Use a layered MVC mobile application with an offline-first repository pattern. `SurveyController` coordinates `CameraService`, `LocationService`, `OpticsService`, `HsiEngine` and `SurveyRepository`. `SpeciesRepository` supplies profiles; `SurveyRepository`, `RecommendationRepository` and `SpeciesRepository` access op-sqlite. `MapController`, `ExportController` (using `GeoJsonSerializer`) and `SyncController` support their respective screens/services. `AuthService` and `SyncService` isolate Supabase integration.

Capture, analysis, recommendation and local persistence communicate in-process. Supabase and online map/tile requests use network connections. There is no requirement for team-hosted microservices or a custom application backend.

Use final-report §3.4 names consistently. The report's §3.1/§3.6 "Species Recommendation & GIS Controller" (the handoff's `SpeciesRecommendationController`) spans `SurveyController`, `MapController` and `ExportController`; its "Optical Classifier & HSI Matcher" (the handoff's `OpticalClassifier` and `HSIMatcher`) corresponds to `OpticsService` and `HsiEngine`. Do not create duplicate components solely to match these alternate labels.

### 11.2 Technology status

The report proposes React Native 0.79, React 19, TypeScript, op-sqlite, React Navigation, Vision Camera, geolocation, Skia, react-native-maps and Supabase JS, plus file/share/network/secure-storage libraries. These are **historical proposed choices from the supplied report**, not a compatibility-verified dependency set or a recommendation to install those exact versions today.

Before scaffolding, verify framework/OS minimums, native architecture support, camera pixel access, secure storage, maps/offline tiles and license compatibility using official documentation and a device feasibility build. Record exact selected versions in the lockfile and reconcile the final report. Confirm the upstream optical implementation and its redistribution license; a cited paper does not identify a licensed source-code fork.

### 11.3 Proposed repository organization

```text
src/
  app/             # Bootstrap and navigation
  screens/         # User-facing workflows
  components/      # Shared UI
  controllers/     # Workflow orchestration
  services/        # Auth, device, optics, HSI, maps/export/sync adapters
  data/            # Database, migrations, repositories, seed profiles
  models/          # Domain and boundary types
  utils/           # Shared small helpers
android/           # Native Android application
ios/               # Native iOS application
supabase/          # Versioned schema, policies and reference seeds
__tests__/         # Unit, component and integration tests
docs/              # Decisions, field protocol and test evidence
```

This structure is proposed. No application directory exists in the committed repository; the uncommitted local `ISDA/` scaffold (§1) uses a different root and layout (for example `src/types`) and must be reconciled with this structure or this section updated.

### 11.4 Development verification contract

After scaffolding, provide working scripts with this intended command surface: `npm ci`, `npm start`, `npm run android`, `npm run ios`, `npm run typecheck`, `npm run lint`, and `npm test -- --runInBand`. On macOS, document CocoaPods setup; for Android, document a working signed/release build command. These commands are requirements for the scaffold, not currently verified project commands; the uncommitted local scaffold has no `typecheck` script.

Use strict TypeScript, descriptive domain names and explicit failure results at boundaries. A proposed error shape is `type Result<T> = { ok: true; value: T } | { ok: false; error: { code: string; message: string } };`. Domain errors must distinguish validation, permission, optical quality, unavailable profiles, database failure and cloud failure. Final operation signatures and typed error unions belong in module specifications.

Always preserve ownership, validate external inputs, retain failed-test evidence and keep documentation consistent with behavior. Revisit product scope, model meaning, data-destructive migrations and unresolved conflict/deletion policies with the team before implementing them. Never commit secrets, fabricate scientific coefficients/test results, silently wipe data to resolve migrations or weaken checks to claim completion.

## 12. Verification and release acceptance

### 12.1 Test strategy

- Unit tests: color/FU mapping, glare boundaries, SI curves, HSI/ranking/ties, validation and GeoJSON serialization.
- Component tests: permission/error states, parameter confirmation, offline/busy states and destructive-action confirmation.
- Integration tests: actual repository transactions/migrations, account filtering, profile updates, backup/restore and backend access controls. Include native-device checks; pure mocks do not establish native SQLite/camera/map behavior.
- System tests: complete physical-device workflows on Android and iOS, online and in airplane mode.
- Field/reference tests: guided water/reference captures under a documented protocol; separate FU color acceptance from scientific validation of species suitability. Follow the reference protocol in [docs/SCIENCE_MODEL.md](docs/SCIENCE_MODEL.md) §2.
- CI: typecheck, lint and automated tests on pull requests. Required numeric coverage thresholds remain a team decision; do not substitute coverage percentages for boundary/failure tests.

### 12.2 Feature-to-evidence matrix

Retain TC-001–TC-016 from the final report, but execute and record actual results. Additional IDs below are proposed to close known gaps.

| Feature / requirement | Baseline tests | Additional acceptance evidence |
| --- | --- | --- |
| F-01 identity | TC-001–TC-003 | AT-01: shared-device account isolation, offline logout, revoked token, email/reset links |
| F-02 capture | TC-004–TC-005 | AT-02: 30-second timeout, inaccurate fix, unavailable camera, cancellation and storage failure |
| F-03 optics | TC-006–TC-007, TC-016 | AT-03: frozen dataset/accuracy report, invalid/dark ROI, glare boundary and no saved rows |
| F-04 HSI | TC-008–TC-009, TC-016 | AT-04: curve endpoints, threshold/tie/zero behavior, missing profiles and reproducibility |
| F-05 records | TC-010 | AT-05: transaction rollback, duplicate tap/UUID, migration preservation and photo-unavailable state |
| F-06 map | TC-011–TC-012 | AT-06: tile preparation/failure/cancellation, attribution and all-unsuitable callout |
| F-07 export | TC-013 | AT-07: empty selection, Unicode, coordinates, write/share failure and ownership |
| F-08 profiles | TC-014 | AT-08: version/schema rejection, atomic update and unchanged historical results |
| F-09 backup | TC-015 | AT-09: cross-user read/write/delete denial; AT-10: partial retry, deletion propagation, restore/conflict and edits during sync |

TC-014 tests protection of master profiles; it does not prove cross-user survey-backup isolation. AT-09 supplies that separate evidence.

### 12.3 Version 1 release gate

- All nine feature requirements are demonstrated, with no unresolved critical/high-severity defects.
- All baseline tests have recorded outcomes; mandatory feature/security criteria and additional failure-path checks pass.
- FU accuracy meets the report's acceptance criterion (within ±1 on at least 80% of eligible guided captures, rejected guided captures counted as misses). The processing-time target is measured against declared devices; the report did not list TC-016 among the high-priority cases that must pass (TC-001–TC-013, TC-015), so whether ≤ 3 seconds is release-blocking is a team decision (D-09).
- Capture → analysis → recommendation → save → map works offline after setup, and export opens correctly in QGIS.
- Data isolation, secure session behavior, transaction rollback, profile provenance and safe backup/restore/deletion are verified.
- Native installation and the main journey pass on at least one Android and one iOS device; selected OS minimums are documented accurately.
- Test evidence records app build/commit, device/OS, setup, steps, expected/actual result and date. No prefilled “Pass” is accepted as evidence.
- Signed tester artifacts, installation instructions, configuration placeholders and data-preserving recovery instructions are available. Do not prescribe uninstall-based rollback while claiming local data is preserved.
- Remaining model limitations are visible to users; release-blocking decisions in §15 are resolved and the course demonstration is signed off.

## 13. Delivery sequence and team ownership

| Milestone | Product outcome | Exit evidence |
| --- | --- | --- |
| M0 — Resolve feasibility and model gaps | Review PRD/module map; choose compatible native baseline; confirm optical license and numerical model plan | Both-platform feasibility build, dependency notes, approved profile/algorithm specification or explicitly labeled research-only milestone |
| M1 — Local foundations | Account session, database/migrations, five seed profiles and repository isolation | Offline relaunch, schema/seed and two-account tests |
| M2 — Complete assessment slice | Real capture/GPS → optics → manual confirmation → HSI → atomic save/history | Normal/error demonstrations plus reproducible scoring and rollback evidence |
| M3 — Field records and GIS | Map/offline preparation, detail/notes/delete and GeoJSON sharing | Airplane-mode GIS workflow and QGIS import |
| M4 — Optional cloud completion | Profile updates, opt-in backup, restore and deletion lifecycle | Ownership, retry, restore/photo absence and conflict tests |
| M5 — Release validation | Full device, field, security and performance verification | Release gate in §12.3 and completed documentation |

No dates or effort estimates are committed here; confirm available devices, macOS/iOS access, semester deadline and team capacity before scheduling.

| Member | Baseline ownership from final report | Cross-team coordination |
| --- | --- | --- |
| Busque, Eon Maxell P. | F-04 HSI engine, F-05 local records/data layer, F-07 GeoJSON export | Define scoring/profile contract with Cuasay; provide save/query contracts to UI/map and sync |
| Cuasay, Genesis Jim C. | F-01 identity, F-03 optics, F-08 profiles, F-09 backup | Lead optical/model input integrity, secure backend policies, integration/security test setup |
| San Gil, Hubert Ross O. | F-02 capture UI, F-06 map, navigation and UI/UX | Integrate domain states into screens; device usability/E2E evidence and document compilation |

Ownership assigns a primary maintainer; interfaces and end-to-end acceptance remain shared responsibilities. LA2 worksheet assignments are academic documentation tasks and do not replace these whole-product deliverables.

## 14. Risks and mitigations

| Risk | Consequence | Mitigation / decision owner |
| --- | --- | --- |
| Incomplete numeric SI profiles | Plausible-looking but scientifically unsupported rankings | Cuasay + Busque: approve the cited curves and assumptions A-1 to A-3 in docs/SCIENCE_MODEL.md before ranking acceptance |
| Two-factor HSI produces frequent ties in benign fresh water | Ranks 1–3 may be equally suitable | Show ties as equally suitable; never present rank 1 of a tie as better |
| Phone lighting/white balance and ROI mismatch | Inconsistent FU or false confidence | Cuasay + San Gil: guided capture, deterministic ROI mapping and multi-device reference tests |
| Native package/OS incompatibility or unavailable iOS build access | Development blockage or loss of a promised platform | Team: early both-platform feasibility spike and exact compatible version selection |
| Tile-provider restrictions or caching limitations | Offline-map promise cannot be fulfilled | San Gil: choose a permitted provider and verify offline mode on both platforms before commitment |
| Cloud conflict/deletion ambiguity | Lost edits, resurrected records or duplicate backups | Cuasay + Busque: specify revisions/deletion precedence and exercise multi-device scenarios |
| Local account isolation omitted | Exposure or upload of another user's records | Cuasay + Busque: owner-scoped repositories, sync queues and direct-access tests |
| Device loss, no cloud photos, full disk | Irrecoverable photos or unsynced surveys | Team: accurate backup messaging, storage management and tested non-destructive failures |
| Documentation describes finished features before implementation | Misleading grading/release claims | All: track planned/implemented/verified separately and attach real evidence |

## 15. Open decisions and proposed defaults

These are targeted decisions for the relevant implementation slice; they do not prevent building independent foundations. A scientific blocker may permit an explicitly labeled prototype, but not an accepted real-world recommendation release.

| ID | Decision | Current baseline / proposed direction | Resolve before |
| --- | --- | --- | --- |
| D-01 | Exact numeric temperature/salinity/FU/turbidity SI curves, endpoint behavior and authoritative sources | **Proposed resolution (#85):** cited temperature and salinity curves; FU and turbidity not scored; `HSI = (SI_T × SI_S)^(1/2)` — see [docs/SCIENCE_MODEL.md](docs/SCIENCE_MODEL.md). Open: approve assumptions A-1 to A-3 (A-3: one current reading stands for site conditions) | HSI implementation acceptance; Busque + Cuasay |
| D-02 | Optical upstream repository/license, algorithm equations, hue convention, glare/shadow thresholds, minimum usable ROI and turbidity formula | **Proposed resolution (#85):** own TypeScript WACODI implementation (no upstream fork; all usable code is GPL-3.0), Novoa 2013 FU table, no turbidity in v1, reference protocol — see [docs/SCIENCE_MODEL.md](docs/SCIENCE_MODEL.md). Open: Display P3 decoding (O-3), physical FU scale (O-4), field check of the tile rules' limits (O-5) | Optical implementation acceptance; Cuasay |
| D-03 | Framework/library versions and achievable OS minimums | Report's RN 0.79/API 24/iOS 15.1 stack is unverified; choose a compatible set using current official docs and builds | Native scaffold; team |
| D-04 | Offline tile provider, legal caching support, storage budget and map API costs | Report proposes provider-compatible tiles; avoid promising arbitrary public-tile bulk download | Offline-map implementation; San Gil |
| D-05 | Local offline identity/logout/revocation lifecycle | **Proposed resolution (#86):** no offline expiry; offline logout ends access and keeps records private per account; rejected refresh pauses cloud work without locking local records — see [docs/DATA_POLICY.md](docs/DATA_POLICY.md) §1. Open: P-2 (signOut scopes, error classes) | Identity module contract; Cuasay + Busque |
| D-06 | Cloud conflict, revision, deletion/tombstone retention and clock policy | **Proposed resolution (#86):** server revisions with compare-and-set uploads; later clamped edit time wins for notes and the losing text stays visible; deletion beats edits; content-free tombstones kept for the account's lifetime — see [docs/DATA_POLICY.md](docs/DATA_POLICY.md) §4–§5. Open: P-4 (clock clamp test) | Sync schema/implementation; Cuasay + Busque |
| D-07 | Defaults and provenance of manual values | **Proposed resolution (#86):** per-parameter source `measured` or `assumed` (28 °C / 0 ppt), nothing preselected, no water-body default, source stored and shown on every result — see [docs/DATA_POLICY.md](docs/DATA_POLICY.md) §2 | Parameter-entry UI and data schema; team |
| D-08 | Consent text, data retention and account-deletion procedure | **Proposed resolution (#86):** opt-in backup, no analytics, backup epoch for clearing cloud copies, in-app deletion request completed by an administrator, draft copy — see [docs/DATA_POLICY.md](docs/DATA_POLICY.md) §6. Open: P-1 (processing time, inbox), P-3 (copy and RA 10173 review) | Account lifecycle and distribution; team |
| D-09 | Devices, target record volume, usability and performance protocol | One physical Android and iPhone minimum; select mid-range timing device and dataset size; §9 adds a proposed p95 measurement; decide whether the TC-016 ≤ 3 s target is release-blocking | Performance/release sign-off; team |
| D-10 | Model/profile snapshot format and restore fidelity | **Proposed resolution (#86):** immutable, never-deleted profile versions; each recommendation stores its profile version, component SIs, unrounded HSI, class code, rank and tie flag; results never recalculated — see [docs/DATA_POLICY.md](docs/DATA_POLICY.md) §3 | Survey schema; Busque + Cuasay |
| D-11 | Broader cost/platform feasibility and delivery date | Free-tier/open-source preference from report; native maps, iOS tooling and distribution may require additional access or accounts | Schedule/distribution commitment; team |
| D-12 | Whether to write GPS EXIF tags into captured photos | Report §3.6 mentions EXIF/geotag handling; coordinates are stored on the survey regardless. Embedding GPS exposes location if photos are shared | Capture implementation; San Gil + Cuasay |

## 16. Change control

Keep F-01–F-09 IDs stable and reference them in issues, module specifications, tests and pull requests. Review the capability map and unresolved decisions before writing separate module specs or code. Update this PRD when scope, model rules, platform support or acceptance conditions change, and reconcile affected final-report sections. Completion requires working software and evidence; editing this document alone does not complete a feature.

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | December 5, 2026 | Initial whole-product requirements draft derived from the Final Project Word report and LA2 handoff; unresolved decisions and proposed gap closures identified |
| 0.2 | December 6, 2026 | Accuracy review against the Word/PDF report, handoff and local working copy: noted the uncommitted `ISDA/` scaffold; corrected misattributed defaults, NFR-02 scope, carp local name and sync cursors; labeled export photo-path omission and restore merge rules as proposed; restored the report's trapezoid SI baseline; clarified that sign-in is required; corrected component-name mapping; clarified release-gate pass criteria; added TC-008 evidence to D-01 and new decision D-12 (EXIF geotags) |
| 0.3 | December 6, 2026 | Renamed the product from Project ISDA to Linaw and the full name to "Image-based Water Assessment and Fish Habitat Suitability Mapping System" after adviser feedback that the old name implied fish-species identification. The `ISDA/` scaffold folder, repository name and issue markers are unchanged. |
| 0.4 | December 6, 2026 | Proposed science model from issue #85 ([docs/SCIENCE_MODEL.md](docs/SCIENCE_MODEL.md)): own WACODI implementation and Novoa 2013 FU table for F-03; no turbidity in v1; F-04 HSI over temperature and salinity only with cited piecewise-linear curves and a tie flag; data, validation, export and risk entries updated; D-01 and D-02 marked proposed-resolved pending team sign-off. Revised after the PR #101 review: single E_ill → E illumination adaptation, carp curves from the USFWS text instead of its seasonal graphs, corrected capture angle (≤ 40° from nadir), executable optical reference with asserted fixtures; ±1 FU restated as a validation target with an explicit denominator that counts rejected guided captures as misses |
| 0.5 | December 6, 2026 | Proposed data, sync and privacy policy from issue #86 ([docs/DATA_POLICY.md](docs/DATA_POLICY.md)): offline session and logout lifecycle (D-05), revisions, conflicts, tombstones and backup epoch (D-06), measured/assumed manual inputs (D-07), consent, retention, account deletion and draft copy (D-08), immutable profile versions and stored provenance (D-10). Marked proposed-resolved pending team sign-off and open items P-1 to P-5 |
