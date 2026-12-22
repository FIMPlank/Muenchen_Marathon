-- Third edition "Costa Blanca Classic": cycling week in Dénia (7 stage days).
-- Adds: 'costablanca' to every edition check, its own join code, stop kinds/days/climb foot,
-- cafe/summit/finish_drink checklist kinds, location alerts, planned routes, uploaded rides
-- (+ private GPX bucket) and a free-text info page per edition.

-- ───────────────────────── 'costablanca' in every edition check ─────────────────────────
-- drops whatever check on <table> mentions "edition" (auto-named or not) and re-adds one
do $$
declare
  t text;
  c record;
begin
  foreach t in array array['settings', 'stops', 'checklist_entries', 'photos', 'dares'] loop
    for c in
      select con.conname
      from pg_constraint con
      where con.conrelid = format('marathon.%I', t)::regclass and con.contype = 'c'
        and pg_get_constraintdef(con.oid) ilike '%edition%'
    loop
      execute format('alter table marathon.%I drop constraint %I', t, c.conname);
    end loop;
    execute format(
      'alter table marathon.%1$I add constraint %2$I check (edition in (''christkindl'', ''muenchen'', ''costablanca''))',
      t, t || '_edition_check');
  end loop;
end $$;

-- ───────────────────────── group codes ─────────────────────────
alter table marathon_private.settings add column if not exists group_code_costablanca text;

create or replace function marathon.join_group(
  p_code text,
  p_display_name text,
  p_emoji text default '🎅',
  p_color text default '#e63946'
) returns marathon.profiles
language plpgsql security definer set search_path = '' as $$
declare
  v_code text;
  v_uid uuid := auth.uid();
  v_profile marathon.profiles;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select case m.edition
           when 'muenchen' then s.group_code_muenchen
           when 'costablanca' then s.group_code_costablanca
           else s.group_code end
    into v_code
    from marathon_private.settings s, marathon.settings m
    where s.id = 1 and m.id = 1;
  if v_code is null or lower(btrim(coalesce(p_code, ''))) <> lower(btrim(v_code)) then
    raise exception 'bad_code' using errcode = 'P0001', hint = 'Wrong group code';
  end if;
  insert into marathon.profiles (id, display_name, emoji, color)
  values (v_uid, btrim(p_display_name), coalesce(p_emoji, '🎅'), coalesce(p_color, '#e63946'))
  on conflict (id) do update
    set display_name = excluded.display_name, emoji = excluded.emoji, color = excluded.color
  returning * into v_profile;
  return v_profile;
end $$;

create or replace function marathon.admin_set_edition(p text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  if p is null or p not in ('christkindl', 'muenchen', 'costablanca') then
    raise exception 'bad_edition' using errcode = '22023';
  end if;
  update marathon.settings set edition = p where id = 1;
end $$;

create or replace function marathon.admin_set_group_code(p_edition text, p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare v text := btrim(coalesce(p_code, ''));
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  if p_edition is null or p_edition not in ('christkindl', 'muenchen', 'costablanca') then
    raise exception 'bad_edition' using errcode = '22023';
  end if;
  if char_length(v) < 3 or char_length(v) > 40 then
    raise exception 'bad_code_length' using errcode = '22023';
  end if;
  if p_edition = 'muenchen' then
    update marathon_private.settings set group_code_muenchen = v where id = 1;
  elsif p_edition = 'costablanca' then
    update marathon_private.settings set group_code_costablanca = v where id = 1;
  else
    update marathon_private.settings set group_code = v where id = 1;
  end if;
end $$;

create or replace function marathon.admin_get_group_codes() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  select jsonb_build_object('christkindl', s.group_code, 'muenchen', s.group_code_muenchen,
                            'costablanca', s.group_code_costablanca)
    into r from marathon_private.settings s where s.id = 1;
  return r;
end $$;

revoke all on function marathon.admin_set_edition(text) from public, anon;
revoke all on function marathon.admin_set_group_code(text, text) from public, anon;
revoke all on function marathon.admin_get_group_codes() from public, anon;
grant execute on function marathon.admin_set_edition(text) to authenticated;
grant execute on function marathon.admin_set_group_code(text, text) to authenticated;
grant execute on function marathon.admin_get_group_codes() to authenticated;

-- ───────────────────────── stops: kind / day / foot of the climb ─────────────────────────
alter table marathon.stops add column if not exists kind text not null default 'checkpoint';
alter table marathon.stops add column if not exists day int;
alter table marathon.stops add column if not exists foot_lat double precision;
alter table marathon.stops add column if not exists foot_lng double precision;

alter table marathon.stops drop constraint if exists stops_kind_check;
alter table marathon.stops add constraint stops_kind_check
  check (kind in ('checkpoint', 'cafe', 'summit', 'finish'));
alter table marathon.stops drop constraint if exists stops_day_check;
alter table marathon.stops add constraint stops_day_check check (day is null or day between 1 and 14);
alter table marathon.stops drop constraint if exists stops_foot_check;
alter table marathon.stops add constraint stops_foot_check
  check ((foot_lat is null) = (foot_lng is null)
         and (foot_lat is null or (foot_lat between -90 and 90 and foot_lng between -180 and 180)));

-- the old 6-arg signature is replaced by one with optional extras (old calls keep working).
-- On edit: kind keeps its value when null; day/foot_* are set as given (null clears them).
drop function if exists marathon.admin_upsert_stop(int, text, text, float8, float8, int);
create or replace function marathon.admin_upsert_stop(
  p_id int,
  p_name text,
  p_subtitle text,
  p_lat float8,
  p_lng float8,
  p_radius int,
  p_kind text default null,
  p_day int default null,
  p_foot_lat float8 default null,
  p_foot_lng float8 default null
) returns marathon.stops
language plpgsql security definer set search_path = '' as $$
declare
  v marathon.stops;
  v_ed text;
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  if p_id is null then
    select m.edition into v_ed from marathon.settings m where m.id = 1;
    insert into marathon.stops (id, "order", name, subtitle, lat, lng, radius_m, edition, kind, day, foot_lat, foot_lng)
    values (
      coalesce((select max(id) from marathon.stops), 0) + 1,
      coalesce((select max("order") from marathon.stops where edition = v_ed), 0) + 1,
      btrim(p_name), nullif(btrim(coalesce(p_subtitle, '')), ''), p_lat, p_lng, coalesce(p_radius, 75), v_ed,
      coalesce(p_kind, 'checkpoint'), p_day, p_foot_lat, p_foot_lng
    )
    returning * into v;
  else
    update marathon.stops
      set name = btrim(p_name), subtitle = nullif(btrim(coalesce(p_subtitle, '')), ''),
          lat = p_lat, lng = p_lng, radius_m = coalesce(p_radius, radius_m),
          kind = coalesce(p_kind, kind), day = p_day, foot_lat = p_foot_lat, foot_lng = p_foot_lng
      where id = p_id
    returning * into v;
    if v.id is null then raise exception 'stop_not_found' using errcode = 'P0002'; end if;
  end if;
  return v;
end $$;
revoke all on function marathon.admin_upsert_stop(int, text, text, float8, float8, int, text, int, float8, float8) from public, anon;
grant execute on function marathon.admin_upsert_stop(int, text, text, float8, float8, int, text, int, float8, float8) to authenticated;

-- ───────────────────────── checklist kinds ─────────────────────────
alter table marathon.checklist_entries drop constraint if exists checklist_entries_kind_check;
alter table marathon.checklist_entries add constraint checklist_entries_kind_check
  check (kind in ('gluehwein', 'treat', 'checkin', 'mass', 'weissbier', 'brotzeit', 'cafe', 'summit', 'finish_drink'));

-- one per person per stop (Café / Gipfel / Zielgetränk too)
drop index if exists marathon.checklist_one_per_stop;
create unique index checklist_one_per_stop
  on marathon.checklist_entries (user_id, stop_id, kind)
  where kind in ('gluehwein', 'checkin', 'mass', 'cafe', 'summit', 'finish_drink');

create or replace function marathon.admin_delete_stop(p_id int) returns void
language plpgsql security definer set search_path = '' as $$
declare v_ed text;
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  select edition into v_ed from marathon.stops where id = p_id;
  if v_ed is null then return; end if;
  -- entries that must belong to a stop are removed; treats / Brotzeiten & photos keep stop_id = null (FK)
  delete from marathon.checklist_entries
    where stop_id = p_id and kind in ('gluehwein', 'checkin', 'mass', 'weissbier', 'cafe', 'summit', 'finish_drink');
  delete from marathon.stops where id = p_id;
  perform marathon_private.apply_stop_order(v_ed, array(select id from marathon.stops where edition = v_ed order by "order"));
end $$;

-- ───────────────────────── locations: alert type ─────────────────────────
alter table marathon.locations add column if not exists alert text;
alter table marathon.locations drop constraint if exists locations_alert_check;
alter table marathon.locations add constraint locations_alert_check
  check (alert is null or alert in ('lost', 'flat', 'wait'));

-- ───────────────────────── routes (planned stage tracks) ─────────────────────────
create table if not exists marathon.routes (
  id uuid primary key default gen_random_uuid(),
  edition text not null default 'costablanca' check (edition in ('christkindl', 'muenchen', 'costablanca')),
  day int not null check (day between 1 and 14),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  source_url text check (source_url is null or char_length(source_url) <= 500),
  distance_m double precision not null default 0 check (distance_m >= 0),
  elevation_gain_m double precision not null default 0 check (elevation_gain_m >= 0),
  points jsonb not null default '[]'::jsonb check (jsonb_typeof(points) = 'array' and jsonb_array_length(points) <= 5000),
  created_at timestamptz not null default now(),
  unique (edition, day)
);

-- ───────────────────────── rides (uploaded by riders) ─────────────────────────
create table if not exists marathon.rides (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references marathon.profiles (id) on delete cascade,
  edition text not null default 'costablanca' check (edition in ('christkindl', 'muenchen', 'costablanca')),
  day int not null check (day between 1 and 14),
  distance_m double precision not null default 0 check (distance_m >= 0),
  elevation_gain_m double precision not null default 0 check (elevation_gain_m >= 0),
  moving_time_s int not null default 0 check (moving_time_s >= 0),
  started_at timestamptz,
  climbs jsonb not null default '[]'::jsonb check (jsonb_typeof(climbs) = 'array' and jsonb_array_length(climbs) <= 50),
  source_url text check (source_url is null or char_length(source_url) <= 500),
  storage_path text unique,
  created_at timestamptz not null default now(),
  -- raw GPX lives in the rider's own folder: <user_id>/<ride_id>.gpx
  constraint rides_path_in_own_folder check (storage_path is null or storage_path like user_id::text || '/%')
);
create index if not exists rides_edition_day_idx on marathon.rides (edition, day);
create index if not exists rides_user_idx on marathon.rides (user_id);

-- ───────────────────────── info (free text per edition) ─────────────────────────
create table if not exists marathon.info (
  edition text primary key check (edition in ('christkindl', 'muenchen', 'costablanca')),
  text text not null default '' check (char_length(text) <= 20000),
  updated_at timestamptz not null default now()
);

-- ───────────────────────── privileges + RLS ─────────────────────────
revoke all on marathon.routes, marathon.rides, marathon.info from anon;
grant select on marathon.routes, marathon.info to authenticated;     -- writes only via admin RPCs
grant select, insert, delete on marathon.rides to authenticated;      -- own rows

alter table marathon.routes enable row level security;
alter table marathon.rides enable row level security;
alter table marathon.info enable row level security;

drop policy if exists "routes: members read" on marathon.routes;
create policy "routes: members read" on marathon.routes
  for select to authenticated using (marathon.is_member());
drop policy if exists "info: members read" on marathon.info;
create policy "info: members read" on marathon.info
  for select to authenticated using (marathon.is_member());
drop policy if exists "rides: members read" on marathon.rides;
create policy "rides: members read" on marathon.rides
  for select to authenticated using (marathon.is_member());
drop policy if exists "rides: insert own" on marathon.rides;
create policy "rides: insert own" on marathon.rides
  for insert to authenticated with check (user_id = auth.uid() and marathon.is_member());
drop policy if exists "rides: delete own" on marathon.rides;
create policy "rides: delete own" on marathon.rides
  for delete to authenticated using (user_id = auth.uid());

-- ───────────────────────── admin RPCs ─────────────────────────
-- create/replace the route of a stage day in the ACTIVE edition.
-- p_id of an existing route → edit it; otherwise insert (same day replaces the old route).
create or replace function marathon.admin_upsert_route(
  p_id uuid,
  p_day int,
  p_name text,
  p_source_url text,
  p_distance_m float8,
  p_elevation_gain_m float8,
  p_points jsonb
) returns marathon.routes
language plpgsql security definer set search_path = '' as $$
declare
  v marathon.routes;
  v_ed text;
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  select m.edition into v_ed from marathon.settings m where m.id = 1;
  if p_id is not null and exists (select 1 from marathon.routes where id = p_id) then
    update marathon.routes
      set day = p_day, name = btrim(p_name), source_url = nullif(btrim(coalesce(p_source_url, '')), ''),
          distance_m = coalesce(p_distance_m, 0), elevation_gain_m = coalesce(p_elevation_gain_m, 0),
          points = coalesce(p_points, '[]'::jsonb)
      where id = p_id
    returning * into v;
  else
    insert into marathon.routes (id, edition, day, name, source_url, distance_m, elevation_gain_m, points)
    values (coalesce(p_id, gen_random_uuid()), v_ed, p_day, btrim(p_name),
            nullif(btrim(coalesce(p_source_url, '')), ''), coalesce(p_distance_m, 0),
            coalesce(p_elevation_gain_m, 0), coalesce(p_points, '[]'::jsonb))
    on conflict (edition, day) do update
      set name = excluded.name, source_url = excluded.source_url, distance_m = excluded.distance_m,
          elevation_gain_m = excluded.elevation_gain_m, points = excluded.points
    returning * into v;
  end if;
  return v;
end $$;

create or replace function marathon.admin_delete_route(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  delete from marathon.routes where id = p_id;
end $$;

create or replace function marathon.admin_set_info(p_text text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_ed text;
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  select m.edition into v_ed from marathon.settings m where m.id = 1;
  insert into marathon.info (edition, text, updated_at) values (v_ed, coalesce(p_text, ''), now())
  on conflict (edition) do update set text = excluded.text, updated_at = now();
end $$;

revoke all on function marathon.admin_upsert_route(uuid, int, text, text, float8, float8, jsonb) from public, anon;
revoke all on function marathon.admin_delete_route(uuid) from public, anon;
revoke all on function marathon.admin_set_info(text) from public, anon;
grant execute on function marathon.admin_upsert_route(uuid, int, text, text, float8, float8, jsonb) to authenticated;
grant execute on function marathon.admin_delete_route(uuid) to authenticated;
grant execute on function marathon.admin_set_info(text) to authenticated;

-- ───────────────────────── realtime ─────────────────────────
alter table marathon.routes replica identity full;
alter table marathon.rides replica identity full;
alter table marathon.info replica identity full;
do $$
declare t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    raise notice 'publication supabase_realtime missing – skipping realtime setup';
    return;
  end if;
  foreach t in array array['routes', 'rides', 'info'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'marathon' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table marathon.%I', t);
    end if;
  end loop;
end $$;

-- ───────────────────────── storage: private GPX bucket ─────────────────────────
-- files live at <user_id>/<ride_id>.gpx
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('marathon-rides', 'marathon-rides', false, 5242880,
        array['application/gpx+xml', 'application/xml', 'text/xml'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "marathon rides: members read" on storage.objects;
create policy "marathon rides: members read" on storage.objects
  for select to authenticated
  using (bucket_id = 'marathon-rides' and marathon.is_member());

drop policy if exists "marathon rides: insert own folder" on storage.objects;
create policy "marathon rides: insert own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'marathon-rides' and marathon.is_member()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "marathon rides: update own folder" on storage.objects;
create policy "marathon rides: update own folder" on storage.objects
  for update to authenticated
  using (bucket_id = 'marathon-rides' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'marathon-rides' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "marathon rides: delete own folder" on storage.objects;
create policy "marathon rides: delete own folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'marathon-rides' and (storage.foldername(name))[1] = auth.uid()::text);

-- admin cleanup of a removed member's GPX files (same as for photos)
drop policy if exists "marathon rides: members delete (admin)" on storage.objects;
create policy "marathon rides: members delete (admin)" on storage.objects
  for delete to authenticated
  using (bucket_id = 'marathon-rides' and marathon.is_member());

-- ───────────────────────── seed: example stops (edit later in the admin) ─────────────────────────
-- Keep in sync with src/data/stops.ts (SEED_COSTABLANCA). Foot of the Coll de Rates is approximate.
-- do nothing on conflict: re-applying must not overwrite admin edits.
insert into marathon.stops (id, "order", name, subtitle, lat, lng, radius_m, edition, kind, day, foot_lat, foot_lng) values
  (201, 1, 'Dénia · Start/Ziel', 'Strand', 38.8408, 0.1057, 100, 'costablanca', 'finish', null, null, null),
  (202, 2, 'Coll de Rates', 'Gipfel · Fußpunkt Parcent ca. (ungefähr)', 38.7186, -0.0870, 80, 'costablanca', 'summit', null, 38.7300, -0.1120),
  (203, 3, 'Café in Jalón/Xaló', 'Beispiel – im Admin anpassen', 38.7405, -0.0094, 60, 'costablanca', 'cafe', null, null, null)
on conflict (id) do nothing;
