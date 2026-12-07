-- Linaw #96: master species profiles.
--
-- Rules (docs/DATA_POLICY.md §3.3, §4.7):
--   * A profile is identified by (species_id, profile_version). Once published, a
--     version's curves, sources and names never change and the row is never deleted,
--     not even by an administrator. Old versions stay so historical results keep
--     their meaning and Restore can always fetch the version a survey used.
--   * An update adds a higher version and moves the "current" pointer. Only the
--     newest version of a species can be current, and retirement is permanent.
--   * Exactly five profiles are current at the end of every transaction.
--   * Signed-in users read every version. Only administrators (app_metadata.role =
--     'admin', which only the service role can set) may insert versions or move the
--     current pointer. Nobody gets DELETE.
--
-- Publishing a new version, as an administrator, in one transaction:
--   update public.species_profiles set is_current = false
--     where species_id = 'tilapia_nile' and is_current;
--   insert into public.species_profiles (..., profile_version, ..., is_current)
--     values (..., 2, ..., true);
-- (Clear the old pointer first: the one-current-per-species index is not deferrable.)

create schema if not exists linaw_private;
revoke all on schema linaw_private from public;
-- Policies and CHECK constraints below call three functions here as the querying role.
grant usage on schema linaw_private to authenticated;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Trusted administrator claim. app_metadata is writable only with the service role,
-- unlike user_metadata, which every user can edit.
create or replace function linaw_private.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- A suitability curve: at least two [input, suitability] pairs, inputs strictly
-- increasing, suitability within 0..1. Same rule as ISDA/src/services/profileCurve.ts.
create or replace function linaw_private.is_valid_curve(curve jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  point jsonb;
  previous numeric := null;
  x numeric;
  y numeric;
begin
  if curve is null or jsonb_typeof(curve) <> 'array' or jsonb_array_length(curve) < 2 then
    return false;
  end if;
  for point in select value from jsonb_array_elements(curve) loop
    if jsonb_typeof(point) <> 'array' or jsonb_array_length(point) <> 2
       or jsonb_typeof(point -> 0) <> 'number' or jsonb_typeof(point -> 1) <> 'number' then
      return false;
    end if;
    x := (point ->> 0)::numeric;
    y := (point ->> 1)::numeric;
    if (previous is not null and x <= previous) or y < 0 or y > 1 then
      return false;
    end if;
    previous := x;
  end loop;
  return true;
end;
$$;

-- At least one source, every one an HTTPS link. Same rule as updateProfilesV2.ts.
create or replace function linaw_private.is_valid_citations(citations jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select citations is not null
     and jsonb_typeof(citations) = 'array'
     and jsonb_array_length(citations) > 0
     and not exists (
       select 1
       from jsonb_array_elements(citations) as c(value)
       where jsonb_typeof(c.value) <> 'string'
          or not ((c.value #>> '{}') ~* '^https://[^\s/?#]+([/?#]\S*)?$')
     );
$$;

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

create table public.species_profiles (
  species_id text not null
    constraint species_profiles_species_id_format check (species_id ~ '^[a-z][a-z0-9_]{0,62}$'),
  profile_version integer not null
    constraint species_profiles_version_positive check (profile_version > 0),
  common_name text not null
    constraint species_profiles_common_name_present check (btrim(common_name) <> ''),
  local_name text not null
    constraint species_profiles_local_name_present check (btrim(local_name) <> ''),
  scientific_name text not null
    constraint species_profiles_scientific_name_present check (btrim(scientific_name) <> ''),
  temperature_breakpoints jsonb not null
    constraint species_profiles_temperature_curve check (linaw_private.is_valid_curve(temperature_breakpoints)),
  salinity_breakpoints jsonb not null
    constraint species_profiles_salinity_curve check (linaw_private.is_valid_curve(salinity_breakpoints)),
  citations jsonb not null
    constraint species_profiles_citations check (linaw_private.is_valid_citations(citations)),
  published_at timestamptz not null default now(),
  retired_at timestamptz,
  is_current boolean not null default false,
  primary key (species_id, profile_version),
  constraint species_profiles_current_not_retired check (not is_current or retired_at is null)
);

comment on table public.species_profiles is
  'Master HSI species profiles. Versions are immutable once published (DATA_POLICY §3.3).';

create unique index species_profiles_one_current
  on public.species_profiles (species_id)
  where is_current;

-- ---------------------------------------------------------------------------
-- Immutability and version rules
-- ---------------------------------------------------------------------------

create or replace function linaw_private.species_profiles_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_max integer;
begin
  if tg_op = 'DELETE' then
    raise exception 'species profile % v% is published and cannot be deleted; retire it instead',
      old.species_id, old.profile_version
      using errcode = '42501';
  end if;

  if tg_op = 'INSERT' then
    -- Serialise publishers of the same species so "higher than every version" holds.
    perform pg_advisory_xact_lock(hashtextextended('species_profiles:' || new.species_id, 0));
    select max(profile_version) into v_max
      from public.species_profiles
      where species_id = new.species_id;
    if v_max is not null and new.profile_version <= v_max then
      raise exception 'species profile % v% must be higher than the latest version, v%',
        new.species_id, new.profile_version, v_max
        using errcode = '23514';
    end if;
    return new;
  end if;

  -- UPDATE: only the current pointer and retirement may change.
  if (new.species_id, new.profile_version, new.common_name, new.local_name, new.scientific_name,
      new.temperature_breakpoints, new.salinity_breakpoints, new.citations, new.published_at)
     is distinct from
     (old.species_id, old.profile_version, old.common_name, old.local_name, old.scientific_name,
      old.temperature_breakpoints, old.salinity_breakpoints, old.citations, old.published_at) then
    raise exception 'species profile % v% is published and cannot be edited; publish a new version',
      old.species_id, old.profile_version
      using errcode = '42501';
  end if;

  if old.retired_at is not null and new.retired_at is distinct from old.retired_at then
    raise exception 'species profile % v% is retired; retirement is permanent',
      old.species_id, old.profile_version
      using errcode = '42501';
  end if;

  if new.is_current and not old.is_current then
    select max(profile_version) into v_max
      from public.species_profiles
      where species_id = new.species_id;
    if new.profile_version < v_max then
      raise exception 'only the newest version of % (v%) can become current, not v%',
        new.species_id, v_max, new.profile_version
        using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

create trigger species_profiles_guard
  before insert or update or delete on public.species_profiles
  for each row execute function linaw_private.species_profiles_guard();

create or replace function linaw_private.species_profiles_no_truncate()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'species profiles are never deleted' using errcode = '42501';
end;
$$;

create trigger species_profiles_no_truncate
  before truncate on public.species_profiles
  for each statement execute function linaw_private.species_profiles_no_truncate();

-- v1 always has exactly five current profiles (DATA_POLICY §3.3). Checked at commit,
-- so an update can retire one version and publish its replacement in one transaction.
create or replace function linaw_private.species_profiles_current_set()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_count integer;
begin
  select count(*) into v_count from public.species_profiles where is_current;
  if v_count <> 5 then
    raise exception 'exactly five current species profiles are required, found %', v_count
      using errcode = '23514';
  end if;
  return null;
end;
$$;

create constraint trigger species_profiles_current_set
  after insert or update on public.species_profiles
  deferrable initially deferred
  for each row execute function linaw_private.species_profiles_current_set();

-- ---------------------------------------------------------------------------
-- Access
-- ---------------------------------------------------------------------------

revoke all on all functions in schema linaw_private from public, anon, authenticated;
grant execute on function linaw_private.is_admin() to authenticated;
grant execute on function linaw_private.is_valid_curve(jsonb) to authenticated;
grant execute on function linaw_private.is_valid_citations(jsonb) to authenticated;

alter table public.species_profiles enable row level security;

-- Supabase grants every new public table to anon and authenticated by default.
revoke all on table public.species_profiles from public, anon, authenticated;
grant select, insert, update on table public.species_profiles to authenticated;

create policy "Signed-in users read every profile version"
  on public.species_profiles
  for select
  to authenticated
  using (true);

create policy "Administrators publish profile versions"
  on public.species_profiles
  for insert
  to authenticated
  with check ((select linaw_private.is_admin()));

create policy "Administrators move the current pointer and retire versions"
  on public.species_profiles
  for update
  to authenticated
  using ((select linaw_private.is_admin()))
  with check ((select linaw_private.is_admin()));

-- ---------------------------------------------------------------------------
-- Seed: profile version 1 (docs/SCIENCE_MODEL.md), identical to the bundled copy
-- in ISDA/src/services/seedProfilesV2.ts, including published_at.
-- ---------------------------------------------------------------------------

insert into public.species_profiles (
  species_id, profile_version, common_name, local_name, scientific_name,
  temperature_breakpoints, salinity_breakpoints, citations, published_at, is_current
) values
  (
    'tilapia_nile', 1, 'Nile Tilapia', 'Tilapia', 'Oreochromis niloticus',
    '[[14, 0], [27, 1], [32, 1], [38, 0]]',
    '[[0, 1], [8, 1], [21.6, 0]]',
    '["https://doi.org/10.1111/raq.12331",
      "https://doi.org/10.1007/s00484-022-02347-6",
      "https://doi.org/10.1016/S0044-8486(96)01360-9",
      "https://ija.scholasticahq.com/article/20590.pdf",
      "https://www.fishbase.se/summary/Oreochromis-niloticus.html"]',
    '2026-12-06T00:00:00+08:00', true
  ),
  (
    'milkfish', 1, 'Milkfish', 'Bangus', 'Chanos chanos',
    '[[15, 0], [26, 1], [32, 1], [40, 0]]',
    '[[0, 0.5], [10, 1], [32, 1], [70, 0]]',
    '["https://www.seafdec.org.ph/milkfish/",
      "https://www.fao.org/4/ac282e/ac282e04.htm",
      "https://www.fishbase.se/summary/Chanos-chanos.html",
      "https://doi.org/10.1111/j.1439-0426.2006.00698.x",
      "https://digitalarchive.worldfishcenter.org/server/api/core/bitstreams/13983fef-7a56-4b77-9528-a2b10ddde071/content#page=32"]',
    '2026-12-06T00:00:00+08:00', true
  ),
  (
    'catfish_african', 1, 'African Catfish', 'Hito', 'Clarias gariepinus',
    '[[8, 0], [26, 1], [33, 1], [35, 0]]',
    '[[0, 1], [4, 1], [12, 0]]',
    '["https://doi.org/10.3390/ani11123497",
      "https://doi.org/10.22144/ctu.jen.2021.012",
      "https://doi.org/10.1007/s11356-022-19702-0",
      "https://www.fishbase.se/summary/Clarias-gariepinus.html"]',
    '2026-12-06T00:00:00+08:00', true
  ),
  (
    'snakehead_striped', 1, 'Striped Snakehead', 'Dalag', 'Channa striata',
    '[[13, 0], [27, 1], [33, 1], [37, 0]]',
    '[[0, 1], [6, 1], [15, 0]]',
    '["https://doi.org/10.22144/ctu.jen.2021.012",
      "https://doi.org/10.22146/jfs.90616",
      "https://ctujsvn.ctu.edu.vn/index.php/ctujsvn/article/view/49",
      "https://doi.org/10.22144/ctu.jvn.2019.051",
      "https://ctujsvn.ctu.edu.vn/index.php/ctujsvn/article/view/3636"]',
    '2026-12-06T00:00:00+08:00', true
  ),
  (
    'carp_common', 1, 'Common Carp', 'Carpa', 'Cyprinus carpio',
    '[[5, 0], [20, 1], [28, 1], [34.5, 0]]',
    '[[0, 1], [2, 1], [6, 0]]',
    '["https://pubs.usgs.gov/publication/fwsobs82_10_12"]',
    '2026-12-06T00:00:00+08:00', true
  );
