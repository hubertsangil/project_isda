# Linaw cloud database (Supabase)

The cloud schema for backup, restore and species profiles (#96). The rules come from
[docs/DATA_POLICY.md](../docs/DATA_POLICY.md) §3.3 and §4–§6. Section numbers below refer to that file.

| Migration | What it adds |
| --- | --- |
| `20261207100000_species_profiles.sql` | `species_profiles`: versioned master profiles. The five `hsi-ts-1` v1 profiles are seeded and match `ISDA/src/services/seedProfilesV2.ts` exactly |
| `20261207100100_survey_backups.sql` | `survey_backups`, `backup_accounts` and the `backup_*` functions |
| `20261207100200_account_deletion_requests.sql` | `account_deletion_requests`, used by #97 |

## Applying the migrations

Apply them in filename order, once, to the team project. Either:

- **SQL editor:** paste each file into *Supabase dashboard → SQL Editor* and run it, oldest first.
- **CLI:** `npx supabase link --project-ref <ref>`, then `npx supabase db push`.

Then check two things:

- *Database → Tables*: `species_profiles` has 5 rows, and RLS is on for all four tables.
- *Authentication → Users*: give each administrator the admin claim. In the SQL editor, run
  `update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role": "admin"}' where email = '…';`
  The claim reaches the app at that user's next sign-in or token refresh. `app_metadata` can only be set
  with the service role, so users cannot give themselves this claim.

Never put the service-role key in the app, `.env` files or test fixtures (§4.7).

## Who can do what

| | Signed out (anon) | Signed-in user | Admin (`app_metadata.role = 'admin'`) |
| --- | --- | --- | --- |
| Read `species_profiles` | No | Every version | Every version |
| Publish a version or move the current pointer | No | No | Yes, through table writes |
| Edit or delete a published version | No | No | No. A trigger blocks it, even for the owner |
| Read `survey_backups`, `backup_accounts` | No | Own rows, tombstones included | Own rows |
| Write `survey_backups`, `backup_accounts` | No | Only through the `backup_*` functions | Same |
| `account_deletion_requests` | No | File and read own; nothing else | Same; completed with the service role |

## API for the app

Call these with `supabase.rpc(name, args)`. Each one takes the owner from the session (`auth.uid()`),
never from an argument, and checks its input. Times are ISO 8601 strings with a time zone.

### `backup_account()` → `{ epoch }`

Returns the account's backup epoch, and creates the account on first use. Call it when the user turns backup
on, and store the epoch per account (`account_meta.backup_epoch`). Every other call needs it.

### `backup_put(p_survey, p_base_rev, p_device_id, p_local_rev, p_epoch)` → result

`p_survey` is the survey and its results, using the same field names as the local v2 `surveys` table:

```json
{
  "survey_id": "uuid", "captured_at": "2026-12-05T08:30:00+08:00",
  "latitude": 14.6, "longitude": 121.05, "gps_accuracy_m": 6.5,
  "fu_class": 9, "hue_angle": 120.5, "illumination": "sunny", "glare_ratio": 0.12,
  "water_temp_c": 28, "water_temp_source": "assumed",
  "salinity_ppt": 2.5, "salinity_source": "measured", "water_body_type": "pond",
  "hsi_model_version": "hsi-ts-1", "optics_model_version": "optics-wacodi-1",
  "notes": "…", "notes_edited_at": "2026-12-05T09:00:00Z",
  "recommendations": [
    { "species_id": "tilapia_nile", "profile_version": 1, "si_temperature": 1, "si_salinity": 1,
      "hsi_score": 1, "suitability_class": "highly", "rank": 1, "tied": false }
  ]
}
```

The real payload has five recommendations. Any other field is refused, including `photo_uri` and
`photo_status`, so photos and device paths cannot be uploaded by mistake. `tied` is a JSON boolean.

| `status` | Meaning | What the phone does (§4.5) |
| --- | --- | --- |
| `applied` | Stored. `server_rev` is the new revision | `acked_rev = submitted_rev`, `base_rev = server_rev` |
| `superseded` | A newer edit from another phone won. `notes` and `notes_edited_at` are the server's | Apply the §4.5 table |
| `deleted` | The survey was deleted on another phone | Delete locally (§5.2) |
| `backup_cleared` | Backups were cleared on another phone. `epoch` is the new one | Turn backup off (§6.3) |

Every result echoes `survey_id`, `submitted_rev` (your `p_local_rev`), `server_rev`, `server_updated_at` and `epoch`.

Resending the same `(device_id, local_rev)` returns the original answer without writing again. A changed assessment
for an existing survey is refused: only notes can change after save.

### `backup_put_batch(p_items, p_epoch)` → result[]

`p_items` is a list of 1–50 `{ "survey", "base_rev", "device_id", "local_rev" }` objects. It returns one result per item,
in the same order. A bad item returns `{ "status": "error", "code", "message" }`, and the other items are still stored.

### `backup_delete(p_survey_id, p_deleted_at, p_epoch)` → result

Turns the survey into a tombstone that keeps no content, or creates the tombstone if the survey was never uploaded. It
returns `deleted`, or `backup_cleared`. Repeating the call is harmless.

### `backup_clear()` → `{ status: "cleared", epoch, removed }`

Deletes every backup and tombstone for the account and raises the epoch.

### Restore

Read the table directly. RLS returns only your own rows:
`supabase.from('survey_backups').select('*')`. A row whose `deleted_at` is set is a tombstone. Fetch any
`(species_id, profile_version)` the phone lacks from `species_profiles` before inserting (§4.6).

### Errors

| `code` | Cause |
| --- | --- |
| `42501` | Not signed in, or the survey ID belongs to another account |
| `P0002` | Backup not set up: call `backup_account()` first |
| `22023` | Invalid input. `message` names the field |
| `23503` | A result refers to a profile version the cloud doesn't have |
| `23514` | The assessment differs from the backed-up copy |

## Tests

```bash
bash supabase/tests/run-db-tests.sh
```

This starts a throwaway Postgres 17 container, loads a test-only stand-in for Supabase's auth schema and roles
(`tests/supabase_shim.sql`), applies every migration, and runs `tests/backup_policies_test.sql`. The test covers the
§4.7 acceptance table with two users and an admin, as well as uploads, conflicts, deletion, clearing and the profile
rules. It needs Docker and never connects to the real project.

The shim stands in for PostgREST's role switching. Before release, still run the same checks against the real project
with two test accounts' tokens (#99).
