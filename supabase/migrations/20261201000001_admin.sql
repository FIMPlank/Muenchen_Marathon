-- Christmas Munich Marathon · admin functions (no extra login: any joined member may manage
-- checkpoints and members). Writes to stops/profiles of others happen ONLY through these RPCs.

create or replace function marathon.admin_upsert_stop(
  p_id int,
  p_name text,
  p_subtitle text,
  p_lat float8,
  p_lng float8,
  p_radius int
) returns marathon.stops
language plpgsql security definer set search_path = '' as $$
declare v marathon.stops;
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  if p_id is null then
    insert into marathon.stops (id, "order", name, subtitle, lat, lng, radius_m)
    values (
      coalesce((select max(id) from marathon.stops), 0) + 1,
      coalesce((select max("order") from marathon.stops), 0) + 1,
      btrim(p_name), nullif(btrim(coalesce(p_subtitle, '')), ''), p_lat, p_lng, coalesce(p_radius, 75)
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

-- re-number "order" 1..n in the given id sequence (two-phase: unique index on "order")
create or replace function marathon_private.apply_stop_order(p_ids int[]) returns void
language plpgsql set search_path = '' as $$
begin
  update marathon.stops set "order" = "order" + 100000 where true; -- explicit WHERE for pg-safeupdate (PostgREST sessions)
  update marathon.stops s set "order" = o.pos
    from unnest(p_ids) with ordinality as o(id, pos)
    where s.id = o.id;
end $$;

create or replace function marathon.admin_delete_stop(p_id int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  -- Glühwein / check-ins must belong to a stop → remove them; treats & photos keep stop_id = null (FK)
  delete from marathon.checklist_entries where stop_id = p_id and kind in ('gluehwein', 'checkin');
  delete from marathon.stops where id = p_id;
  perform marathon_private.apply_stop_order(array(select id from marathon.stops order by "order"));
end $$;

create or replace function marathon.admin_reorder_stops(p_ids int[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  if p_ids is null
     or cardinality(p_ids) <> (select count(*) from marathon.stops)
     or (select count(distinct x) from unnest(p_ids) x) <> cardinality(p_ids)
     or exists (select 1 from unnest(p_ids) x where x not in (select id from marathon.stops)) then
    raise exception 'reorder_must_list_every_stop_once' using errcode = '22023';
  end if;
  perform marathon_private.apply_stop_order(p_ids);
end $$;

-- removes the member's profile; entries, location and photo rows cascade.
-- auth.users is NOT touched (the Supabase project is shared with another app).
create or replace function marathon.admin_delete_member(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  delete from marathon.profiles where id = p_user;
end $$;

revoke all on function marathon.admin_upsert_stop(int, text, text, float8, float8, int) from public, anon;
revoke all on function marathon.admin_delete_stop(int) from public, anon;
revoke all on function marathon.admin_reorder_stops(int[]) from public, anon;
revoke all on function marathon.admin_delete_member(uuid) from public, anon;
revoke all on function marathon_private.apply_stop_order(int[]) from public, anon, authenticated;
grant execute on function marathon.admin_upsert_stop(int, text, text, float8, float8, int) to authenticated;
grant execute on function marathon.admin_delete_stop(int) to authenticated;
grant execute on function marathon.admin_reorder_stops(int[]) to authenticated;
grant execute on function marathon.admin_delete_member(uuid) to authenticated;

-- admin cleanup of a removed member's photo files
drop policy if exists "marathon photos: members delete (admin)" on storage.objects;
create policy "marathon photos: members delete (admin)" on storage.objects
  for delete to authenticated
  using (bucket_id = 'marathon-photos' and marathon.is_member());

-- live checkpoint updates for every phone
alter table marathon.stops replica identity full;
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'marathon' and tablename = 'stops') then
    alter publication supabase_realtime add table marathon.stops;
  end if;
end $$;
