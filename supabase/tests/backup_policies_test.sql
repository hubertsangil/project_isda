-- Linaw #96 database checks: the DATA_POLICY §4.7 acceptance table (PRD AT-09) plus the
-- upload, conflict, deletion, clear and profile rules in §3.3–§6.3.
--
-- Runs on plain Postgres after supabase_shim.sql and the migrations (see
-- run-db-tests.sh). Each check prints "ok - ..."; the first failure stops the run.
-- Roles are switched the way PostgREST does it: SET ROLE plus request.jwt.claims.

\set ON_ERROR_STOP on
\set VERBOSITY terse

-- ---------------------------------------------------------------------------
-- Harness
-- ---------------------------------------------------------------------------

create schema tests;
grant usage on schema tests to anon, authenticated;

create function tests.a() returns uuid language sql immutable as $$ select 'aaaaaaaa-0000-4000-8000-000000000001'::uuid $$;
create function tests.b() returns uuid language sql immutable as $$ select 'bbbbbbbb-0000-4000-8000-000000000002'::uuid $$;
create function tests.admin() returns uuid language sql immutable as $$ select 'cccccccc-0000-4000-8000-000000000003'::uuid $$;
create function tests.d1() returns uuid language sql immutable as $$ select 'dddddddd-0000-4000-8000-000000000001'::uuid $$;
create function tests.d2() returns uuid language sql immutable as $$ select 'dddddddd-0000-4000-8000-000000000002'::uuid $$;
create function tests.s(n integer) returns uuid language sql immutable as $$
  select ('5e5e5e5e-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
$$;

-- Become a caller: a signed-in user (role authenticated + sub), or anon (uid null).
create function tests.login(p_uid uuid, p_role text, p_app_metadata jsonb default '{}')
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    case when p_uid is null then jsonb_build_object('role', p_role)::text
         else jsonb_build_object('sub', p_uid, 'role', p_role, 'app_metadata', p_app_metadata)::text
    end,
    false);
  execute 'reset role';
  execute format('set role %I', p_role);
end;
$$;

create function tests.ok(p_condition boolean, p_message text) returns void language plpgsql as $$
begin
  if p_condition is distinct from true then
    raise exception 'not ok - %', p_message;
  end if;
  raise notice 'ok - %', p_message;
end;
$$;

-- Runs p_sql (deferred constraints included) and expects it to fail with p_state.
create function tests.throws(p_sql text, p_state text, p_message text) returns void language plpgsql as $$
declare
  v_state text;
  v_error text;
begin
  begin
    execute p_sql;
    set constraints all immediate;
  exception when others then
    v_state := sqlstate;
    v_error := sqlerrm;
  end;
  set constraints all deferred;
  if v_state is null then
    raise exception 'not ok - % (no error raised)', p_message;
  end if;
  if v_state <> p_state then
    raise exception 'not ok - % (expected %, got %: %)', p_message, p_state, v_state, v_error;
  end if;
  raise notice 'ok - % [%]', p_message, v_state;
end;
$$;

-- Rows affected by a data-modifying statement with RETURNING.
create function tests.affected(p_sql text) returns bigint language plpgsql as $$
declare
  v bigint;
begin
  execute format('with q as (%s) select count(*) from q', p_sql) into v;
  return v;
end;
$$;

-- A complete, valid survey payload as the app uploads it.
create function tests.survey(p_id uuid, p_notes text default null, p_edited text default null,
                             p_latitude double precision default 14.6)
returns jsonb language sql immutable as $$
  select jsonb_build_object(
    'survey_id', p_id,
    'captured_at', '2026-12-05T08:30:00+08:00',
    'latitude', p_latitude,
    'longitude', 121.05,
    'gps_accuracy_m', 6.5,
    'fu_class', 9,
    'hue_angle', 120.5,
    'illumination', 'sunny',
    'glare_ratio', 0.12,
    'water_temp_c', 28,
    'water_temp_source', 'assumed',
    'salinity_ppt', 2.5,
    'salinity_source', 'measured',
    'water_body_type', 'pond',
    'hsi_model_version', 'hsi-ts-1',
    'optics_model_version', 'optics-wacodi-1',
    'notes', p_notes,
    'notes_edited_at', p_edited,
    'recommendations', jsonb_build_array(
      jsonb_build_object('species_id', 'tilapia_nile', 'profile_version', 1, 'si_temperature', 1, 'si_salinity', 1, 'hsi_score', 1, 'suitability_class', 'highly', 'rank', 1, 'tied', true),
      jsonb_build_object('species_id', 'catfish_african', 'profile_version', 1, 'si_temperature', 1, 'si_salinity', 1, 'hsi_score', 1, 'suitability_class', 'highly', 'rank', 2, 'tied', true),
      jsonb_build_object('species_id', 'snakehead_striped', 'profile_version', 1, 'si_temperature', 1, 'si_salinity', 1, 'hsi_score', 1, 'suitability_class', 'highly', 'rank', 3, 'tied', true),
      jsonb_build_object('species_id', 'milkfish', 'profile_version', 1, 'si_temperature', 1, 'si_salinity', 0.6, 'hsi_score', 0.7745966692414834, 'suitability_class', 'highly', 'rank', 4, 'tied', false),
      jsonb_build_object('species_id', 'carp_common', 'profile_version', 1, 'si_temperature', 0, 'si_salinity', 0.875, 'hsi_score', 0, 'suitability_class', 'unsuitable', 'rank', 5, 'tied', false)));
$$;

grant execute on all functions in schema tests to anon, authenticated;

insert into auth.users (id, email) values
  (tests.a(), 'a@example.test'),
  (tests.b(), 'b@example.test'),
  (tests.admin(), 'admin@example.test');

-- ---------------------------------------------------------------------------
-- Signed out (anon key, no session)
-- ---------------------------------------------------------------------------

select tests.login(null, 'anon');
select tests.throws($$select public.backup_account()$$, '42501', 'anon cannot set up backup');
select tests.throws($$select public.backup_put(tests.survey(tests.s(1)), null, tests.d1(), 1, 1)$$, '42501', 'anon cannot call backup_put');
select tests.throws($$select public.backup_put_batch('[]', 1)$$, '42501', 'anon cannot call backup_put_batch');
select tests.throws($$select public.backup_delete(tests.s(1), null, 1)$$, '42501', 'anon cannot call backup_delete');
select tests.throws($$select public.backup_clear()$$, '42501', 'anon cannot call backup_clear');
select tests.throws($$select * from public.survey_backups$$, '42501', 'anon cannot read backups');
select tests.throws($$select * from public.species_profiles$$, '42501', 'anon cannot read species profiles');
select tests.throws($$insert into public.account_deletion_requests (user_id) values (tests.a())$$, '42501', 'anon cannot file a deletion request');

select tests.login(null, 'authenticated');
select tests.throws($$select public.backup_account()$$, '42501', 'authenticated role without a user ID is refused');

-- ---------------------------------------------------------------------------
-- User A: set-up, upload, retry, direct writes, validation
-- ---------------------------------------------------------------------------

select tests.login(tests.a(), 'authenticated');

select tests.ok((select count(*) from public.species_profiles where is_current) = 5, 'five current profiles are seeded and readable');
select tests.throws($$select public.backup_put(tests.survey(tests.s(1)), null, tests.d1(), 1, 1)$$, 'P0002', 'upload before backup_account() is refused');
select tests.ok((public.backup_account() ->> 'epoch')::int = 1, 'backup_account() starts the epoch at 1');
select tests.ok((public.backup_account() ->> 'epoch')::int = 1, 'backup_account() is repeatable');

select tests.ok(
  public.backup_put(tests.survey(tests.s(1), 'first', '2026-12-05T09:00:00Z'), null, tests.d1(), 1, 1)
    @> '{"status": "applied", "server_rev": 1, "submitted_rev": 1, "epoch": 1}',
  'A uploads a new survey: applied, server_rev 1');
select tests.ok(
  public.backup_put(tests.survey(tests.s(1), 'first', '2026-12-05T09:00:00Z'), null, tests.d1(), 1, 1)
    @> '{"status": "applied", "server_rev": 1}',
  'a resend of the same (device, local_rev) is answered without a second write');
select tests.ok((select count(*) from public.survey_backups) = 1, 'the resend made no duplicate');
select tests.ok(
  (select jsonb_array_length(recommendations) from public.survey_backups where survey_id = tests.s(1)) = 5
  and (select recommendations -> 0 ->> 'species_id' from public.survey_backups where survey_id = tests.s(1)) = 'tilapia_nile',
  'five results are stored in rank order with their profile versions');

select tests.throws($$insert into public.survey_backups (survey_id, user_id, server_rev, deleted_at) values (tests.s(90), tests.a(), 1, now())$$, '42501', 'A cannot insert into survey_backups directly');
select tests.throws($$update public.survey_backups set notes = 'x'$$, '42501', 'A cannot update survey_backups directly');
select tests.throws($$delete from public.survey_backups$$, '42501', 'A cannot delete from survey_backups directly');
select tests.throws($$insert into public.backup_accounts (user_id) values (tests.a())$$, '42501', 'A cannot insert into backup_accounts directly');
select tests.throws($$update public.backup_accounts set epoch = 99$$, '42501', 'A cannot update backup_accounts directly');
select tests.throws($$delete from public.backup_accounts$$, '42501', 'A cannot delete from backup_accounts directly');

select tests.throws($$select public.backup_put(tests.survey(tests.s(2)) || '{"photo_uri": "file:///data/photo.jpg"}', null, tests.d1(), 1, 1)$$, '22023', 'a payload with a photo path is refused');
select tests.throws($$select public.backup_put(tests.survey(tests.s(2)) || '{"photo_status": "present"}', null, tests.d1(), 1, 1)$$, '22023', 'a payload with photo status is refused');
select tests.throws($$select public.backup_put(jsonb_set(tests.survey(tests.s(2)), '{recommendations}', (tests.survey(tests.s(2)) -> 'recommendations') - 4), null, tests.d1(), 1, 1)$$, '22023', 'four results are refused');
select tests.throws($$select public.backup_put(jsonb_set(tests.survey(tests.s(2)), '{recommendations,4,rank}', '4'), null, tests.d1(), 1, 1)$$, '22023', 'a repeated rank is refused');
select tests.throws($$select public.backup_put(jsonb_set(tests.survey(tests.s(2)), '{recommendations,4,profile_version}', '9'), null, tests.d1(), 1, 1)$$, '23503', 'a result for an unknown profile version is refused');
select tests.throws($$select public.backup_put(tests.survey(tests.s(2), repeat('x', 501)), null, tests.d1(), 1, 1)$$, '22023', 'notes over 500 characters are refused');
select tests.throws($$select public.backup_put(tests.survey(tests.s(2)) || '{"water_temp_c": 27}', null, tests.d1(), 1, 1)$$, '22023', 'an assumed temperature other than 28 °C is refused');
select tests.throws($$select public.backup_put(tests.survey(tests.s(2)) || '{"salinity_ppt": 41}', null, tests.d1(), 1, 1)$$, '22023', 'salinity above 40 ppt is refused');
select tests.throws($$select public.backup_put(tests.survey(tests.s(2)) || '{"water_body_type": "sea"}', null, tests.d1(), 1, 1)$$, '22023', 'an unknown water-body type is refused');
select tests.throws($$select public.backup_put(tests.survey(tests.s(2)) || '{"latitude": "14.6"}', null, tests.d1(), 1, 1)$$, '22023', 'a number sent as text is refused');
select tests.throws($$select public.backup_put(tests.survey(tests.s(2)) || '{"captured_at": "2026-12-05 08:30"}', null, tests.d1(), 1, 1)$$, '22023', 'a time without a zone is refused');
select tests.throws($$select public.backup_put(tests.survey(tests.s(2)), null, tests.d1(), 1, 2)$$, '22023', 'an epoch newer than the account''s is refused');
select tests.ok((select count(*) from public.survey_backups) = 1, 'no refused upload wrote anything');

-- ---------------------------------------------------------------------------
-- Notes: compare-and-set, edit-time rule, ties, clock clamp, immutable assessment
-- ---------------------------------------------------------------------------

select tests.ok(
  public.backup_put(tests.survey(tests.s(1), 'second', '2026-12-05T10:00:00Z'), 1, tests.d1(), 2, 1)
    @> '{"status": "applied", "server_rev": 2, "submitted_rev": 2}',
  'an edit on the current server_rev is applied');
select tests.ok(
  public.backup_put(tests.survey(tests.s(1), 'older', '2026-12-05T09:30:00Z'), 1, tests.d2(), 1, 1)
    @> '{"status": "superseded", "server_rev": 2, "notes": "second"}',
  'a stale, earlier edit is superseded and returns the server notes');
select tests.ok(
  public.backup_put(tests.survey(tests.s(1), 'later', '2026-12-05T11:00:00Z'), 1, tests.d2(), 2, 1)
    @> '{"status": "applied", "server_rev": 3}',
  'a stale but later edit wins by edit time');
select tests.ok(
  public.backup_put(tests.survey(tests.s(1), 'tie', '2026-12-05T11:00:00Z'), 1, tests.d1(), 3, 1)
    @> '{"status": "superseded", "server_rev": 3, "notes": "later"}',
  'an edit-time tie keeps the server copy');
select tests.ok(
  public.backup_put(
    tests.survey(tests.s(1), 'future', to_char(now() + interval '1 hour', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')),
    1, tests.d1(), 4, 1) @> '{"status": "applied", "server_rev": 4}',
  'an edit from a phone with a future clock is applied');
select tests.ok(
  (select notes_edited_at <= now() from public.survey_backups where survey_id = tests.s(1)),
  'its edit time is clamped to the server clock');
select tests.throws($$select public.backup_put(tests.survey(tests.s(1), 'moved', null, 15.0), 4, tests.d1(), 5, 1)$$, '23514', 'a changed assessment is refused');

-- ---------------------------------------------------------------------------
-- User B: isolation
-- ---------------------------------------------------------------------------

select tests.login(tests.b(), 'authenticated');
select tests.ok((public.backup_account() ->> 'epoch')::int = 1, 'B sets up backup');
select tests.throws($$select public.backup_put(tests.survey(tests.s(1), 'hijack'), 4, tests.d2(), 1, 1)$$, '42501', 'B cannot upload over A''s survey ID');
select tests.throws($$select public.backup_delete(tests.s(1), null, 1)$$, '42501', 'B cannot delete A''s survey');
select tests.ok((select count(*) from public.survey_backups) = 0, 'B sees none of A''s backups');
select tests.ok((select count(*) from public.backup_accounts) = 1, 'B sees only its own backup account');
select tests.ok(
  public.backup_put(tests.survey(tests.s(3), 'b notes'), null, tests.d2(), 1, 1) @> '{"status": "applied"}',
  'B uploads its own survey');

select tests.login(tests.a(), 'authenticated');
select tests.ok(
  (select count(*) from public.survey_backups) = 1
  and (select notes from public.survey_backups where survey_id = tests.s(1)) = 'future',
  'A''s survey is unchanged and A cannot see B''s');

-- ---------------------------------------------------------------------------
-- Batches
-- ---------------------------------------------------------------------------

select tests.ok(
  (select r -> 0 ->> 'status' = 'applied'
      and r -> 1 ->> 'status' = 'error' and r -> 1 ->> 'code' = '22023'
      and jsonb_array_length(r) = 2
   from (select public.backup_put_batch(jsonb_build_array(
           jsonb_build_object('survey', tests.survey(tests.s(4)), 'base_rev', null, 'device_id', tests.d1(), 'local_rev', 1),
           jsonb_build_object('survey', tests.survey(tests.s(5)) || '{"photo_uri": "x"}', 'device_id', tests.d1(), 'local_rev', 1)),
         1) as r) as t),
  'a batch returns one result per item and a bad item does not fail the others');
select tests.ok((select count(*) from public.survey_backups where survey_id in (tests.s(4), tests.s(5))) = 1, 'only the valid batch item was stored');
select tests.throws(
  $$select public.backup_put_batch(
      (select jsonb_agg(jsonb_build_object('survey', tests.survey(tests.s(100 + i)), 'device_id', tests.d1(), 'local_rev', 1))
       from generate_series(1, 51) as i), 1)$$,
  '22023', 'a batch of 51 is refused');

-- ---------------------------------------------------------------------------
-- Deletion and tombstones
-- ---------------------------------------------------------------------------

select tests.ok(
  public.backup_delete(tests.s(1), '2026-12-06T00:00:00Z', 1) @> '{"status": "deleted", "server_rev": 5}',
  'A deletes a survey: a tombstone with a new server_rev');
select tests.ok(
  (select deleted_at is not null and notes is null and latitude is null and recommendations is null
          and last_device_id is null
   from public.survey_backups where survey_id = tests.s(1)),
  'the tombstone keeps no survey content');
select tests.ok(
  public.backup_put(tests.survey(tests.s(1), 'resurrect', '2030-01-01T00:00:00Z'), 5, tests.d2(), 9, 1)
    @> '{"status": "deleted"}',
  'an upload of a deleted survey is answered deleted, whatever its edit time');
select tests.ok(
  public.backup_delete(tests.s(1), null, 1) @> '{"status": "deleted", "server_rev": 5}',
  'deleting again is idempotent');
select tests.ok(
  public.backup_delete(tests.s(6), null, 1) @> '{"status": "deleted", "server_rev": 1}',
  'deleting a survey never uploaded creates a tombstone');
select tests.ok(
  public.backup_put(tests.survey(tests.s(6)), null, tests.d2(), 1, 1) @> '{"status": "deleted"}',
  'a queued upload of that survey from another phone cannot bring it back');

-- ---------------------------------------------------------------------------
-- Clearing cloud backups
-- ---------------------------------------------------------------------------

select tests.ok(public.backup_clear() @> '{"status": "cleared", "epoch": 2}', 'A clears cloud backups: epoch 2');
select tests.ok((select count(*) from public.survey_backups) = 0, 'A''s backups and tombstones are gone');
select tests.ok(
  public.backup_put(tests.survey(tests.s(4)), null, tests.d2(), 1, 1) @> '{"status": "backup_cleared", "epoch": 2}',
  'another phone still on epoch 1 is told backup_cleared');
select tests.ok(
  public.backup_delete(tests.s(4), null, 1) @> '{"status": "backup_cleared", "epoch": 2}',
  'a deletion intent on epoch 1 is told backup_cleared');
select tests.ok(
  (select r -> 0 ->> 'status' = 'backup_cleared'
   from (select public.backup_put_batch(jsonb_build_array(
           jsonb_build_object('survey', tests.survey(tests.s(4)), 'device_id', tests.d2(), 'local_rev', 1)), 1) as r) as t),
  'a batch on epoch 1 is told backup_cleared per item');
select tests.ok((select count(*) from public.survey_backups) = 0, 'nothing was re-uploaded after the clear');
select tests.ok(
  public.backup_put(tests.survey(tests.s(4)), null, tests.d1(), 1, 2) @> '{"status": "applied", "server_rev": 1}',
  'turning backup on again with the new epoch uploads normally');

select tests.login(tests.b(), 'authenticated');
select tests.ok(
  (select count(*) from public.survey_backups) = 1
  and (select epoch from public.backup_accounts) = 1,
  'A''s clear left B''s backups and epoch unchanged');

-- ---------------------------------------------------------------------------
-- Species profiles as a field user
-- ---------------------------------------------------------------------------

select tests.login(tests.a(), 'authenticated');
select tests.ok(tests.affected($$update public.species_profiles set common_name = 'X' returning 1$$) = 0, 'A cannot edit a published profile');
select tests.ok(tests.affected($$update public.species_profiles set is_current = false returning 1$$) = 0, 'A cannot move the current pointer');
select tests.throws($$delete from public.species_profiles$$, '42501', 'A cannot delete profiles');
select tests.throws(
  $$insert into public.species_profiles (species_id, profile_version, common_name, local_name, scientific_name,
      temperature_breakpoints, salinity_breakpoints, citations)
    values ('tilapia_nile', 2, 'Nile Tilapia', 'Tilapia', 'Oreochromis niloticus',
      '[[14, 0], [27, 1], [32, 1], [38, 0]]', '[[0, 1], [8, 1], [21.6, 0]]', '["https://example.org/a"]')$$,
  '42501', 'A cannot publish a profile version');
select tests.login(tests.a(), 'authenticated', '{"role": "admin"}');
select tests.ok(tests.affected($$update public.species_profiles set is_current = is_current returning 1$$) = 5,
  'the admin claim is read from the token (control for the next block)');
select tests.login(tests.a(), 'authenticated');

-- ---------------------------------------------------------------------------
-- Account deletion requests
-- ---------------------------------------------------------------------------

select tests.ok(tests.affected($$insert into public.account_deletion_requests (user_id) values (auth.uid()) returning 1$$) = 1, 'A files a deletion request for itself');
select tests.throws($$insert into public.account_deletion_requests (user_id) values (tests.b())$$, '42501', 'A cannot file a request for B');
select tests.throws($$insert into public.account_deletion_requests (user_id, status) values (tests.a(), 'completed')$$, '42501', 'A cannot set a request''s status');
select tests.throws($$update public.account_deletion_requests set status = 'completed'$$, '42501', 'A cannot update its request');
select tests.throws($$delete from public.account_deletion_requests$$, '42501', 'A cannot delete its request');
select tests.throws($$insert into public.account_deletion_requests (user_id) values (auth.uid())$$, '23505', 'A has one open request at a time');
select tests.login(tests.b(), 'authenticated');
select tests.ok((select count(*) from public.account_deletion_requests) = 0, 'B cannot see A''s request');

-- ---------------------------------------------------------------------------
-- Species profiles as an administrator
-- ---------------------------------------------------------------------------

select tests.login(tests.admin(), 'authenticated', '{"role": "admin"}');
select tests.throws($$update public.species_profiles set common_name = 'Tilapia!' where species_id = 'tilapia_nile'$$, '42501', 'an admin cannot edit a published version');
select tests.throws($$delete from public.species_profiles where species_id = 'carp_common'$$, '42501', 'an admin cannot delete a version');
select tests.throws($$update public.species_profiles set is_current = false, retired_at = now() where species_id = 'carp_common'$$, '23514', 'retiring without a replacement leaves four current profiles and is refused at commit');

do $$
begin
  update public.species_profiles set is_current = false where species_id = 'tilapia_nile' and is_current;
  insert into public.species_profiles (species_id, profile_version, common_name, local_name, scientific_name,
    temperature_breakpoints, salinity_breakpoints, citations, is_current)
  values ('tilapia_nile', 2, 'Nile Tilapia', 'Tilapia', 'Oreochromis niloticus',
    '[[14, 0], [26, 1], [32, 1], [38, 0]]', '[[0, 1], [8, 1], [21.6, 0]]', '["https://doi.org/10.1111/raq.12331"]', true);
end;
$$;
select tests.ok(
  (select profile_version from public.species_profiles where species_id = 'tilapia_nile' and is_current) = 2
  and (select count(*) from public.species_profiles where species_id = 'tilapia_nile') = 2
  and (select count(*) from public.species_profiles where is_current) = 5,
  'an admin publishes tilapia v2; v1 stays for history');
select tests.throws(
  $$insert into public.species_profiles (species_id, profile_version, common_name, local_name, scientific_name,
      temperature_breakpoints, salinity_breakpoints, citations)
    values ('milkfish', 1, 'Milkfish', 'Bangus', 'Chanos chanos', '[[15, 0], [40, 0]]', '[[0, 1], [70, 0]]', '["https://example.org/a"]')$$,
  '23514', 'a version not higher than the latest is refused');
select tests.throws(
  $$update public.species_profiles set is_current = (profile_version = 1) where species_id = 'tilapia_nile'$$,
  '23514', 'an older version cannot become current again');
select tests.throws(
  $$insert into public.species_profiles (species_id, profile_version, common_name, local_name, scientific_name,
      temperature_breakpoints, salinity_breakpoints, citations)
    values ('tilapia_nile', 3, 'Nile Tilapia', 'Tilapia', 'Oreochromis niloticus', '[[27, 1], [14, 0]]', '[[0, 1], [21.6, 0]]', '["https://example.org/a"]')$$,
  '23514', 'a curve whose inputs do not increase is refused');
select tests.throws(
  $$insert into public.species_profiles (species_id, profile_version, common_name, local_name, scientific_name,
      temperature_breakpoints, salinity_breakpoints, citations)
    values ('tilapia_nile', 3, 'Nile Tilapia', 'Tilapia', 'Oreochromis niloticus', '[[14, 0], [27, 1.5]]', '[[0, 1], [21.6, 0]]', '["https://example.org/a"]')$$,
  '23514', 'a suitability above 1 is refused');
select tests.throws(
  $$insert into public.species_profiles (species_id, profile_version, common_name, local_name, scientific_name,
      temperature_breakpoints, salinity_breakpoints, citations)
    values ('tilapia_nile', 3, 'Nile Tilapia', 'Tilapia', 'Oreochromis niloticus', '[[14, 0], [27, 1]]', '[[0, 1], [21.6, 0]]', '["http://example.org/a"]')$$,
  '23514', 'a non-HTTPS source is refused');
update public.species_profiles set retired_at = now() where species_id = 'tilapia_nile' and profile_version = 1;
select tests.throws(
  $$update public.species_profiles set retired_at = null where species_id = 'tilapia_nile' and profile_version = 1$$,
  '42501', 'retirement is permanent');

-- ---------------------------------------------------------------------------
-- As the database owner (dashboard / service role)
-- ---------------------------------------------------------------------------

reset role;
select tests.throws($$delete from public.species_profiles where profile_version = 1$$, '42501', 'even the owner cannot delete a published version');
select tests.throws($$truncate public.species_profiles cascade$$, '42501', 'even the owner cannot truncate profiles');

delete from auth.users where id = tests.b();
select tests.ok(
  (select count(*) from public.survey_backups where user_id = tests.b()) = 0
  and (select count(*) from public.backup_accounts where user_id = tests.b()) = 0,
  'deleting a user removes their backups, tombstones and epoch');
select tests.ok(
  (select count(*) from public.account_deletion_requests where user_id = tests.a()) = 1,
  'deletion requests are not tied to the user row, so the audit record survives');

\echo 'All #96 database checks passed.'
