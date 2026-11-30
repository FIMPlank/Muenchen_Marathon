-- RLS / membership assertions. Runs as superuser, impersonates roles via SET ROLE.
\set ON_ERROR_STOP 1
\o /dev/null
\set A '''aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'''
\set B '''bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'''
\set C '''cccccccc-cccc-4ccc-8ccc-cccccccccccc'''

insert into auth.users (id) values (:A), (:B), (:C);
update marathon_private.settings set group_code = 'Gluehwein2026' where id = 1;

-- helper: run SQL as a given user, expect it to FAIL
create or replace function pg_temp.expect_fail(uid text, stmt text, label text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid, true);
  begin
    execute 'set local role authenticated';
    execute stmt;
    raise exception 'TEST FAILED (expected error): %', label;
  exception when others then
    if sqlerrm like 'TEST FAILED%' then raise; end if;
    raise notice 'ok  – % (% )', label, sqlerrm;
  end;
  execute 'reset role';
end $$;

create or replace function pg_temp.expect_count(uid text, query text, expected int, label text) returns void language plpgsql as $$
declare n int;
begin
  perform set_config('request.jwt.claim.sub', uid, true);
  execute 'set local role authenticated';
  execute 'select count(*) from (' || query || ') q' into n;
  execute 'reset role';
  if n <> expected then raise exception 'TEST FAILED: % (got %, expected %)', label, n, expected; end if;
  raise notice 'ok  – % (=%)', label, n;
end $$;

create or replace function pg_temp.exec_as(uid text, stmt text, label text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid, true);
  execute 'set local role authenticated';
  execute stmt;
  execute 'reset role';
  raise notice 'ok  – %', label;
end $$;

begin;
-- ── joining ──
select pg_temp.expect_fail(:A, $q$select marathon.join_group('wrong', 'Anna', '🎅', '#e63946')$q$, 'join with bad code fails');
select pg_temp.expect_fail(:A, $q$insert into marathon.profiles (id, display_name) values (auth.uid(), 'Sneaky')$q$, 'direct profile insert is blocked');
select pg_temp.exec_as(:A, $q$select marathon.join_group(' gluehwein2026 ', 'Anna', '🦌', '#2bb673')$q$, 'A joins with good code (case/space-insensitive)');
select pg_temp.exec_as(:B, $q$select marathon.join_group('Gluehwein2026', 'Ben', '⛄', '#3a86ff')$q$, 'B joins');
select pg_temp.exec_as(:A, $q$select marathon.join_group('Gluehwein2026', 'Anna B.', '🦌', '#2bb673')$q$, 're-join updates own profile');
select pg_temp.expect_count(:A, $q$select 1 from marathon.profiles where display_name = 'Anna B.'$q$, 1, 'profile updated on re-join');

-- ── non-member C sees nothing ──
select pg_temp.expect_count(:C, 'select 1 from marathon.stops', 0, 'non-member cannot read stops');
select pg_temp.expect_count(:C, 'select 1 from marathon.profiles', 0, 'non-member cannot read profiles');
select pg_temp.expect_fail(:C, $q$insert into marathon.locations (user_id, lat, lng) values (auth.uid(), 48.1, 11.5)$q$, 'non-member cannot share location');

-- ── members read ──
select pg_temp.expect_count(:A, 'select 1 from marathon.stops', 9, 'member reads all 9 stops');
select pg_temp.expect_count(:A, 'select 1 from marathon.profiles', 2, 'member reads all profiles');

-- ── checklist ──
select pg_temp.exec_as(:A, $q$insert into marathon.checklist_entries (id, user_id, stop_id, kind) values ('11111111-1111-4111-8111-111111111111', auth.uid(), 1, 'gluehwein')$q$, 'A logs Glühwein at stop 1');
select pg_temp.expect_fail(:A, $q$insert into marathon.checklist_entries (user_id, stop_id, kind) values (auth.uid(), 1, 'gluehwein')$q$, 'second Glühwein at same stop rejected');
select pg_temp.exec_as(:A, $q$insert into marathon.checklist_entries (id, user_id, stop_id, kind) values ('11111111-1111-4111-8111-111111111111', auth.uid(), 1, 'gluehwein') on conflict (id) do nothing$q$, 'idempotent retry (same id) is a no-op');
select pg_temp.exec_as(:A, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, label) values (auth.uid(), null, 'treat', 'Maroni')$q$, 'A logs treat on the way');
select pg_temp.expect_fail(:A, $q$insert into marathon.checklist_entries (user_id, stop_id, kind) values (auth.uid(), null, 'gluehwein')$q$, 'Glühwein without stop rejected');
select pg_temp.expect_fail(:A, $q$insert into marathon.checklist_entries (user_id, stop_id, kind) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 2, 'gluehwein')$q$, 'A cannot insert entry for B');
select pg_temp.exec_as(:B, $q$insert into marathon.checklist_entries (id, user_id, stop_id, kind) values ('22222222-2222-4222-8222-222222222222', auth.uid(), 1, 'gluehwein')$q$, 'B logs Glühwein');
select pg_temp.expect_count(:A, 'select 1 from marathon.checklist_entries', 3, 'A sees everyone''s entries');
select pg_temp.exec_as(:A, $q$delete from marathon.checklist_entries where id = '22222222-2222-4222-8222-222222222222'$q$, 'A tries deleting B''s entry');
select pg_temp.expect_count(:B, $q$select 1 from marathon.checklist_entries where id = '22222222-2222-4222-8222-222222222222'$q$, 1, '… and B''s entry survives');
select pg_temp.exec_as(:A, $q$delete from marathon.checklist_entries where id = '11111111-1111-4111-8111-111111111111'$q$, 'A deletes own entry');
select pg_temp.expect_count(:A, $q$select 1 from marathon.checklist_entries where id = '11111111-1111-4111-8111-111111111111'$q$, 0, '… and it is gone');
select pg_temp.exec_as(:A, $q$update marathon.checklist_entries set user_id = auth.uid(), label = 'stolen' where id = '22222222-2222-4222-8222-222222222222'$q$, 'A tries to take over B''s entry');
select pg_temp.expect_count(:B, $q$select 1 from marathon.checklist_entries where id = '22222222-2222-4222-8222-222222222222' and user_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' and label is null$q$, 1, '… and it is unchanged');
select pg_temp.exec_as(:A, $q$update marathon.profiles set display_name = 'hacked' where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'$q$, 'A tries renaming B');
select pg_temp.expect_count(:A, $q$select 1 from marathon.profiles where display_name = 'Ben'$q$, 1, '… and B keeps their name');

-- ── locations ──
select pg_temp.exec_as(:A, $q$insert into marathon.locations (user_id, lat, lng, accuracy) values (auth.uid(), 48.137, 11.575, 12) on conflict (user_id) do update set lat = excluded.lat$q$, 'A upserts own location');
select pg_temp.expect_fail(:A, $q$insert into marathon.locations (user_id, lat, lng) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 48.1, 11.5)$q$, 'A cannot write B''s location');
select pg_temp.expect_count(:B, 'select 1 from marathon.locations', 1, 'B sees A''s location');
select pg_temp.expect_count(:C, 'select 1 from marathon.locations', 0, 'non-member cannot see locations');

-- ── photos table + storage ──
select pg_temp.exec_as(:A, $q$insert into marathon.photos (id, user_id, stop_id, storage_path) values ('33333333-3333-4333-8333-333333333333', auth.uid(), 5, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/33333333-3333-4333-8333-333333333333.jpg')$q$, 'A adds photo row');
select pg_temp.expect_fail(:A, $q$insert into marathon.photos (user_id, storage_path) values (auth.uid(), 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/x.jpg')$q$, 'photo row path must be in own folder');
select pg_temp.exec_as(:A, $q$insert into storage.objects (bucket_id, name) values ('marathon-photos', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/33333333-3333-4333-8333-333333333333.jpg')$q$, 'A uploads into own folder');
select pg_temp.expect_fail(:A, $q$insert into storage.objects (bucket_id, name) values ('marathon-photos', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/evil.jpg')$q$, 'A cannot upload into B''s folder');
select pg_temp.expect_fail(:C, $q$insert into storage.objects (bucket_id, name) values ('marathon-photos', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc/x.jpg')$q$, 'non-member cannot upload');
select pg_temp.expect_count(:B, $q$select 1 from storage.objects where bucket_id = 'marathon-photos'$q$, 1, 'B can read A''s photo object');
select pg_temp.expect_count(:C, $q$select 1 from storage.objects where bucket_id = 'marathon-photos'$q$, 0, 'non-member cannot read photo objects');
select pg_temp.exec_as(:C, $q$delete from storage.objects where bucket_id = 'marathon-photos'$q$, 'non-member tries deleting A''s object');
select pg_temp.expect_count(:A, $q$select 1 from storage.objects where bucket_id = 'marathon-photos'$q$, 1, '… and it survives');
select pg_temp.exec_as(:B, $q$delete from storage.objects where bucket_id = 'marathon-photos'$q$, 'member B deletes A''s object (admin cleanup)');
select pg_temp.expect_count(:A, $q$select 1 from storage.objects where bucket_id = 'marathon-photos'$q$, 0, '… admin cleanup removed it');


-- ── Krampus dares ──
select pg_temp.expect_fail(:C, $q$insert into marathon.dares (id, from_user, to_user, text) values ('d0000000-0000-4000-8000-000000000000', auth.uid(), 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'hack')$q$, 'non-member cannot send dare');
select pg_temp.expect_count(:C, 'select 1 from marathon.dares', 0, 'non-member cannot read dares');
select pg_temp.expect_fail(:A, $q$insert into marathon.dares (from_user, to_user, text) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'spoof')$q$, 'cannot send as someone else');
select pg_temp.expect_fail(:A, $q$insert into marathon.dares (to_user, text) values (auth.uid(), 'self')$q$, 'cannot dare yourself');
select pg_temp.exec_as(:A, $q$insert into marathon.dares (id, to_user, text) values ('d1111111-1111-4111-8111-111111111111', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Sing Last Christmas')$q$, 'A (Krampus) sends dare to B');
select pg_temp.expect_count(:B, 'select 1 from marathon.dares', 1, 'B sees the dare');
select pg_temp.expect_fail(:A, $q$insert into marathon.dares (to_user, text) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Noch eine')$q$, 'second dare within 30 min → dare_cooldown');
select pg_temp.expect_fail(:A, $q$select marathon.complete_dare('d1111111-1111-4111-8111-111111111111')$q$, 'sender cannot complete');
select pg_temp.expect_fail(:A, $q$update marathon.dares set done_at = now() where true$q$, 'direct update blocked (no grant)');
select pg_temp.expect_count(:A, 'select 1 from marathon.dares where done_at is not null', 0, '… dare still open');
select pg_temp.exec_as(:B, $q$select marathon.complete_dare('d1111111-1111-4111-8111-111111111111')$q$, 'recipient B completes');
select pg_temp.expect_count(:A, 'select 1 from marathon.dares where done_at is not null', 1, 'dare marked done');
select pg_temp.expect_fail(:A, $q$delete from marathon.dares where true$q$, 'delete blocked (no grant)');
select pg_temp.expect_count(:A, 'select 1 from marathon.dares', 1, '… dare survives');
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'marathon' and tablename = 'dares') then
    raise exception 'TEST FAILED: dares not in realtime publication';
  end if;
  raise notice 'ok  – dares are realtime';
end $$;

-- ── admin functions (any member, no extra login) ──
select pg_temp.expect_fail(:C, $q$select marathon.admin_upsert_stop(null, 'Hack', null, 48.1, 11.5, 50)$q$, 'non-member cannot add stop');
select pg_temp.expect_fail(:C, $q$select marathon.admin_delete_member('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')$q$, 'non-member cannot delete member');
select pg_temp.expect_fail(:A, $q$insert into marathon.stops (id, "order", name, lat, lng) values (99, 99, 'x', 48, 11)$q$, 'direct stop insert blocked');
select pg_temp.exec_as(:A, $q$select marathon.admin_upsert_stop(null, ' Sendlinger Tor ', 'Neuer Markt', 48.1339, 11.5670, 60)$q$, 'A adds checkpoint 10');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops where id = 10 and "order" = 10 and name = 'Sendlinger Tor'$q$, 1, 'new stop appended at end');
select pg_temp.exec_as(:B, $q$select marathon.admin_upsert_stop(10, 'Sendlinger Tor Markt', null, 48.134, 11.567, 70)$q$, 'B renames it');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops where id = 10 and subtitle is null and radius_m = 70$q$, 1, 'rename/radius saved');
select pg_temp.expect_fail(:A, $q$select marathon.admin_reorder_stops(array[1,2,3])$q$, 'reorder with missing ids rejected');
select pg_temp.exec_as(:A, $q$select marathon.admin_reorder_stops(array[10,1,2,3,4,5,6,7,8,9])$q$, 'A moves stop 10 to the front');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops where (id = 10 and "order" = 1) or (id = 9 and "order" = 10)$q$, 2, 'order updated');
select pg_temp.exec_as(:B, $q$insert into marathon.checklist_entries (user_id, stop_id, kind) values (auth.uid(), 2, 'checkin')$q$, 'B checks in at stop 2');
select pg_temp.exec_as(:B, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, label) values (auth.uid(), 2, 'treat', 'Crêpe')$q$, 'B logs treat at stop 2');
select pg_temp.exec_as(:A, $q$select marathon.admin_delete_stop(2)$q$, 'A deletes stop 2');
select pg_temp.expect_count(:A, $q$select 1 from marathon.checklist_entries where stop_id = 2$q$, 0, 'entries at stop 2 gone');
select pg_temp.expect_count(:A, $q$select 1 from marathon.checklist_entries where kind = 'treat' and label = 'Crêpe' and stop_id is null$q$, 1, 'treat kept without stop');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops s join generate_series(1, 9) g on g = s."order"$q$, 9, 'order compacted to 1..9');
select pg_temp.exec_as(:A, $q$select marathon.admin_delete_member('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')$q$, 'A deletes member B');
select pg_temp.expect_count(:A, $q$select 1 from marathon.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'$q$, 0, 'B profile gone');
select pg_temp.expect_count(:A, $q$select 1 from marathon.checklist_entries where user_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'$q$, 0, 'B entries gone');

-- ── anon role is locked out ──
do $$ begin
  set local role anon;
  begin
    perform 1 from marathon.stops;
    raise exception 'TEST FAILED: anon can read stops';
  exception when insufficient_privilege then raise notice 'ok  – anon has no table access';
  end;
  reset role;
end $$;

-- ── realtime publication ──
do $$ declare n int; begin
  select count(*) into n from pg_publication_tables where pubname = 'supabase_realtime'
    and tablename in ('profiles', 'checklist_entries', 'locations', 'photos');
  if n <> 4 then raise exception 'TEST FAILED: realtime publication has % of 4 tables', n; end if;
  raise notice 'ok  – realtime publication includes 4 tables';
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'marathon' and tablename = 'stops') then
    raise exception 'TEST FAILED: stops not in realtime publication';
  end if;
  if not exists (select 1 from auth.users where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') then
    raise exception 'TEST FAILED: admin_delete_member removed the auth user';
  end if;
  raise notice 'ok  – stops are realtime; auth user kept after member delete';
end $$;
rollback;

\echo ALL RLS TESTS PASSED
