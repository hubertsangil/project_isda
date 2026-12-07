-- Linaw #96: survey backups, tombstones and the per-account backup epoch.
--
-- Rules (docs/DATA_POLICY.md §4–§6, §7):
--   * Backups hold the survey's assessment, results and notes. Never photos or
--     device paths: the upload payload is an allow-list and rejects any other field.
--   * Clients never write these tables. Every write goes through
--       backup_account()                      -> the account's epoch (creates it)
--       backup_put(survey, base_rev, device_id, local_rev, epoch)
--       backup_put_batch(items, epoch)        -> up to 50 surveys, one result each
--       backup_delete(survey_id, deleted_at, epoch)
--       backup_clear()
--     which are SECURITY DEFINER, take the owner from auth.uid() and never from an
--     argument, and validate their input (§4.7).
--   * Uploads are compare-and-set on server_rev (§4.3) and idempotent per
--     (device_id, local_rev). Deletion beats any edit and leaves a content-free
--     tombstone for the life of the account (§5). backup_clear removes the account's
--     rows and tombstones and bumps the epoch so other phones stop re-uploading (§6.3).
--   * Restore reads survey_backups directly; RLS shows only the caller's rows.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.backup_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  epoch integer not null default 1 constraint backup_accounts_epoch_positive check (epoch >= 1),
  updated_at timestamptz not null default now()
);

comment on table public.backup_accounts is
  'Backup epoch per account. Raised by backup_clear() (DATA_POLICY §6.3).';

create table public.survey_backups (
  survey_id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  server_rev integer not null constraint survey_backups_server_rev_positive check (server_rev >= 1),
  server_updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  -- The last write applied, so a resend is answered without writing twice.
  last_device_id uuid,
  last_local_rev integer constraint survey_backups_last_local_rev_positive check (last_local_rev >= 1),

  -- Assessment (immutable once backed up). Null only in a tombstone.
  captured_at timestamptz,
  latitude double precision
    constraint survey_backups_latitude_range check (latitude between -90 and 90),
  longitude double precision
    constraint survey_backups_longitude_range check (longitude between -180 and 180),
  gps_accuracy_m double precision
    constraint survey_backups_gps_accuracy_range check (gps_accuracy_m >= 0),
  fu_class smallint
    constraint survey_backups_fu_class_range check (fu_class between 1 and 21),
  hue_angle double precision
    constraint survey_backups_hue_angle_range check (hue_angle between 0 and 360),
  illumination text
    constraint survey_backups_illumination_value check (illumination in ('sunny', 'overcast')),
  glare_ratio double precision
    constraint survey_backups_glare_ratio_range check (glare_ratio between 0 and 1),
  water_temp_c double precision
    constraint survey_backups_water_temp_range check (water_temp_c between 0 and 45),
  water_temp_source text
    constraint survey_backups_water_temp_source_value check (water_temp_source in ('measured', 'assumed')),
  salinity_ppt double precision
    constraint survey_backups_salinity_range check (salinity_ppt between 0 and 40),
  salinity_source text
    constraint survey_backups_salinity_source_value check (salinity_source in ('measured', 'assumed')),
  water_body_type text
    constraint survey_backups_water_body_type_value check (water_body_type in ('pond', 'river', 'lake', 'coastal')),
  hsi_model_version text
    constraint survey_backups_hsi_model_version_present check (btrim(hsi_model_version) <> ''),
  optics_model_version text
    constraint survey_backups_optics_model_version_present check (btrim(optics_model_version) <> ''),
  -- Five results ordered by rank, each with its exact profile version (§3.2).
  recommendations jsonb
    constraint survey_backups_recommendations_shape check (
      jsonb_typeof(recommendations) = 'array' and jsonb_array_length(recommendations) = 5
    ),

  -- The only part that changes after save.
  notes text constraint survey_backups_notes_length check (char_length(notes) <= 500),
  notes_edited_at timestamptz,

  constraint survey_backups_assumed_temperature check (water_temp_source <> 'assumed' or water_temp_c = 28),
  constraint survey_backups_assumed_salinity check (salinity_source <> 'assumed' or salinity_ppt = 0),
  -- A live backup is complete; a tombstone keeps no survey content (§5.3).
  constraint survey_backups_live_or_tombstone check (
    (deleted_at is null and num_nonnulls(
       captured_at, latitude, longitude, gps_accuracy_m, fu_class, hue_angle, illumination,
       glare_ratio, water_temp_c, water_temp_source, salinity_ppt, salinity_source,
       water_body_type, hsi_model_version, optics_model_version, recommendations) = 16)
    or
    (deleted_at is not null and num_nonnulls(
       captured_at, latitude, longitude, gps_accuracy_m, fu_class, hue_angle, illumination,
       glare_ratio, water_temp_c, water_temp_source, salinity_ppt, salinity_source,
       water_body_type, hsi_model_version, optics_model_version, recommendations,
       notes, notes_edited_at, last_device_id, last_local_rev) = 0)
  )
);

comment on table public.survey_backups is
  'Backed-up surveys and tombstones. Written only through the backup_* functions (DATA_POLICY §4.7).';

create index survey_backups_user_id on public.survey_backups (user_id);

-- ---------------------------------------------------------------------------
-- Private helpers (not exposed through the API)
-- ---------------------------------------------------------------------------

create or replace function linaw_private.require_uid()
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'sign in to use backup' using errcode = '42501';
  end if;
  return v_uid;
end;
$$;

-- Device time is trusted only to compare two note edits, and never more than five
-- minutes into the future (§4.4).
create or replace function linaw_private.clamp_device_time(t timestamptz)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select case when t > now() + interval '5 minutes' then now() else t end;
$$;

create or replace function linaw_private.json_text(p jsonb, k text, required boolean)
returns text
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p -> k is null or jsonb_typeof(p -> k) = 'null' then
    if required then
      raise exception 'field "%" is required', k using errcode = '22023';
    end if;
    return null;
  end if;
  if jsonb_typeof(p -> k) <> 'string' then
    raise exception 'field "%" must be a string', k using errcode = '22023';
  end if;
  return p ->> k;
end;
$$;

create or replace function linaw_private.json_num(p jsonb, k text)
returns double precision
language plpgsql
immutable
set search_path = ''
as $$
begin
  if jsonb_typeof(p -> k) is distinct from 'number' then
    raise exception 'field "%" must be a number', k using errcode = '22023';
  end if;
  return (p ->> k)::double precision;
end;
$$;

create or replace function linaw_private.json_int(p jsonb, k text, required boolean)
returns integer
language plpgsql
immutable
set search_path = ''
as $$
declare
  v numeric;
begin
  if p -> k is null or jsonb_typeof(p -> k) = 'null' then
    if required then
      raise exception 'field "%" is required', k using errcode = '22023';
    end if;
    return null;
  end if;
  if jsonb_typeof(p -> k) <> 'number' then
    raise exception 'field "%" must be a whole number', k using errcode = '22023';
  end if;
  v := (p ->> k)::numeric;
  if v <> trunc(v) or v not between -2147483648 and 2147483647 then
    raise exception 'field "%" must be a whole number', k using errcode = '22023';
  end if;
  return v::integer;
end;
$$;

create or replace function linaw_private.json_bool(p jsonb, k text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
begin
  if jsonb_typeof(p -> k) is distinct from 'boolean' then
    raise exception 'field "%" must be true or false', k using errcode = '22023';
  end if;
  return (p -> k)::boolean;
end;
$$;

create or replace function linaw_private.json_uuid(p jsonb, k text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
declare
  v text := linaw_private.json_text(p, k, true);
begin
  if v !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception 'field "%" must be a UUID', k using errcode = '22023';
  end if;
  return v::uuid;
end;
$$;

-- ISO 8601 with an explicit offset, as the app stores times.
create or replace function linaw_private.json_time(p jsonb, k text, required boolean)
returns timestamptz
language plpgsql
stable
set search_path = ''
as $$
declare
  v text := linaw_private.json_text(p, k, required);
begin
  if v is null then
    return null;
  end if;
  if v !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$' then
    raise exception 'field "%" must be an ISO 8601 time with a time zone', k using errcode = '22023';
  end if;
  begin
    return v::timestamptz;
  exception when others then
    raise exception 'field "%" is not a valid time', k using errcode = '22023';
  end;
end;
$$;

-- Five results, one per species, ranks 1..5 once each, every profile version known.
-- Returns them normalised (fixed keys, ordered by rank) so equal inputs store equal JSON.
create or replace function linaw_private.backup_parse_recommendations(p jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  allowed constant text[] := array[
    'species_id', 'profile_version', 'si_temperature', 'si_salinity',
    'hsi_score', 'suitability_class', 'rank', 'tied'];
  rec jsonb;
  k text;
  v_species text;
  v_version integer;
  v_si_t double precision;
  v_si_s double precision;
  v_hsi double precision;
  v_class text;
  v_rank integer;
  v_out jsonb := '[]';
begin
  if jsonb_typeof(p) is distinct from 'array' or jsonb_array_length(p) <> 5 then
    raise exception 'recommendations must be a list of exactly five results' using errcode = '22023';
  end if;

  for rec in select value from jsonb_array_elements(p) loop
    if jsonb_typeof(rec) <> 'object' then
      raise exception 'each recommendation must be an object' using errcode = '22023';
    end if;
    for k in select jsonb_object_keys(rec) loop
      if not (k = any (allowed)) then
        raise exception 'recommendation field "%" is not accepted', k using errcode = '22023';
      end if;
    end loop;

    v_species := linaw_private.json_text(rec, 'species_id', true);
    v_version := linaw_private.json_int(rec, 'profile_version', true);
    v_si_t := linaw_private.json_num(rec, 'si_temperature');
    v_si_s := linaw_private.json_num(rec, 'si_salinity');
    v_hsi := linaw_private.json_num(rec, 'hsi_score');
    v_class := linaw_private.json_text(rec, 'suitability_class', true);
    v_rank := linaw_private.json_int(rec, 'rank', true);

    if v_si_t not between 0 and 1 or v_si_s not between 0 and 1 or v_hsi not between 0 and 1 then
      raise exception 'suitability indices and HSI must be between 0 and 1' using errcode = '22023';
    end if;
    if v_class not in ('highly', 'moderately', 'marginally', 'unsuitable') then
      raise exception 'suitability_class "%" is not one of highly, moderately, marginally, unsuitable', v_class
        using errcode = '22023';
    end if;
    if v_rank not between 1 and 5 then
      raise exception 'rank must be between 1 and 5' using errcode = '22023';
    end if;
    if not exists (
      select 1 from public.species_profiles sp
      where sp.species_id = v_species and sp.profile_version = v_version
    ) then
      raise exception 'species profile % v% does not exist', v_species, v_version using errcode = '23503';
    end if;

    v_out := v_out || jsonb_build_array(jsonb_build_object(
      'species_id', v_species,
      'profile_version', v_version,
      'si_temperature', v_si_t,
      'si_salinity', v_si_s,
      'hsi_score', v_hsi,
      'suitability_class', v_class,
      'rank', v_rank,
      'tied', linaw_private.json_bool(rec, 'tied')));
  end loop;

  if (select count(distinct e ->> 'species_id') from jsonb_array_elements(v_out) as e) <> 5 then
    raise exception 'recommendations must cover five different species' using errcode = '22023';
  end if;
  if (select count(distinct e ->> 'rank') from jsonb_array_elements(v_out) as e) <> 5 then
    raise exception 'recommendation ranks must be 1 to 5, each used once' using errcode = '22023';
  end if;

  return (select jsonb_agg(e order by (e ->> 'rank')::integer) from jsonb_array_elements(v_out) as e);
end;
$$;

-- Parses and validates an uploaded survey (PRD §7.2). Accepts only the fields below:
-- photo paths, photo status and any other device-local field are refused.
create or replace function linaw_private.backup_parse_survey(p jsonb)
returns public.survey_backups
language plpgsql
stable
set search_path = ''
as $$
declare
  allowed constant text[] := array[
    'survey_id', 'captured_at', 'latitude', 'longitude', 'gps_accuracy_m', 'fu_class',
    'hue_angle', 'illumination', 'glare_ratio', 'water_temp_c', 'water_temp_source',
    'salinity_ppt', 'salinity_source', 'water_body_type', 'hsi_model_version',
    'optics_model_version', 'notes', 'notes_edited_at', 'recommendations'];
  k text;
  r public.survey_backups;
begin
  if jsonb_typeof(p) is distinct from 'object' then
    raise exception 'survey must be an object' using errcode = '22023';
  end if;
  for k in select jsonb_object_keys(p) loop
    if not (k = any (allowed)) then
      raise exception 'survey field "%" is not accepted by backup (photos and device paths are never uploaded)', k
        using errcode = '22023';
    end if;
  end loop;

  r.survey_id := linaw_private.json_uuid(p, 'survey_id');
  r.captured_at := linaw_private.json_time(p, 'captured_at', true);
  r.latitude := linaw_private.json_num(p, 'latitude');
  r.longitude := linaw_private.json_num(p, 'longitude');
  r.gps_accuracy_m := linaw_private.json_num(p, 'gps_accuracy_m');
  r.fu_class := linaw_private.json_int(p, 'fu_class', true);
  r.hue_angle := linaw_private.json_num(p, 'hue_angle');
  r.illumination := linaw_private.json_text(p, 'illumination', true);
  r.glare_ratio := linaw_private.json_num(p, 'glare_ratio');
  r.water_temp_c := linaw_private.json_num(p, 'water_temp_c');
  r.water_temp_source := linaw_private.json_text(p, 'water_temp_source', true);
  r.salinity_ppt := linaw_private.json_num(p, 'salinity_ppt');
  r.salinity_source := linaw_private.json_text(p, 'salinity_source', true);
  r.water_body_type := linaw_private.json_text(p, 'water_body_type', true);
  r.hsi_model_version := linaw_private.json_text(p, 'hsi_model_version', true);
  r.optics_model_version := linaw_private.json_text(p, 'optics_model_version', true);
  r.notes := linaw_private.json_text(p, 'notes', false);
  r.notes_edited_at := linaw_private.json_time(p, 'notes_edited_at', false);
  r.recommendations := linaw_private.backup_parse_recommendations(p -> 'recommendations');

  if r.latitude not between -90 and 90 or r.longitude not between -180 and 180 then
    raise exception 'coordinates are out of range' using errcode = '22023';
  end if;
  if r.gps_accuracy_m < 0 then
    raise exception 'GPS accuracy cannot be negative' using errcode = '22023';
  end if;
  if r.fu_class not between 1 and 21 then
    raise exception 'FU class must be between 1 and 21' using errcode = '22023';
  end if;
  if r.hue_angle not between 0 and 360 then
    raise exception 'hue angle must be between 0 and 360' using errcode = '22023';
  end if;
  if r.illumination not in ('sunny', 'overcast') then
    raise exception 'illumination must be sunny or overcast' using errcode = '22023';
  end if;
  if r.glare_ratio not between 0 and 1 then
    raise exception 'glare ratio must be between 0 and 1' using errcode = '22023';
  end if;
  if r.water_temp_c not between 0 and 45 then
    raise exception 'water temperature must be between 0 and 45 °C' using errcode = '22023';
  end if;
  if r.water_temp_source not in ('measured', 'assumed') then
    raise exception 'water_temp_source must be measured or assumed' using errcode = '22023';
  end if;
  if r.water_temp_source = 'assumed' and r.water_temp_c <> 28 then
    raise exception 'an assumed water temperature must be 28 °C' using errcode = '22023';
  end if;
  if r.salinity_ppt not between 0 and 40 then
    raise exception 'salinity must be between 0 and 40 ppt' using errcode = '22023';
  end if;
  if r.salinity_source not in ('measured', 'assumed') then
    raise exception 'salinity_source must be measured or assumed' using errcode = '22023';
  end if;
  if r.salinity_source = 'assumed' and r.salinity_ppt <> 0 then
    raise exception 'an assumed salinity must be 0 ppt' using errcode = '22023';
  end if;
  if r.water_body_type not in ('pond', 'river', 'lake', 'coastal') then
    raise exception 'water_body_type must be pond, river, lake or coastal' using errcode = '22023';
  end if;
  if btrim(r.hsi_model_version) = '' or btrim(r.optics_model_version) = ''
     or length(r.hsi_model_version) > 64 or length(r.optics_model_version) > 64 then
    raise exception 'model versions must be present and at most 64 characters' using errcode = '22023';
  end if;
  if char_length(r.notes) > 500 then
    raise exception 'notes can be at most 500 characters' using errcode = '22023';
  end if;

  return r;
end;
$$;

-- Locks the caller's account row against backup_clear() for this transaction and
-- returns its epoch.
create or replace function linaw_private.backup_lock_epoch(p_uid uuid, p_epoch integer)
returns integer
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_epoch integer;
begin
  if p_epoch is null or p_epoch < 1 then
    raise exception 'epoch is required' using errcode = '22023';
  end if;
  select a.epoch into v_epoch
    from public.backup_accounts as a
    where a.user_id = p_uid
    for share;
  if not found then
    raise exception 'backup is not set up for this account; call backup_account() first'
      using errcode = 'P0002';
  end if;
  if p_epoch > v_epoch then
    raise exception 'epoch % is newer than this account''s epoch %', p_epoch, v_epoch using errcode = '22023';
  end if;
  return v_epoch;
end;
$$;

create or replace function linaw_private.backup_result(
  p_status text, p_row public.survey_backups, p_submitted_rev integer, p_epoch integer)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
      'status', p_status,
      'survey_id', p_row.survey_id,
      'submitted_rev', p_submitted_rev,
      'server_rev', p_row.server_rev,
      'server_updated_at', p_row.server_updated_at,
      'epoch', p_epoch)
    || case when p_status = 'superseded'
         then jsonb_build_object('notes', p_row.notes, 'notes_edited_at', p_row.notes_edited_at)
         else '{}'::jsonb
       end;
$$;

-- Compare-and-set upload of one survey (DATA_POLICY §4.3). Checks, in order:
-- stale epoch, resend of the last applied write, tombstone, then insert or notes update.
create or replace function linaw_private.backup_put_one(
  p_uid uuid, p_survey jsonb, p_base_rev integer, p_device_id uuid, p_local_rev integer, p_epoch integer)
returns jsonb
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_epoch integer;
  v_id uuid;
  v_row public.survey_backups;
  v_exists boolean;
  v_in public.survey_backups;
begin
  if p_device_id is null then
    raise exception 'device_id is required' using errcode = '22023';
  end if;
  if p_local_rev is null or p_local_rev < 1 then
    raise exception 'local_rev must be 1 or more' using errcode = '22023';
  end if;
  if p_base_rev is not null and p_base_rev < 1 then
    raise exception 'base_rev must be empty or 1 or more' using errcode = '22023';
  end if;

  v_epoch := linaw_private.backup_lock_epoch(p_uid, p_epoch);
  if p_epoch < v_epoch then
    return jsonb_build_object(
      'status', 'backup_cleared',
      'survey_id', p_survey ->> 'survey_id',
      'submitted_rev', p_local_rev,
      'epoch', v_epoch);
  end if;

  v_id := linaw_private.json_uuid(p_survey, 'survey_id');
  perform pg_advisory_xact_lock(hashtextextended('survey_backups:' || v_id::text, 0));
  select * into v_row from public.survey_backups where survey_id = v_id for update;
  v_exists := found;

  if v_exists and v_row.user_id <> p_uid then
    raise exception 'survey % belongs to another account', v_id using errcode = '42501';
  end if;

  if v_exists and v_row.deleted_at is null
     and v_row.last_device_id = p_device_id and v_row.last_local_rev = p_local_rev then
    return linaw_private.backup_result('applied', v_row, p_local_rev, v_epoch);
  end if;

  if v_exists and v_row.deleted_at is not null then
    return linaw_private.backup_result('deleted', v_row, p_local_rev, v_epoch);
  end if;

  v_in := linaw_private.backup_parse_survey(p_survey);
  v_in.notes_edited_at := linaw_private.clamp_device_time(v_in.notes_edited_at);

  if not v_exists then
    v_in.user_id := p_uid;
    v_in.server_rev := 1;
    v_in.server_updated_at := now();
    v_in.deleted_at := null;
    v_in.last_device_id := p_device_id;
    v_in.last_local_rev := p_local_rev;
    insert into public.survey_backups select v_in.* returning * into v_row;
    return linaw_private.backup_result('applied', v_row, p_local_rev, v_epoch);
  end if;

  -- A saved assessment never changes (§3.1); only notes can.
  if (v_in.captured_at, v_in.latitude, v_in.longitude, v_in.gps_accuracy_m, v_in.fu_class,
      v_in.hue_angle, v_in.illumination, v_in.glare_ratio, v_in.water_temp_c,
      v_in.water_temp_source, v_in.salinity_ppt, v_in.salinity_source, v_in.water_body_type,
      v_in.hsi_model_version, v_in.optics_model_version, v_in.recommendations)
     is distinct from
     (v_row.captured_at, v_row.latitude, v_row.longitude, v_row.gps_accuracy_m, v_row.fu_class,
      v_row.hue_angle, v_row.illumination, v_row.glare_ratio, v_row.water_temp_c,
      v_row.water_temp_source, v_row.salinity_ppt, v_row.salinity_source, v_row.water_body_type,
      v_row.hsi_model_version, v_row.optics_model_version, v_row.recommendations) then
    raise exception 'survey % has a different assessment in its backup; saved assessments cannot change', v_id
      using errcode = '23514';
  end if;

  if v_row.server_rev = p_base_rev
     or (v_in.notes_edited_at is not null
         and (v_row.notes_edited_at is null or v_in.notes_edited_at > v_row.notes_edited_at)) then
    update public.survey_backups
      set notes = v_in.notes,
          notes_edited_at = v_in.notes_edited_at,
          server_rev = server_rev + 1,
          server_updated_at = now(),
          last_device_id = p_device_id,
          last_local_rev = p_local_rev
      where survey_id = v_id
      returning * into v_row;
    return linaw_private.backup_result('applied', v_row, p_local_rev, v_epoch);
  end if;

  -- Stale base and not a later edit (ties keep the server copy, §4.4).
  return linaw_private.backup_result('superseded', v_row, p_local_rev, v_epoch);
end;
$$;

-- ---------------------------------------------------------------------------
-- API functions
-- ---------------------------------------------------------------------------

-- Returns the caller's backup epoch, creating the account row on first use.
-- Call when backup is turned on, before the first upload.
create or replace function public.backup_account()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := linaw_private.require_uid();
  v_epoch integer;
begin
  insert into public.backup_accounts (user_id) values (v_uid) on conflict (user_id) do nothing;
  select a.epoch into v_epoch from public.backup_accounts as a where a.user_id = v_uid;
  return jsonb_build_object('epoch', v_epoch);
end;
$$;

create or replace function public.backup_put(
  p_survey jsonb, p_base_rev integer, p_device_id uuid, p_local_rev integer, p_epoch integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  return linaw_private.backup_put_one(
    linaw_private.require_uid(), p_survey, p_base_rev, p_device_id, p_local_rev, p_epoch);
end;
$$;

-- Uploads up to 50 surveys: [{ "survey": {...}, "base_rev": n|null, "device_id": uuid,
-- "local_rev": n }, ...]. Returns one result per item in the same order. A failed item
-- returns { "status": "error", "code", "message" } and does not affect the others.
create or replace function public.backup_put_batch(p_items jsonb, p_epoch integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := linaw_private.require_uid();
  v_item jsonb;
  v_result jsonb;
  v_results jsonb := '[]';
begin
  if jsonb_typeof(p_items) is distinct from 'array'
     or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception 'a batch holds 1 to 50 surveys' using errcode = '22023';
  end if;
  -- Fail the whole call, rather than every item, if backup was never set up.
  perform linaw_private.backup_lock_epoch(v_uid, p_epoch);

  for v_item in select value from jsonb_array_elements(p_items) loop
    begin
      if jsonb_typeof(v_item) <> 'object' then
        raise exception 'each batch item must be an object' using errcode = '22023';
      end if;
      v_result := linaw_private.backup_put_one(
        v_uid,
        v_item -> 'survey',
        linaw_private.json_int(v_item, 'base_rev', false),
        linaw_private.json_uuid(v_item, 'device_id'),
        linaw_private.json_int(v_item, 'local_rev', true),
        p_epoch);
    exception when others then
      v_result := jsonb_build_object(
        'status', 'error',
        'survey_id', v_item -> 'survey' ->> 'survey_id',
        'submitted_rev', v_item -> 'local_rev',
        'code', sqlstate,
        'message', sqlerrm);
    end;
    v_results := v_results || jsonb_build_array(v_result);
  end loop;
  return v_results;
end;
$$;

-- Turns the caller's survey into a tombstone, or creates one if it was never uploaded
-- (another phone may still have it queued, §5.3). Deletion beats any edit. Idempotent.
create or replace function public.backup_delete(p_survey_id uuid, p_deleted_at timestamptz, p_epoch integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := linaw_private.require_uid();
  v_epoch integer;
  v_row public.survey_backups;
  v_exists boolean;
  v_deleted_at timestamptz := coalesce(linaw_private.clamp_device_time(p_deleted_at), now());
begin
  if p_survey_id is null then
    raise exception 'survey_id is required' using errcode = '22023';
  end if;

  v_epoch := linaw_private.backup_lock_epoch(v_uid, p_epoch);
  if p_epoch < v_epoch then
    return jsonb_build_object('status', 'backup_cleared', 'survey_id', p_survey_id, 'epoch', v_epoch);
  end if;

  perform pg_advisory_xact_lock(hashtextextended('survey_backups:' || p_survey_id::text, 0));
  select * into v_row from public.survey_backups where survey_id = p_survey_id for update;
  v_exists := found;

  if v_exists and v_row.user_id <> v_uid then
    raise exception 'survey % belongs to another account', p_survey_id using errcode = '42501';
  end if;

  if not v_exists then
    insert into public.survey_backups (survey_id, user_id, server_rev, server_updated_at, deleted_at)
      values (p_survey_id, v_uid, 1, now(), v_deleted_at)
      returning * into v_row;
  elsif v_row.deleted_at is null then
    update public.survey_backups
      set deleted_at = v_deleted_at,
          server_rev = server_rev + 1,
          server_updated_at = now(),
          last_device_id = null,
          last_local_rev = null,
          captured_at = null, latitude = null, longitude = null, gps_accuracy_m = null,
          fu_class = null, hue_angle = null, illumination = null, glare_ratio = null,
          water_temp_c = null, water_temp_source = null, salinity_ppt = null,
          salinity_source = null, water_body_type = null, hsi_model_version = null,
          optics_model_version = null, recommendations = null,
          notes = null, notes_edited_at = null
      where survey_id = p_survey_id
      returning * into v_row;
  end if;

  return linaw_private.backup_result('deleted', v_row, null, v_epoch);
end;
$$;

-- Removes every backup and tombstone of the caller and raises the epoch, so every other
-- phone's next call answers backup_cleared and turns its backup off (§6.3).
create or replace function public.backup_clear()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := linaw_private.require_uid();
  v_epoch integer;
  v_removed integer;
begin
  insert into public.backup_accounts as a (user_id) values (v_uid)
    on conflict (user_id) do update set epoch = a.epoch + 1, updated_at = now()
    returning a.epoch into v_epoch;
  delete from public.survey_backups where user_id = v_uid;
  get diagnostics v_removed = row_count;
  return jsonb_build_object('status', 'cleared', 'epoch', v_epoch, 'removed', v_removed);
end;
$$;

-- ---------------------------------------------------------------------------
-- Access (§4.7)
-- ---------------------------------------------------------------------------

alter table public.backup_accounts enable row level security;
alter table public.survey_backups enable row level security;

revoke all on table public.backup_accounts from public, anon, authenticated;
revoke all on table public.survey_backups from public, anon, authenticated;
grant select on table public.backup_accounts to authenticated;
grant select on table public.survey_backups to authenticated;

create policy "Users read their own backup account"
  on public.backup_accounts
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Users read their own backups and tombstones"
  on public.survey_backups
  for select
  to authenticated
  using (user_id = (select auth.uid()));

revoke all on all functions in schema linaw_private from public, anon, authenticated;
grant execute on function linaw_private.is_admin() to authenticated;
grant execute on function linaw_private.is_valid_curve(jsonb) to authenticated;
grant execute on function linaw_private.is_valid_citations(jsonb) to authenticated;

revoke all on function public.backup_account() from public, anon;
revoke all on function public.backup_put(jsonb, integer, uuid, integer, integer) from public, anon;
revoke all on function public.backup_put_batch(jsonb, integer) from public, anon;
revoke all on function public.backup_delete(uuid, timestamptz, integer) from public, anon;
revoke all on function public.backup_clear() from public, anon;

grant execute on function public.backup_account() to authenticated;
grant execute on function public.backup_put(jsonb, integer, uuid, integer, integer) to authenticated;
grant execute on function public.backup_put_batch(jsonb, integer) to authenticated;
grant execute on function public.backup_delete(uuid, timestamptz, integer) to authenticated;
grant execute on function public.backup_clear() to authenticated;
