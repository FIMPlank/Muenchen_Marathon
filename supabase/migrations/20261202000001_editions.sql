-- Editions: a second tour "München Marathon" (6 Munich breweries) next to the Christkindl tour.
-- The active edition is a group-wide setting (switchable by any member via RPC, live via realtime).
-- Stops, checklist entries, photos and dares belong to ONE edition; profiles + locations are shared.
-- Each edition has its own join code; join_group() checks the ACTIVE edition's code.

-- ───────────────────────── active edition setting ─────────────────────────
create table if not exists marathon.settings (
  id int primary key default 1 check (id = 1),
  edition text not null default 'christkindl' check (edition in ('christkindl', 'muenchen'))
);
insert into marathon.settings (id, edition) values (1, 'christkindl') on conflict (id) do nothing;

revoke all on marathon.settings from anon;
grant select on marathon.settings to authenticated;
alter table marathon.settings enable row level security;
drop policy if exists "settings: members read" on marathon.settings;
create policy "settings: members read" on marathon.settings
  for select to authenticated using (marathon.is_member());

alter table marathon.settings replica identity full;
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'marathon' and tablename = 'settings') then
    alter publication supabase_realtime add table marathon.settings;
  end if;
end $$;

-- ───────────────────────── group codes ─────────────────────────
-- group_code = Christkindl code (unchanged), group_code_muenchen = München Marathon code
alter table marathon_private.settings add column if not exists group_code_muenchen text;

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
  select case m.edition when 'muenchen' then s.group_code_muenchen else s.group_code end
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

-- ───────────────────────── edition columns ─────────────────────────
alter table marathon.stops add column if not exists edition text not null default 'christkindl'
  check (edition in ('christkindl', 'muenchen'));
alter table marathon.checklist_entries add column if not exists edition text not null default 'christkindl'
  check (edition in ('christkindl', 'muenchen'));
alter table marathon.photos add column if not exists edition text not null default 'christkindl'
  check (edition in ('christkindl', 'muenchen'));
alter table marathon.dares add column if not exists edition text not null default 'christkindl'
  check (edition in ('christkindl', 'muenchen'));

-- "order" must be unique per edition, not globally
do $$
declare c record;
begin
  for c in
    select con.conname
    from pg_constraint con
    join pg_attribute a on a.attrelid = con.conrelid and a.attnum = con.conkey[1]
    where con.conrelid = 'marathon.stops'::regclass and con.contype = 'u'
      and cardinality(con.conkey) = 1 and a.attname = 'order'
  loop
    execute format('alter table marathon.stops drop constraint %I', c.conname);
  end loop;
  if not exists (select 1 from pg_constraint where conrelid = 'marathon.stops'::regclass and conname = 'stops_edition_order_key') then
    alter table marathon.stops add constraint stops_edition_order_key unique (edition, "order");
  end if;
end $$;

create index if not exists checklist_edition_idx on marathon.checklist_entries (edition);
create index if not exists photos_edition_idx on marathon.photos (edition);
create index if not exists dares_edition_idx on marathon.dares (edition);

-- ───────────────────────── checklist kinds ─────────────────────────
alter table marathon.checklist_entries drop constraint if exists checklist_entries_kind_check;
alter table marathon.checklist_entries add constraint checklist_entries_kind_check
  check (kind in ('gluehwein', 'treat', 'checkin', 'mass', 'weissbier', 'brotzeit'));

-- only treats / Brotzeiten may be "on the way"; everything else belongs to a stop
alter table marathon.checklist_entries drop constraint if exists checklist_stop_required;
alter table marathon.checklist_entries add constraint checklist_stop_required
  check (kind in ('treat', 'brotzeit') or stop_id is not null);

-- one Glühwein / check-in / Maß per person per stop
drop index if exists marathon.checklist_one_per_stop;
create unique index checklist_one_per_stop
  on marathon.checklist_entries (user_id, stop_id, kind)
  where kind in ('gluehwein', 'checkin', 'mass');

-- Weißbier rule: once per tour a Maß may be replaced by 2 Weißbier at that SAME brewery
create or replace function marathon_private.weissbier_rule() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.kind <> 'weissbier' then return new; end if;
  if new.stop_id is null then
    raise exception 'weissbier_rule' using errcode = 'P0001', hint = 'Weissbier needs a stop';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('weissbier:' || new.user_id::text, 0));
  if exists (
    select 1 from marathon.checklist_entries e
    where e.user_id = new.user_id and e.edition = new.edition and e.kind = 'weissbier'
      and e.stop_id <> new.stop_id and e.id <> new.id
  ) or (
    select count(*) from marathon.checklist_entries e
    where e.user_id = new.user_id and e.edition = new.edition and e.kind = 'weissbier'
      and e.stop_id = new.stop_id and e.id <> new.id
  ) >= 2 then
    raise exception 'weissbier_rule' using errcode = 'P0001', hint = 'Max 2 Weissbier, at one brewery only';
  end if;
  return new;
end $$;
revoke all on function marathon_private.weissbier_rule() from public, anon, authenticated;
drop trigger if exists checklist_weissbier_rule on marathon.checklist_entries;
create trigger checklist_weissbier_rule before insert on marathon.checklist_entries
  for each row execute function marathon_private.weissbier_rule();

-- ───────────────────────── admin RPCs ─────────────────────────
create or replace function marathon.admin_set_edition(p text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  if p is null or p not in ('christkindl', 'muenchen') then
    raise exception 'bad_edition' using errcode = '22023';
  end if;
  update marathon.settings set edition = p where id = 1;
end $$;

create or replace function marathon.admin_set_group_code(p_edition text, p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare v text := btrim(coalesce(p_code, ''));
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  if p_edition is null or p_edition not in ('christkindl', 'muenchen') then
    raise exception 'bad_edition' using errcode = '22023';
  end if;
  if char_length(v) < 3 or char_length(v) > 40 then
    raise exception 'bad_code_length' using errcode = '22023';
  end if;
  if p_edition = 'muenchen' then
    update marathon_private.settings set group_code_muenchen = v where id = 1;
  else
    update marathon_private.settings set group_code = v where id = 1;
  end if;
end $$;

create or replace function marathon.admin_get_group_codes() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  select jsonb_build_object('christkindl', s.group_code, 'muenchen', s.group_code_muenchen)
    into r from marathon_private.settings s where s.id = 1;
  return r;
end $$;

revoke all on function marathon.admin_set_edition(text) from public, anon;
revoke all on function marathon.admin_set_group_code(text, text) from public, anon;
revoke all on function marathon.admin_get_group_codes() from public, anon;
grant execute on function marathon.admin_set_edition(text) to authenticated;
grant execute on function marathon.admin_set_group_code(text, text) to authenticated;
grant execute on function marathon.admin_get_group_codes() to authenticated;

-- edition-aware stop ordering (replaces the global version)
drop function if exists marathon_private.apply_stop_order(int[]);
create or replace function marathon_private.apply_stop_order(p_edition text, p_ids int[]) returns void
language plpgsql set search_path = '' as $$
begin
  update marathon.stops set "order" = "order" + 100000 where edition = p_edition;
  update marathon.stops s set "order" = o.pos
    from unnest(p_ids) with ordinality as o(id, pos)
    where s.id = o.id and s.edition = p_edition;
end $$;
revoke all on function marathon_private.apply_stop_order(text, int[]) from public, anon, authenticated;

-- new stops go into the ACTIVE edition; edits keep the stop's own edition
create or replace function marathon.admin_upsert_stop(
  p_id int,
  p_name text,
  p_subtitle text,
  p_lat float8,
  p_lng float8,
  p_radius int
) returns marathon.stops
language plpgsql security definer set search_path = '' as $$
declare
  v marathon.stops;
  v_ed text;
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  if p_id is null then
    select m.edition into v_ed from marathon.settings m where m.id = 1;
    insert into marathon.stops (id, "order", name, subtitle, lat, lng, radius_m, edition)
    values (
      coalesce((select max(id) from marathon.stops), 0) + 1,
      coalesce((select max("order") from marathon.stops where edition = v_ed), 0) + 1,
      btrim(p_name), nullif(btrim(coalesce(p_subtitle, '')), ''), p_lat, p_lng, coalesce(p_radius, 75), v_ed
    )
    returning * into v;
  else
    update marathon.stops
      set name = btrim(p_name), subtitle = nullif(btrim(coalesce(p_subtitle, '')), ''),
          lat = p_lat, lng = p_lng, radius_m = coalesce(p_radius, radius_m)
      where id = p_id
    returning * into v;
    if v.id is null then raise exception 'stop_not_found' using errcode = 'P0002'; end if;
  end if;
  return v;
end $$;

create or replace function marathon.admin_delete_stop(p_id int) returns void
language plpgsql security definer set search_path = '' as $$
declare v_ed text;
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  select edition into v_ed from marathon.stops where id = p_id;
  if v_ed is null then return; end if;
  -- entries that must belong to a stop are removed; treats / Brotzeiten & photos keep stop_id = null (FK)
  delete from marathon.checklist_entries
    where stop_id = p_id and kind in ('gluehwein', 'checkin', 'mass', 'weissbier');
  delete from marathon.stops where id = p_id;
  perform marathon_private.apply_stop_order(v_ed, array(select id from marathon.stops where edition = v_ed order by "order"));
end $$;

create or replace function marathon.admin_reorder_stops(p_ids int[]) returns void
language plpgsql security definer set search_path = '' as $$
declare v_ed text;
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  select m.edition into v_ed from marathon.settings m where m.id = 1;
  if p_ids is null
     or cardinality(p_ids) <> (select count(*) from marathon.stops where edition = v_ed)
     or (select count(distinct x) from unnest(p_ids) x) <> cardinality(p_ids)
     or exists (select 1 from unnest(p_ids) x where x not in (select id from marathon.stops where edition = v_ed)) then
    raise exception 'reorder_must_list_every_stop_once' using errcode = '22023';
  end if;
  perform marathon_private.apply_stop_order(v_ed, p_ids);
end $$;

-- ───────────────────────── seed: München Marathon breweries ─────────────────────────
-- Keep in sync with src/data/stops.ts (SEED_BREWERIES)
insert into marathon.stops (id, "order", name, subtitle, lat, lng, radius_m, edition) values
  (101, 1, 'Löwenbräukeller', 'Nymphenburger Str. 2', 48.1486, 11.5550, 60, 'muenchen'),
  (102, 2, 'Augustiner-Keller', 'Arnulfstr. 52 · Biergarten', 48.1443, 11.5527, 60, 'muenchen'),
  (103, 3, 'Hacker-Haus', 'Hacker-Pschorr · Sendlinger Str. 14', 48.1357, 11.5700, 60, 'muenchen'),
  (104, 4, 'Spatenhaus an der Oper', 'Spaten · Residenzstr. 12', 48.1400, 11.5780, 60, 'muenchen'),
  (105, 5, 'Hofbräuhaus', 'Platzl 9', 48.1376, 11.5799, 60, 'muenchen'),
  (106, 6, 'ZIEL: Paulaner am Nockherberg', 'Hochstr. 77', 48.1215, 11.5862, 60, 'muenchen')
on conflict (id) do update set
  "order" = excluded."order",
  name = excluded.name,
  subtitle = excluded.subtitle,
  lat = excluded.lat,
  lng = excluded.lng,
  radius_m = excluded.radius_m,
  edition = excluded.edition;
