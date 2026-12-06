# Linaw data, sync and privacy policy

| | |
| --- | --- |
| Issue | #86, Decide data, sync and privacy policies (replaces #5, #15–#19) |
| Resolves | PRD decisions D-05 (offline identity), D-06 (conflicts and deletion), D-07 (manual-input defaults), D-08 (consent, retention and account deletion) and D-10 (result provenance) |
| Status | **Proposed, 2026-12-06.** Needs sign-off from Cuasay (identity, backup) and Busque (data layer) before #87, #88, #96 and #97 are accepted. Copy in §6 needs the whole team's review |
| Depends on | [SCIENCE_MODEL.md](SCIENCE_MODEL.md) (#85) for model versions, stored optical outputs and the HSI formula |
| Unblocks | #87 app shell and auth, #88 local database, #96 cloud backup, #97 privacy controls; #93 and #94 follow from §3 |

Every rule here was chosen on three tests:

- **No silent loss.** No user record is overwritten, recalculated, resurrected or deleted without the user having asked for it.
- **Offline first.** Nothing in the field needs a network after the first sign-in.
- **Buildable by 2026-12-08.** Where a richer design exists (live multi-device sync, a conflict-resolution screen), we pick the simpler rule and say what it costs.

## Summary

1. **Sessions.** A signed-in account stays usable offline with no time limit. Logging out works offline, ends local access at once and keeps that account's records hidden on the phone until it signs in again. Signing back in needs internet. Losing cloud authorization pauses backup but never locks the user out of their local records.
2. **Manual inputs.** Temperature and salinity each need an explicit source: **Measured** (the user enters a value) or **Assumed** (28 °C, 0 ppt). Nothing is preselected. Water-body type has no default. The source is stored and shown on every result.
3. **History.** Results are stored, never recalculated. Each recommendation keeps its component SIs, unrounded HSI, class, rank, tie flag and the exact profile version it used. Profile versions are immutable and never deleted.
4. **Conflicts.** Only notes and deletion can change after a survey is saved, so only they can conflict. The server holds a revision number per survey, and uploads are compare-and-set. A stale note edit loses to the later edit by clamped edit time, and the losing text stays visible on the device that lost.
5. **Deletion.** Deletion beats any edit. A deleted survey leaves a content-free tombstone in the cloud for as long as the account exists, so an offline device can never bring it back.
6. **Privacy.** Backup is off until the user opts in. Photos never leave the phone except in a share the user starts. Clearing cloud backups bumps a per-account backup epoch, which turns backup off on every other device instead of letting them re-upload. Account deletion is an in-app request that an administrator completes.

The data fields these rules need are collected in §7. The PRD changes are listed at the end.

---

## 1. Offline session and shared-device logout (was #5, D-05)

### 1.1 States

The app is always in exactly one of these states:

| State | Local records | Cloud (backup, restore, profile updates) | How it is entered |
| --- | --- | --- | --- |
| **Signed out** | None visible | None | Fresh install, explicit logout |
| **Signed in** | Active account's only | Allowed | Online sign-in, or relaunch with a stored session |
| **Signed in, cloud paused** | Active account's only | Paused; a banner asks the user to sign in again | The server rejected the refresh token (§1.4) |

There is never more than one active account. "Offline" is not a state: a signed-in account that has no network simply has its cloud work queued.

### 1.2 Offline access

- After one successful online sign-in, the account opens offline on every relaunch, **with no expiry.** Field trips can last weeks, and an expiry that locks a user out of their own records in the field is worse than the risk it removes. The phone's own lock screen is the protection (see §6.4 for how we say this to the user).
- An expired **access** token is not a reason to block anything local. It only means the next cloud call must refresh first.
- The secure store holds, per account: user ID, email and the Supabase session. The local database is not encrypted in v1 (PRD non-goal), so this separation is between app accounts, not against someone who has the unlocked phone or a rooted device.

**Rejected:** a 30-day offline limit. It adds a lockout path in the field and does not protect a lost phone, whose database is readable anyway.

### 1.3 Logout

Logout works offline and runs in this order, so a crash midway never leaves the old account reachable:

1. Stop the sync worker for the account and bump the worker generation (§1.5). Discard any in-flight response that arrives after this.
2. Remove the active-account pointer and that account's tokens from secure storage.
3. Return to the sign-in screen.
4. If online, ask Supabase to revoke this session's refresh token (`signOut({ scope: 'local' })`). If offline, skip it: the token is already gone from the phone, and the server copy cannot be revoked until the user signs in again. This delay is a known limitation.

What stays on the phone:

- The account's surveys, photos, pending uploads and deletion intents stay in the local database, tagged with its owner ID and invisible to anyone else. They resume when the same account signs in again.
- The sign-out dialog offers a second, destructive option: **"Sign out and remove from this phone".** It deletes the account's surveys, photos, queues and per-account settings in one go. If any change is not yet backed up, the dialog says how many and that they will be lost.

**Signing back in needs internet**, because the tokens are gone. The sign-out dialog says so, because a user who signs out in the field cannot get back in until they are online.

### 1.4 Losing cloud authorization

Two kinds of refresh failure must be told apart:

| Failure | Examples | Behaviour |
| --- | --- | --- |
| **Transient** | No network, timeout, 5xx, DNS | Keep the session, retry on the backoff in F-09 |
| **Rejected** | `invalid_grant`, refresh token revoked or reused, user deleted, 401 after a refresh | Enter **Signed in, cloud paused.** Keep full local access. Stop the sync worker. Show "Sign in again to back up" in Settings and on the sync status |

From *cloud paused*, the user signs in with a password online:

- **Same user ID:** clear the paused state and resume the queue.
- **Different user ID:** this is an account switch. The old account is logged out as in §1.3 (its data kept) and the new one becomes active.

**The scaffold breaks this.** `AuthService.initialize` clears the cached session on every auth event with no session, which includes the `SIGNED_OUT` event supabase-js emits after a failed refresh. That would log the user out of their local records when cloud auth fails. #87 must handle refresh failure explicitly and only clear the session on an explicit logout.

### 1.5 Account switch and background work

- Every local query takes the owner ID from the active account, never from a caller (PRD §10).
- Every sync item stores its owner ID. Before each batch the worker checks that the item's owner, the active account and the user ID in the cloud session are the same. If any differs, it stops without sending.
- The worker carries a **generation number**, which goes up on logout, account switch and entering *cloud paused*. A response from an older generation is thrown away without changing local state. This is safe because uploads are idempotent (§4.3): a thrown-away success is simply resent later.
- Per-account metadata (`last_sync_at`, backup enabled, backup epoch) is keyed by owner ID. Nothing sync-related is global.

---

## 2. Manual-input defaults and provenance (was #15, D-07)

The design system already settled the controls (DESIGN_SYSTEM, `SourceChoice`); this section makes them a data rule.

### 2.1 Rules

- **Temperature and salinity each need a source,** chosen by the user each time, with nothing preselected:
  - **Measured:** the user enters a value with the stepper. Valid ranges are 0–45 °C and 0–40 ppt (PRD §7.2).
  - **Assumed:** the value is fixed at **28 °C** (temperature) or **0 ppt** (salinity), shown with the `AssumedChip` and cannot be edited. To use any other value, the user picks Measured.
- **"Measured" means the user read it from an instrument or a trusted source.** The app never claims it measured anything, and never uses the words "sensor" or "reading" for a manual value.
- **Water-body type** (`pond`, `river`, `lake`, `coastal`) has no default and must be chosen. It is not scored. If the user picks **coastal** and Assumed 0 ppt, the salinity field shows a hint: "Coastal water is usually brackish or salty. Measure salinity if you can." The hint does not block.
- **No last-used values.** A value carried over from the last site is a hidden default. **Rejected** for that reason.
- "See suitability" stays disabled until all three are chosen.

### 2.2 Stored fields

| Field | Values |
| --- | --- |
| `water_temp_c` | Number, 0–45 |
| `water_temp_source` | `measured` \| `assumed` |
| `salinity_ppt` | Number, 0–40 |
| `salinity_source` | `measured` \| `assumed` |
| `water_body_type` | `pond` \| `river` \| `lake` \| `coastal` |

All five are required, have no column default in SQLite or Postgres, and are immutable after save. An `assumed` row must hold exactly the assumed value (a CHECK constraint), so a mismatch is impossible.

### 2.3 What the user sees

- Results, survey detail, map callouts and GeoJSON exports show the source next to each value.
- If either value is assumed, the results screen adds, above the limitations note: "Based on an assumed temperature or salinity, not a measurement. Measure both for a result that fits this site."

---

## 3. Historical results and profile versions (was #16, D-10)

### 3.1 Results are never recalculated

A saved survey keeps the result it was given. Profile updates, model updates, notes edits and restore do not change any stored score, class, rank or tie flag. v1 has no "rescore" action; a new score means a new assessment.

### 3.2 What each saved result stores

On the **survey**:

- `hsi_model_version` (`hsi-ts-1`) and `optics_model_version` (`optics-wacodi-1`);
- the optical outputs: `fu_class`, `hue_angle`, `illumination` (`sunny` \| `overcast`), `glare_ratio`;
- the manual inputs and their sources (§2.2).

On each of the five **recommendations**:

- `species_id` and `profile_version`, the exact profile row used;
- `si_temperature`, `si_salinity`, `hsi_score`, all unrounded;
- `suitability_class` as a code (`highly`, `moderately`, `marginally`, `unsuitable`), not display text;
- `rank` and `tied`.

Display rounding (2 decimals) and wording happen at render time. Storing codes rather than labels means a wording change never rewrites history.

### 3.3 Profiles are versioned, not edited

- A profile is identified by `(species_id, profile_version)`. Each version, with its breakpoints and citations, is **immutable once published**, locally and in the cloud master table.
- An update adds a new version and moves the "current" pointer. Old versions stay. This is what makes "old saved results retain their original interpretation" (F-08 acceptance) true by construction.
- Master profiles cannot be deleted. A database trigger rejects `UPDATE` and `DELETE` on published versions, even for administrators. A profile can be retired (`retired_at`), which stops it being offered for new assessments but keeps it for history. v1 always needs exactly five current profiles, so retirement requires a replacement in the same update.
- A downloaded update is accepted only if every version is higher than the current one for that species and the whole set of five passes validation; otherwise nothing changes (F-08).

### 3.4 When a result is older than today's profile

Survey detail says, for example: "Scored with the Tilapia profile v1 and model hsi-ts-1. The current profile is v2. This result has not been recalculated."

A restored survey always arrives with the profile versions it refers to (§4.6), so curve detail is always available for it.

### 3.5 Photos

| `photo_status` | Meaning | Shown as |
| --- | --- | --- |
| `present` | The file is on this phone | The photo |
| `missing` | It should be here but the file is gone (cleared storage, failed copy) | "Photo not found on this phone" |
| `not_backed_up` | Restored from the cloud, which never holds photos | "Photo not available — backups don't include photos" |

FU, hue angle and every stored number still show without the photo. A new survey cannot be saved without a `present` photo (F-05).

### 3.6 Scaffold schema

The scaffold already creates its tables (four-number profiles, turbidity, `Excellent/Good/Fair/Poor`) and records them as `schema_version = 1`, so team phones may hold version 1 databases. Its migration step only rewrites the version number. The schema in this document is therefore **version 2**, reached by a real migration:

- **Detection.** No `app_meta` table means a fresh install: create version 2 directly. `schema_version = 1` means run the v1→v2 migration. A version higher than the app knows stops startup with a "This data was made by a newer version of Linaw" error and touches nothing.
- **v1→v2, in one transaction:**
  1. Rename the four v1 tables to `legacy_v1_species_profiles`, `legacy_v1_surveys`, `legacy_v1_survey_recommendations` and `legacy_v1_app_meta`. Every row, including incomplete drafts with null temperature or salinity, is kept exactly as it was.
  2. Create the version 2 tables, seed the five `hsi-ts-1` profiles, and copy `owner_uid`-scoped settings that still apply.
  3. Set `schema_version = 2`.
- **v1 surveys are not converted.** They were scored with uncited scaffold profiles and an old class scale, and many lack inputs, so they cannot carry the provenance §3.2 requires. They are excluded from History, the map, export and backup. Settings shows "N surveys from a test build", with a JSON export and a confirmed delete. Nothing removes them otherwise.
- **Failure.** If any step fails, the transaction rolls back, the database stays at version 1 and the app reports the error. It never wipes or recreates the database to recover (F-05).
- **Test (#88):** migrate a populated version 1 database containing a complete survey, an incomplete draft, recommendations and a non-default `app_meta` row. Check that the version is 2, every v1 row is in the legacy tables unchanged, the new tables are seeded, a forced failure midway leaves version 1 intact, and running the migration twice is harmless.

From version 2 on, every schema change gets a new version number and its own tested migration; migrations never drop user data.

---

## 4. Conflict revisions, acknowledgment and clocks (was #17, D-06)

### 4.1 What can conflict

A survey's assessment is immutable after save (F-05). Only two things change later: **notes**, and **deletion**. So a conflict is either two devices editing the same survey's notes, or an edit meeting a deletion (§5). Nothing else needs merging.

v1 backup is a backup, not live sync. Devices do not pull each other's changes in the background; they see them on **Restore** (§4.6) or when one of their own uploads meets a newer server copy.

### 4.2 Revisions

| Field | Where | Meaning |
| --- | --- | --- |
| `server_rev` | Cloud | Integer set by the server, `+1` on every accepted write to the survey, including deletion |
| `base_rev` | Local | The last `server_rev` this phone saw for the survey; null if never uploaded |
| `local_rev` | Local | Integer, `+1` on every local change to the survey (creation is 1) |
| `acked_rev` | Local | The highest `local_rev` the server has acknowledged |
| `device_id` | Local | Random UUID created once per installation |
| `notes_edited_at` | Both | Device UTC time of the last notes edit, clamped by the server (§4.4) |

A survey needs upload when `local_rev > acked_rev`.

### 4.3 Upload: compare-and-set through one function

Uploads call a Postgres function, `backup_put(survey, base_rev, device_id, local_rev, epoch)`. **Not a plain upsert**, which cannot tell a stale write from a fresh one (PRD F-09 warns about this). How the database enforces that every write goes through these functions is in §4.7.

The server checks these in order:

| Server finds | Result | `server_rev` |
| --- | --- | --- |
| Epoch older than the account's | `backup_cleared` (§6.3) | unchanged |
| Same `(device_id, local_rev)` as the last applied write | A retry. Return the original result again | unchanged |
| Tombstone | `deleted` (§5) | unchanged |
| No row | Insert. `applied` | 1 |
| Row with `server_rev = base_rev` | Apply the notes change. `applied` | +1 |
| Row with `server_rev ≠ base_rev`, and the incoming `notes_edited_at` is later | Apply. `applied` | +1 |
| Row with `server_rev ≠ base_rev`, and the incoming edit is not later | Keep the server copy. `superseded`, returning the server row | unchanged |

The retry row makes uploads idempotent: the server stores the last applied `(device_id, local_rev)` per survey and answers a resend without writing twice.

### 4.4 Clocks

- **The server clock orders writes.** `server_rev` and `server_updated_at = now()` are set only by the server.
- **Device time is used only to compare two note edits.** The server clamps it: an incoming `notes_edited_at` later than `now() + 5 minutes` is replaced by `now()`, so a phone with a clock set in the future cannot win every conflict.
- **Ties** (equal `notes_edited_at`) keep the server copy. Repeating the same upload then always gives the same answer.
- A phone whose clock is behind will lose note conflicts it should have won. We accept this, and the losing text stays visible (§4.5).
- `captured_at` is the device's UTC time at capture. It is informational and never used to order anything.

### 4.5 Acknowledgment and edits during upload

**A response acknowledges exactly one revision: the `(survey_id, device_id, local_rev)` that was sent,** which the server echoes back as `submitted_rev`. The phone may have moved on by the time the response arrives, so it applies the response in one SQLite transaction that first re-reads the survey's current `local_rev`:

| Outcome | Local is still at `submitted_rev` | User edited during the upload (`local_rev > submitted_rev`) |
| --- | --- | --- |
| `applied` | `acked_rev = submitted_rev`, `base_rev` = new `server_rev`. Synced | `acked_rev = submitted_rev`, `base_rev` = new `server_rev`. Stays pending; the newer edit goes in the next batch and matches `base_rev` |
| `superseded` | Replace the notes with the server's, keep the losing text in `superseded_notes`, `base_rev` = server's `server_rev`, `acked_rev = submitted_rev`. Synced | **Keep the newer local notes and leave them pending.** `acked_rev = submitted_rev`; `base_rev` is **not** advanced. The next upload is decided again by the edit-time rule against the server copy. The submitted (older) text is dropped, because the user has already replaced it |
| `deleted` | Delete locally (§5.2) | Delete locally; deletion beats edits whatever the revision (§5.2) |
| `backup_cleared` | §6.3 | §6.3 |

Notes on the table:

- `acked_rev` never goes backwards. **For note-write outcomes only** (`applied` and `superseded`), a response whose `submitted_rev` is at or below the current `acked_rev` is a late duplicate and is ignored.
- `deleted` and `backup_cleared` are **never** dropped on the basis of `submitted_rev`, because they report a state of the survey or account, not of the revision that was sent; a repeat can legitimately carry an already-acknowledged revision. They are always applied by their own rules, both of which are idempotent: `deleted` by §5.2 (deleting a survey that is already gone does nothing), and `backup_cleared` by §6.3, keyed on the epoch (a response whose epoch the phone has already adopted does nothing).
- Only the response's own fields change. A response never overwrites local notes newer than `submitted_rev`.
- In the `superseded` case with no newer edit, survey detail shows: "These notes were replaced by a newer edit from another device." with **Use my notes** (which makes a new local edit) and **Dismiss**. No text is lost silently.
- A batch is up to 50 surveys (F-09). Each item has its own result, so a partial failure retries only the failed items.

### 4.6 Restore

Restore downloads the active account's backups **and tombstones** and merges by survey UUID:

| Local copy | Server copy | Outcome |
| --- | --- | --- |
| None | Live | Insert, with `photo_status = not_backed_up` |
| None | Tombstone | Nothing |
| No pending change | Live, newer `server_rev` | Take the server notes |
| Pending note change | Live | Keep the local change; the next upload resolves it by §4.3 |
| Any | Tombstone | Delete locally (§5.2) |
| Pending deletion intent | Live | Do not re-insert; the intent is sent next |

Restore never recalculates results (§3.1) and never inserts a record owned by another user. Each row is validated like any external input.

**Profile versions come with the survey.** A recommendation's foreign key needs its `(species_id, profile_version)` row to exist at insert time, and a restored survey may refer to a version this phone has never had. So, per batch:

1. Collect the profile versions the batch refers to that are not on the phone.
2. Download them from the cloud master table. They are immutable and never deleted (§3.3), so they are always there, and they are validated like a profile update.
3. In one SQLite transaction, insert the missing versions as non-current (`is_current = 0`), then the surveys and their recommendations.

If a version cannot be downloaded or fails validation, the surveys that need it are left out of this restore, counted in the summary ("3 surveys couldn't be restored. Try again later.") and picked up by the next restore. A restored recommendation never points at a missing profile and the foreign key is never relaxed.

### 4.7 Database permissions for backup writes

The rules in §4.3–§6.3 hold only if a client cannot bypass them with direct table writes. So:

- **Tables:** `survey_backups` and `backup_accounts` have RLS enabled. The `anon` and `authenticated` roles have `INSERT`, `UPDATE` and `DELETE` **revoked**. `authenticated` keeps `SELECT` with the policy `user_id = auth.uid()`, which Restore uses.
- **Functions:** `backup_put`, `backup_delete` and `backup_clear` are `SECURITY DEFINER`, owned by the table owner, with `SET search_path = ''` and schema-qualified names. `EXECUTE` is revoked from `public` and `anon` and granted to `authenticated` only.
- **Owner inside the functions:** the owner is `auth.uid()`, read inside the function. No function takes a user ID argument. A null `auth.uid()` raises an error. Every statement filters on `user_id = auth.uid()`, and a survey ID that exists under another user is an error, not an overwrite. This replaces RLS inside the function, because a definer function owned by the table owner is not subject to RLS.
- **Inputs:** each function validates its payload with the PRD §7.2 rules (ranges, enums, five recommendations, notes ≤ 500) before writing.
- **`account_deletion_requests`:** RLS with `INSERT` allowed when `user_id = auth.uid()` and `SELECT` of own rows; no `UPDATE` or `DELETE` for `authenticated`.
- **Profiles:** `species_profiles` gives `authenticated` `SELECT` only; writes are by the administrator role, and published versions are protected by the trigger in §3.3.

**Acceptance checks (#96, PRD AT-09),** run with two test accounts A and B through the public API using each one's own token:

| Check | Expected |
| --- | --- |
| A calls `backup_put`, `backup_delete`, `backup_clear` on A's surveys | Succeed |
| A inserts, updates or deletes `survey_backups` or `backup_accounts` directly | Denied |
| A calls `backup_put` with a survey ID that B already backed up | Error; B's row unchanged |
| A calls `backup_delete` on B's survey ID | No effect on B's row |
| A selects `survey_backups` | Only A's rows and tombstones |
| `backup_clear` by A | B's rows and epoch unchanged |
| Any function called with the `anon` key and no session | Denied |
| A updates or deletes a published `species_profiles` row | Denied |
| A inserts a deletion request for B's user ID | Denied |

---

## 5. Tombstones and delete-versus-edit (was #18, D-06)

### 5.1 Local deletion

In one SQLite transaction:

1. delete the survey and its five recommendations;
2. if backup has ever been enabled for this account, or the survey has ever been in the cloud (`base_rev` not null, which includes every restored survey), insert a **deletion intent** `(owner_uid, survey_id, deleted_at, state)`.

Then delete the photo file. If that fails, the orphan-photo sweep removes it later (F-02), because a photo no survey refers to is garbage.

Deletion intents:

- survive restarts, logout and backup being turned off;
- are sent whenever their account is signed in and online, **even with backup off**, because they remove data from the cloud rather than add to it;
- are sent only for their own owner (§1.5);
- replace any pending upload for the same survey, so the queue sends the delete and not a now-pointless note change;
- are removed only when the server acknowledges them.

### 5.2 Deletion beats edits

**A deletion wins over any note edit, whatever the timestamps.** Deleting needs an explicit confirmation, the assessment itself cannot be edited, and a deleted survey that comes back is the failure the PRD names (F-09 acceptance).

So, when a phone learns a survey was deleted elsewhere (an upload answered `deleted`, or a tombstone in Restore), it deletes its own copy, photo included, and drops any pending note change. Afterwards it shows one summary, not a dialog per survey: "2 surveys deleted on another device were removed from this phone."

UUIDs are never reused. A survey deleted by mistake cannot be undeleted in v1; reassessing makes a new survey.

### 5.3 Cloud tombstones

- `backup_delete(survey_id, deleted_at, epoch)` turns the row into a tombstone, **or creates one if no row exists yet.** That second case covers a phone that deletes a survey while another device's upload of it is still queued.
- A tombstone keeps only `id`, `user_id`, `deleted_at`, `server_rev` and `server_updated_at`. Coordinates, notes, inputs and results are set to null in the same statement.
- **Tombstones are kept for as long as the account exists.** A phone can be offline indefinitely (§1.2) and still hold a pending upload of the deleted survey, so any shorter retention would allow a resurrection. A tombstone holds no survey content, so keeping it has no privacy cost.
- Tombstones are removed only by clearing cloud backups (§6.3) or deleting the account (§6.5).

---

## 6. Privacy, consent, retention and account deletion (was #19, D-08)

This section states what Linaw does and gives the draft wording. **It does not certify compliance with RA 10173 (Data Privacy Act of 2012).** The team reviews the wording before distribution (PRD §10).

### 6.1 What is kept where

| Data | On the phone | In the cloud (Supabase) | Leaves via export or share |
| --- | --- | --- | --- |
| Email and sign-in session | Secure storage | Supabase Auth, always (sign-in is required) | Never |
| Photos | App-private storage | **Never** | Only if the user shares a photo |
| Location, capture time, inputs, results | App database | Only with backup on | In GeoJSON exports |
| Notes | App database | Only with backup on | In GeoJSON exports |
| Device-private photo paths | App database | Never | Never (F-07) |
| Deletion tombstones | Until acknowledged | For the account's lifetime, with no content (§5.3) | Never |

v1 sends **no analytics and no crash reports.** Diagnostic logs stay on the phone and leave out tokens, coordinates, notes and photos (NFR-09). Writing GPS into photo EXIF is a separate decision (D-12).

### 6.2 Consent

- **First use** explains what is collected before sign-up (PRD §5.1).
- **Camera and precise location** are requested when the user first captures, with a reason (PRD §8).
- **Backup is off until the user turns it on,** and turning it on shows its own explanation and needs a confirming tap. Declining never limits assessment.
- **Turning backup off** stops future uploads and keeps queued changes, which go out if it is turned on again. It does not delete anything from the cloud; that is a separate action (§6.3), and the toggle's explanation says so.

### 6.3 Clearing cloud backups

The problem: if another phone on the same account still has backup on, it will upload its surveys again straight after the clear. The rule:

- Each account has a **backup epoch** in the cloud, an integer. Every upload and delete carries the epoch the phone last saw.
- **Clear cloud backups** calls `backup_clear()`, which removes every backup row and tombstone for the account and increments the epoch, in one transaction (permissions in §4.7).
- The phone that cleared turns its own backup **off** and resets its surveys to never-uploaded. Local records are unchanged.
- Any other phone's next call returns `backup_cleared`. That phone turns its backup off, resets its surveys to never-uploaded, drops its deletion intents (nothing is left to delete) and says: "Cloud backups for this account were deleted from another device. Backup is now off on this phone. Your surveys here haven't changed."
- Turning backup on again on any phone fetches the new epoch and uploads that phone's surveys. This is the explicit re-upload choice F-09 asks for.

Clearing makes no tombstones, so it never deletes surveys from other phones. That is the difference from deleting a survey. It follows that a survey deleted on phone A but still on phone B goes back to the cloud if B turns backup on again. That is correct: it still exists on B, and B's user chose to back it up.

### 6.4 Lost or shared phone

The app says, without overstating:

- Records on the phone are protected by the phone's lock, not by encryption in Linaw.
- Linaw cannot wipe a lost phone remotely.
- **Sign out other devices** (Settings, online only; `signOut({ scope: 'others' })`) stops a lost phone from backing up or restoring. It does not remove records already on that phone.
- Photos exist only on the phone that took them. A lost phone loses its photos.

### 6.5 Account deletion

- **Settings → Delete account** explains the effects and, on confirmation, inserts a row in `account_deletion_requests (user_id, requested_at, status)`. RLS lets a user insert and read only their own row. The service-role key never ships in the app.
- An administrator deletes the Supabase user, which cascades to every backup row, tombstone and the backup epoch. **The team must agree a processing time**; the draft says 30 days. The address in the copy is a placeholder until the team names a monitored inbox.
- The request does not touch the phone. The dialog offers "Also remove my data from this phone" (§1.3). Otherwise the records stay until the user removes them or uninstalls.
- After the deletion is processed, the phone's next refresh is rejected and it enters *cloud paused* (§1.4). Local records stay readable.
- Requests are kept only for as long as needed to show they were done (a short audit record of user ID, request time and completion time).

### 6.6 Retention

| Data | Kept until |
| --- | --- |
| Local surveys and photos | The user deletes the survey, removes the account from the phone, or uninstalls the app (which removes everything, with no recovery) |
| Cloud backups | The user deletes the survey, clears cloud backups or deletes the account |
| Cloud tombstones | Cloud backups are cleared or the account is deleted |
| Supabase account | The deletion request is processed |
| Exports | Outside Linaw's control once shared |

### 6.7 Draft copy

The team reviews this wording. Button labels follow the design system's one-label-per-intent rule.

**First use, "Your data" panel:**
> Linaw saves your surveys on this phone: the photo, its location and time, the values you enter, your notes and the results. You need an account to sign in, so your email is stored with our sign-in provider, Supabase. Nothing else leaves your phone unless you turn on backup or share an export.

**Backup opt-in:**
> **Back up surveys?** Linaw will upload your surveys' locations, times, values, notes and results to your account, so you can restore them on another phone. Photos are never uploaded. You can turn this off at any time. Turning it off doesn't delete what's already backed up.
> Buttons: **Turn on backup** · **Not now**

**Sign out (action sheet):**
> Your surveys stay on this phone, hidden until you sign in again. You'll need internet to sign back in. *[If changes are unsynced:]* 3 changes haven't been backed up yet. They'll be backed up after you sign back in.
> Actions: **Sign out** · **Sign out and remove from this phone** (destructive) · **Cancel**

**Sign out and remove from this phone (confirmation):**
> This deletes this account's 42 surveys and their photos from this phone. *[If unsynced:]* 3 changes haven't been backed up and will be lost. This can't be undone.
> Actions: **Remove from this phone** (destructive) · **Cancel**

**Clear cloud backups (confirmation):**
> This deletes all your backed-up surveys from the cloud and turns backup off on every phone signed in to this account. Surveys on your phones aren't affected. This can't be undone.
> Actions: **Delete cloud backups** (destructive) · **Cancel**

**Delete account (confirmation):**
> We'll delete your account, your email and all your cloud backups within 30 days. Surveys on this phone stay here unless you remove them. You'll receive a confirmation at your account email. Questions: [team inbox].
> Toggle: **Also remove my data from this phone**
> Actions: **Request deletion** (destructive) · **Cancel**

**Export (before sharing):**
> This file contains the exact locations and notes of the surveys you selected. Once you share it, Linaw can't protect or delete it. Photos aren't included.

**Cloud paused banner:**
> Sign in again to back up. Your surveys on this phone are safe.

**Lost phone (Settings, under "Sign out other devices"):**
> Stops other phones from backing up or restoring your surveys. It can't remove surveys or photos already saved on them.

---

## 7. Fields these rules need

For #88 (local) and #96 (cloud). Physical types and indexes stay in those issues.

**Local `surveys`** add or change: `water_temp_source`, `salinity_source`, `illumination`, `fu_class`, `hsi_model_version`, `optics_model_version`, `photo_status`, `notes_edited_at`, `local_rev`, `acked_rev`, `base_rev`, `superseded_notes`, `sync_state` (`never` \| `pending` \| `syncing` \| `synced` \| `failed`). Drop `turbidity_index`.

**Local `recommendations`** add: `profile_version`, `si_temperature`, `si_salinity`, `tied`. `suitability_class` becomes the four codes in §3.2. Foreign key to `(species_id, profile_version)`.

**Local `species_profiles`** keyed by `(species_id, profile_version)`, with breakpoint lists, citations, `published_at`, `retired_at` and an `is_current` flag. No `ON DELETE CASCADE` from profiles to recommendations: a profile version referenced by a result can never be removed.

**Local `deletion_intents`:** `owner_uid`, `survey_id`, `deleted_at`, `state`, `attempts`, `last_error`.

**Local `account_meta`** keyed by `(owner_uid, key)`: `backup_enabled`, `backup_epoch`, `last_sync_at`. **Local `app_meta`:** `schema_version` (2, §3.6), `device_id`. **Local `legacy_v1_*`:** the renamed scaffold tables, kept unchanged (§3.6).

**Cloud `survey_backups`:** the survey and its recommendations as above, plus `user_id`, `server_rev`, `server_updated_at`, `deleted_at`, `last_device_id`, `last_local_rev`. Written only through `backup_put`, `backup_delete` and `backup_clear`, enforced by the grants in §4.7.

**Cloud `backup_accounts`:** `user_id`, `epoch`. **Cloud `account_deletion_requests`** as in §6.5. **Cloud `species_profiles`** keyed by `(species_id, profile_version)` with the immutability trigger in §3.3.

## 8. Open items

| ID | Item | Owner | Blocks |
| --- | --- | --- | --- |
| P-1 | Agree the account-deletion processing time (draft: 30 days) and name a monitored inbox | Team | #97 |
| P-2 | Confirm the supabase-js version's `signOut` scopes (`local`, `others`) behave as §1.3 and §6.4 assume, and which refresh errors count as "rejected" (§1.4) | Cuasay | #87, #96 |
| P-3 | Review all §6.7 copy, and the first-use panel against RA 10173 consent expectations | Team | #97, release |
| P-4 | Confirm the 5-minute clock clamp (§4.4) with a test of a phone set an hour ahead | Cuasay + Busque | #96 acceptance |
| P-5 | Decide D-12 (GPS in photo EXIF), which §6.1 depends on | San Gil + Cuasay | #90 |

**Scaffold issues these rules expose** (for the owning issues, not this one):

- `AuthService.initialize` clears the offline session on any session-less auth event (§1.4) — #87.
- `AuthService.isValidPassword` demands upper case, lower case and a symbol, stricter than the PRD's letters-and-numbers rule — #87. *Resolved in #87: the app and Supabase both use the PRD rule (8+ characters, a letter and a number; see ISDA/README).*
- `uploadSurveyBackup` is a plain upsert that sets `updated_at` from the client at upload time, which loses the edit time and cannot detect a stale write (§4.3) — #96.
- `subscribeToSurveyBackups` opens a realtime channel that v1 does not need (§4.1) — #96.
- `sync_status` has two states and is global; it needs the per-survey fields in §4.2 and per-account metadata in §1.5 — #88.
- `runMigrations` only rewrites `schema_version` and the commented RLS SQL grants direct table writes; they need the v1→v2 migration in §3.6 and the grants in §4.7 — #88, #96.

## PRD changes this decision requires

These are applied in PRD v0.5 as a proposal and become final with team sign-off on #86:

- **F-01:** offline access has no expiry; logout works offline and offers "remove from this phone"; transient versus rejected refresh failures (§1).
- **F-04 / F-05:** manual inputs carry a `measured`/`assumed` source; results are never recalculated; per-recommendation profile version and component SIs (§2, §3).
- **F-08:** profile versions are immutable and never deleted (§3.3).
- **F-09:** compare-and-set uploads with server revisions; clamped edit-time rule for notes; deletion beats edits; permanent content-free tombstones; backup epoch for clearing (§4–§6).
- **§10:** no analytics or crash reporting in v1; account deletion by in-app request (§6).
- **§15:** mark D-05, D-06, D-07, D-08 and D-10 proposed-resolved, pending P-1 to P-5.
