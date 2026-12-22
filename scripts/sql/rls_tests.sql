-- RLS / membership assertions. Runs as superuser, impersonates roles via SET ROLE.
\set ON_ERROR_STOP 1
\o /dev/null
\set A '''aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'''
\set B '''bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'''
\set C '''cccccccc-cccc-4ccc-8ccc-cccccccccccc'''
\set D '''dddddddd-dddd-4ddd-8ddd-dddddddddddd'''
\set Z '''eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'''

insert into auth.users (id) values (:A), (:B), (:C), (:D), (:Z);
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
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops where edition = 'christkindl'$q$, 9, 'member reads all 9 Christkindl stops');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops where edition = 'muenchen'$q$, 6, 'member reads the 6 brewery stops');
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
select pg_temp.exec_as(:A, $q$select marathon.admin_upsert_stop(null, ' Sendlinger Tor ', 'Neuer Markt', 48.1339, 11.5670, 60)$q$, 'A adds checkpoint (id 204, order 10)');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops where id = 204 and "order" = 10 and edition = 'christkindl' and name = 'Sendlinger Tor'$q$, 1, 'new stop appended at end of ACTIVE edition');
select pg_temp.exec_as(:B, $q$select marathon.admin_upsert_stop(204, 'Sendlinger Tor Markt', null, 48.134, 11.567, 70)$q$, 'B renames it');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops where id = 204 and subtitle is null and radius_m = 70$q$, 1, 'rename/radius saved');
select pg_temp.expect_fail(:A, $q$select marathon.admin_reorder_stops(array[1,2,3])$q$, 'reorder with missing ids rejected');
select pg_temp.exec_as(:A, $q$select marathon.admin_reorder_stops(array[204,1,2,3,4,5,6,7,8,9])$q$, 'A moves stop 204 to the front');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops where (id = 204 and "order" = 1) or (id = 9 and "order" = 10)$q$, 2, 'order updated');
select pg_temp.exec_as(:B, $q$insert into marathon.checklist_entries (user_id, stop_id, kind) values (auth.uid(), 2, 'checkin')$q$, 'B checks in at stop 2');
select pg_temp.exec_as(:B, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, label) values (auth.uid(), 2, 'treat', 'Crêpe')$q$, 'B logs treat at stop 2');
select pg_temp.exec_as(:A, $q$select marathon.admin_delete_stop(2)$q$, 'A deletes stop 2');
select pg_temp.expect_count(:A, $q$select 1 from marathon.checklist_entries where stop_id = 2$q$, 0, 'entries at stop 2 gone');
select pg_temp.expect_count(:A, $q$select 1 from marathon.checklist_entries where kind = 'treat' and label = 'Crêpe' and stop_id is null$q$, 1, 'treat kept without stop');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops s join generate_series(1, 9) g on g = s."order" where s.edition = 'christkindl'$q$, 9, 'order compacted to 1..9');
select pg_temp.exec_as(:A, $q$select marathon.admin_delete_member('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')$q$, 'A deletes member B');
select pg_temp.expect_count(:A, $q$select 1 from marathon.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'$q$, 0, 'B profile gone');
select pg_temp.expect_count(:A, $q$select 1 from marathon.checklist_entries where user_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'$q$, 0, 'B entries gone');


-- ── editions (München Marathon) ──
select pg_temp.expect_count(:C, 'select 1 from marathon.settings', 0, 'non-member cannot read settings');
select pg_temp.expect_count(:A, $q$select 1 from marathon.settings where edition = 'christkindl'$q$, 1, 'member reads settings (default christkindl)');
select pg_temp.expect_fail(:A, $q$update marathon.settings set edition = 'muenchen' where true$q$, 'direct settings update blocked');
select pg_temp.expect_fail(:C, $q$select marathon.admin_set_edition('muenchen')$q$, 'non-member cannot switch edition');
select pg_temp.expect_fail(:C, $q$select marathon.admin_get_group_codes()$q$, 'non-member cannot read codes');
select pg_temp.expect_fail(:A, $q$select marathon.admin_set_edition('bogus')$q$, 'unknown edition rejected');
select pg_temp.expect_fail(:A, $q$select marathon.admin_set_group_code('muenchen', 'ab')$q$, 'code shorter than 3 rejected');
select pg_temp.exec_as(:A, $q$select marathon.admin_set_group_code('muenchen', ' Prost2026 ')$q$, 'A sets München code');
select pg_temp.expect_count(:A, $q$select 1 from (select marathon.admin_get_group_codes() j) q where j->>'muenchen' = 'Prost2026' and j->>'christkindl' = 'Gluehwein2026'$q$, 1, 'codes per edition readable');
-- join checks the ACTIVE edition's code
select pg_temp.expect_fail(:C, $q$select marathon.join_group('Prost2026', 'Cleo', '🍺', '#3a86ff')$q$, 'München code rejected while Christkindl is active');
select pg_temp.exec_as(:A, $q$select marathon.admin_set_edition('muenchen')$q$, 'A switches to München');
select pg_temp.expect_count(:A, $q$select 1 from marathon.settings where edition = 'muenchen'$q$, 1, 'edition switched');
select pg_temp.expect_fail(:C, $q$select marathon.join_group('Gluehwein2026', 'Cleo', '🍺', '#3a86ff')$q$, 'Christkindl code rejected while München is active');
select pg_temp.exec_as(:C, $q$select marathon.join_group('prost2026', 'Cleo', '🍺', '#3a86ff')$q$, 'C joins with München code');
-- stops: order unique per edition; admin ops scoped to active edition
select pg_temp.exec_as(:A, $q$select marathon.admin_upsert_stop(null, 'Weißes Bräuhaus', null, 48.137, 11.579, 60)$q$, 'A adds a stop in München edition');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops where id = 205 and edition = 'muenchen' and "order" = 7$q$, 1, 'new stop: München edition, order 7');
select pg_temp.expect_fail(:A, $q$select marathon.admin_reorder_stops(array[101,102,103])$q$, 'reorder must list every stop of the active edition');
select pg_temp.expect_fail(:A, $q$select marathon.admin_reorder_stops(array[1,2,3,4,5,6,7,8,9])$q$, 'reorder with other edition ids rejected');
select pg_temp.exec_as(:A, $q$select marathon.admin_reorder_stops(array[205,101,102,103,104,105,106])$q$, 'A reorders München stops');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops where (id = 205 and "order" = 1 and edition = 'muenchen') or (id = 106 and "order" = 7)$q$, 2, 'München order updated');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops where edition = 'christkindl' and id = 204 and "order" = 1$q$, 1, 'Christkindl order untouched');
select pg_temp.expect_fail(:A, $q$update marathon.stops set "order" = 2 where id = 101$q$, 'direct stop update blocked');
select pg_temp.exec_as(:A, $q$select marathon.admin_delete_stop(205)$q$, 'A deletes the extra München stop');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops s join generate_series(1, 6) g on g = s."order" where s.edition = 'muenchen'$q$, 6, 'München order compacted to 1..6');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops s join generate_series(1, 9) g on g = s."order" where s.edition = 'christkindl'$q$, 9, 'Christkindl order untouched by München delete');
-- Maß / Weißbier / Brotzeit
select pg_temp.exec_as(:A, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, edition) values (auth.uid(), 101, 'mass', 'muenchen')$q$, 'A logs Maß at stop 101');
select pg_temp.expect_fail(:A, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, edition) values (auth.uid(), 101, 'mass', 'muenchen')$q$, 'second Maß at same stop rejected');
select pg_temp.exec_as(:A, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, edition) values (auth.uid(), 102, 'weissbier', 'muenchen')$q$, '1st Weißbier at stop 102');
select pg_temp.exec_as(:A, $q$insert into marathon.checklist_entries (id, user_id, stop_id, kind, edition) values ('44444444-4444-4444-8444-444444444444', auth.uid(), 102, 'weissbier', 'muenchen')$q$, '2nd Weißbier at stop 102');
select pg_temp.exec_as(:A, $q$insert into marathon.checklist_entries (id, user_id, stop_id, kind, edition) values ('44444444-4444-4444-8444-444444444444', auth.uid(), 102, 'weissbier', 'muenchen') on conflict (id) do nothing$q$, 'retry of 2nd Weißbier is a no-op');
select pg_temp.expect_fail(:A, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, edition) values (auth.uid(), 102, 'weissbier', 'muenchen')$q$, '3rd Weißbier at stop 102 → weissbier_rule');
select pg_temp.expect_fail(:A, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, edition) values (auth.uid(), 103, 'weissbier', 'muenchen')$q$, 'Weißbier at another stop → weissbier_rule');
select pg_temp.expect_fail(:A, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, edition) values (auth.uid(), null, 'weissbier', 'muenchen')$q$, 'Weißbier without stop rejected');
select pg_temp.exec_as(:C, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, edition) values (auth.uid(), 103, 'weissbier', 'muenchen')$q$, 'rule is per user (C may use Weißbier at 103)');
select pg_temp.exec_as(:A, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, label, edition) values (auth.uid(), null, 'brotzeit', 'Obazda', 'muenchen')$q$, 'Brotzeit on the way allowed');
select pg_temp.expect_fail(:A, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, edition) values (auth.uid(), null, 'mass', 'muenchen')$q$, 'Maß without stop rejected');
select pg_temp.expect_fail(:A, $q$insert into marathon.checklist_entries (user_id, stop_id, kind) values (auth.uid(), 101, 'bogus')$q$, 'unknown kind rejected');
select pg_temp.exec_as(:A, $q$select marathon.admin_delete_stop(102)$q$, 'A deletes stop 102');
select pg_temp.expect_count(:A, $q$select 1 from marathon.checklist_entries where kind = 'weissbier' and user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$q$, 0, 'Weißbier entries of deleted stop gone');
select pg_temp.expect_count(:A, $q$select 1 from marathon.checklist_entries where kind = 'brotzeit' and stop_id is null$q$, 1, 'Brotzeit kept');
select pg_temp.exec_as(:A, $q$select marathon.admin_set_edition('christkindl')$q$, 'A switches back to Christkindl');
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'marathon' and tablename = 'settings') then
    raise exception 'TEST FAILED: settings not in realtime publication';
  end if;
  raise notice 'ok  – settings are realtime';
end $$;


-- ── Costa Blanca Classic (third edition) ──
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops where edition = 'costablanca'$q$, 3, 'member reads the 3 seeded Costa Blanca stops');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops where id = 202 and kind = 'summit' and foot_lat is not null and foot_lng is not null$q$, 1, 'summit seed has foot of the climb');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops where edition <> 'costablanca' and kind <> 'checkpoint'$q$, 0, 'other editions keep kind = checkpoint');
select pg_temp.expect_fail(:A, $q$select marathon.admin_set_group_code('bogus', 'abcdef')$q$, 'unknown edition code rejected');
select pg_temp.exec_as(:A, $q$select marathon.admin_set_group_code('costablanca', ' vamos ')$q$, 'A sets Costa Blanca code');
select pg_temp.expect_count(:A, $q$select 1 from (select marathon.admin_get_group_codes() j) q where j->>'costablanca' = 'vamos' and j->>'muenchen' = 'Prost2026' and j->>'christkindl' = 'Gluehwein2026'$q$, 1, 'three codes readable');
select pg_temp.expect_fail(:D, $q$select marathon.join_group('vamos', 'Dora', '🚴', '#3a86ff')$q$, 'Costa Blanca code rejected while Christkindl is active');
select pg_temp.exec_as(:A, $q$select marathon.admin_set_edition('costablanca')$q$, 'A switches to Costa Blanca');
select pg_temp.expect_count(:A, $q$select 1 from marathon.settings where edition = 'costablanca'$q$, 1, 'edition costablanca accepted');
select pg_temp.expect_fail(:D, $q$select marathon.join_group('Gluehwein2026', 'Dora', '🚴', '#3a86ff')$q$, 'Christkindl code rejected while Costa Blanca is active');
select pg_temp.exec_as(:D, $q$select marathon.join_group('VAMOS', 'Dora', '🚴', '#3a86ff')$q$, 'D joins with Costa Blanca code');
-- stops: kind / day / foot
select pg_temp.expect_fail(:A, $q$select marathon.admin_upsert_stop(null, 'X', null, 38.8, 0.1, 60, 'bogus')$q$, 'unknown stop kind rejected');
select pg_temp.expect_fail(:A, $q$select marathon.admin_upsert_stop(null, 'X', null, 38.8, 0.1, 60, 'cafe', 15)$q$, 'stage day > 14 rejected');
select pg_temp.expect_fail(:A, $q$select marathon.admin_upsert_stop(null, 'X', null, 38.8, 0.1, 60, 'summit', 2, 38.7, null)$q$, 'foot_lat without foot_lng rejected');
select pg_temp.exec_as(:A, $q$select marathon.admin_upsert_stop(null, 'Col de Tudons', null, 38.76, -0.05, 70, 'summit', 3, 38.74, -0.07)$q$, 'A adds a summit with day + foot');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops where name = 'Col de Tudons' and edition = 'costablanca' and "order" = 4 and kind = 'summit' and day = 3 and foot_lat = 38.74$q$, 1, 'new stop: costablanca, order 4, extras saved');
select pg_temp.exec_as(:A, $q$select marathon.admin_upsert_stop((select id from marathon.stops where name = 'Col de Tudons'), 'Col de Tudons', 'Anstieg', 38.76, -0.05, 70)$q$, 'legacy 6-arg call still works on edit');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops where name = 'Col de Tudons' and kind = 'summit' and subtitle = 'Anstieg'$q$, 1, '… kind kept when not given');
select pg_temp.exec_as(:A, $q$select marathon.admin_upsert_stop(null, 'Plain', null, 38.7, -0.1, 50)$q$, 'legacy 6-arg call still works on insert');
select pg_temp.expect_count(:A, $q$select 1 from marathon.stops where name = 'Plain' and kind = 'checkpoint' and day is null and edition = 'costablanca'$q$, 1, '… defaults to kind checkpoint');
select pg_temp.exec_as(:A, $q$select marathon.admin_delete_stop((select id from marathon.stops where name = 'Plain'))$q$, 'A deletes the plain stop');
-- checklist kinds
select pg_temp.exec_as(:D, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, edition) values (auth.uid(), 202, 'summit', 'costablanca')$q$, 'D logs summit at Coll de Rates');
select pg_temp.expect_fail(:D, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, edition) values (auth.uid(), 202, 'summit', 'costablanca')$q$, 'second summit at same stop rejected');
select pg_temp.exec_as(:D, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, edition) values (auth.uid(), 203, 'cafe', 'costablanca')$q$, 'D logs cafe');
select pg_temp.expect_fail(:D, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, edition) values (auth.uid(), 203, 'cafe', 'costablanca')$q$, 'second cafe at same stop rejected');
select pg_temp.exec_as(:D, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, edition) values (auth.uid(), 201, 'finish_drink', 'costablanca')$q$, 'D logs finish drink');
select pg_temp.expect_fail(:D, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, edition) values (auth.uid(), 201, 'finish_drink', 'costablanca')$q$, 'second finish drink rejected');
select pg_temp.expect_fail(:D, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, edition) values (auth.uid(), null, 'cafe', 'costablanca')$q$, 'cafe without stop rejected');
select pg_temp.exec_as(:D, $q$insert into marathon.checklist_entries (user_id, stop_id, kind, edition) values (auth.uid(), 203, 'checkin', 'costablanca')$q$, 'check-in still works');
select pg_temp.exec_as(:D, $q$insert into marathon.photos (id, user_id, stop_id, storage_path, edition) values ('55555555-5555-4555-8555-555555555555', auth.uid(), 202, 'dddddddd-dddd-4ddd-8ddd-dddddddddddd/55555555-5555-4555-8555-555555555555.jpg', 'costablanca')$q$, 'photo with costablanca edition');
select pg_temp.expect_fail(:D, $q$insert into marathon.photos (user_id, storage_path, edition) values (auth.uid(), 'dddddddd-dddd-4ddd-8ddd-dddddddddddd/z.jpg', 'mars')$q$, 'unknown edition on photo rejected');
-- locations: alert
select pg_temp.exec_as(:D, $q$insert into marathon.locations (user_id, lat, lng, regroup_at, alert) values (auth.uid(), 38.74, -0.05, now(), 'flat')$q$, 'D raises a flat-tyre alert');
select pg_temp.expect_count(:A, $q$select 1 from marathon.locations where alert = 'flat' and regroup_at is not null$q$, 1, 'A sees the alert');
select pg_temp.exec_as(:D, $q$update marathon.locations set alert = 'wait' where user_id = auth.uid()$q$, 'alert can change to wait');
select pg_temp.expect_fail(:D, $q$update marathon.locations set alert = 'bogus' where user_id = auth.uid()$q$, 'unknown alert rejected');
-- routes (admin RPC only)
select pg_temp.expect_fail(:Z, $q$select marathon.admin_upsert_route(null, 1, 'Etappe 1', null, 100, 10, '[]')$q$, 'non-member cannot add route');
select pg_temp.expect_fail(:D, $q$insert into marathon.routes (edition, day, name) values ('costablanca', 1, 'direct')$q$, 'direct route insert blocked');
select pg_temp.expect_fail(:D, $q$select marathon.admin_upsert_route(null, 0, 'Etappe 0', null, 1, 1, '[]')$q$, 'route day 0 rejected');
select pg_temp.expect_fail(:D, $q$select marathon.admin_upsert_route(null, 1, 'Etappe 1', null, 1, 1, '{"a":1}')$q$, 'route points must be an array');
select pg_temp.exec_as(:D, $q$select marathon.admin_upsert_route('66666666-6666-4666-8666-666666666666', 1, ' Etappe 1 ', 'https://www.komoot.com/tour/1', 85000, 1200, '[[38.84,0.10,5],[38.80,0.05,120]]')$q$, 'D adds route for day 1');
select pg_temp.expect_count(:A, $q$select 1 from marathon.routes where id = '66666666-6666-4666-8666-666666666666' and name = 'Etappe 1' and edition = 'costablanca' and jsonb_array_length(points) = 2$q$, 1, 'members read route');
select pg_temp.exec_as(:A, $q$select marathon.admin_upsert_route(null, 1, 'Etappe 1 neu', null, 90000, 1300, '[[38.84,0.10,5]]')$q$, 'same day without id replaces the route');
select pg_temp.expect_count(:A, $q$select 1 from marathon.routes where day = 1$q$, 1, '… still one route for day 1');
select pg_temp.expect_count(:A, $q$select 1 from marathon.routes where id = '66666666-6666-4666-8666-666666666666' and name = 'Etappe 1 neu' and source_url is null$q$, 1, '… original id kept, fields replaced');
select pg_temp.exec_as(:A, $q$select marathon.admin_upsert_route('66666666-6666-4666-8666-666666666666', 2, 'Etappe 2', null, 60000, 900, '[]')$q$, 'edit by id moves it to day 2');
select pg_temp.expect_count(:A, $q$select 1 from marathon.routes where id = '66666666-6666-4666-8666-666666666666' and day = 2$q$, 1, '… moved');
select pg_temp.expect_count(:Z, 'select 1 from marathon.routes', 0, 'non-member cannot read routes');
select pg_temp.expect_fail(:A, $q$delete from marathon.routes where true$q$, 'direct route delete blocked');
select pg_temp.expect_fail(:Z, $q$select marathon.admin_delete_route('66666666-6666-4666-8666-666666666666')$q$, 'non-member cannot delete route');
-- rides
select pg_temp.exec_as(:D, $q$insert into marathon.rides (id, user_id, day, distance_m, elevation_gain_m, moving_time_s, started_at, climbs, storage_path) values ('77777777-7777-4777-8777-777777777777', auth.uid(), 2, 61000, 950, 8400, now(), '[{"stop_id":202,"seconds":2700}]', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd/77777777-7777-4777-8777-777777777777.gpx')$q$, 'D uploads a ride');
select pg_temp.exec_as(:D, $q$insert into marathon.rides (id, user_id, day, distance_m) values ('77777777-7777-4777-8777-777777777777', auth.uid(), 2, 61000) on conflict (id) do nothing$q$, 'retry with same id is a no-op');
select pg_temp.expect_count(:A, 'select 1 from marathon.rides', 1, 'A sees D''s ride');
select pg_temp.expect_fail(:A, $q$insert into marathon.rides (user_id, day) values ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 2)$q$, 'A cannot insert a ride for D');
select pg_temp.expect_fail(:D, $q$insert into marathon.rides (user_id, day, storage_path) values (auth.uid(), 2, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/x.gpx')$q$, 'ride path must be in own folder');
select pg_temp.expect_fail(:D, $q$insert into marathon.rides (user_id, day) values (auth.uid(), 99)$q$, 'ride day out of range rejected');
select pg_temp.expect_fail(:D, $q$insert into marathon.rides (user_id, day, climbs) values (auth.uid(), 2, '{"x":1}')$q$, 'climbs must be an array');
select pg_temp.expect_fail(:D, $q$update marathon.rides set day = 3 where true$q$, 'ride update blocked (no grant)');
select pg_temp.exec_as(:A, $q$delete from marathon.rides where id = '77777777-7777-4777-8777-777777777777'$q$, 'A tries deleting D''s ride');
select pg_temp.expect_count(:D, $q$select 1 from marathon.rides where id = '77777777-7777-4777-8777-777777777777'$q$, 1, '… ride survives');
select pg_temp.expect_count(:Z, 'select 1 from marathon.rides', 0, 'non-member cannot read rides');
-- ride GPX bucket
select pg_temp.exec_as(:D, $q$insert into storage.objects (bucket_id, name) values ('marathon-rides', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd/77777777-7777-4777-8777-777777777777.gpx')$q$, 'D uploads GPX into own folder');
select pg_temp.expect_fail(:D, $q$insert into storage.objects (bucket_id, name) values ('marathon-rides', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/evil.gpx')$q$, 'D cannot upload into A''s folder');
select pg_temp.expect_fail(:Z, $q$insert into storage.objects (bucket_id, name) values ('marathon-rides', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee/x.gpx')$q$, 'non-member cannot upload GPX');
select pg_temp.expect_count(:A, $q$select 1 from storage.objects where bucket_id = 'marathon-rides'$q$, 1, 'member reads GPX object');
select pg_temp.expect_count(:Z, $q$select 1 from storage.objects where bucket_id = 'marathon-rides'$q$, 0, 'non-member cannot read GPX objects');
do $$ begin
  if (select public from storage.buckets where id = 'marathon-rides') is not false
     or (select file_size_limit from storage.buckets where id = 'marathon-rides') <> 5242880 then
    raise exception 'TEST FAILED: marathon-rides bucket must be private, 5 MB';
  end if;
  raise notice 'ok  – marathon-rides bucket private, 5 MB';
end $$;
select pg_temp.exec_as(:D, $q$delete from storage.objects where bucket_id = 'marathon-rides' and name like 'dddddddd%'$q$, 'D deletes own GPX');
select pg_temp.expect_count(:A, $q$select 1 from storage.objects where bucket_id = 'marathon-rides'$q$, 0, '… gone');
-- info
select pg_temp.expect_count(:Z, 'select 1 from marathon.info', 0, 'non-member cannot read info');
select pg_temp.expect_fail(:Z, $q$select marathon.admin_set_info('x')$q$, 'non-member cannot set info');
select pg_temp.expect_fail(:D, $q$insert into marathon.info (edition, text) values ('costablanca', 'direct')$q$, 'direct info insert blocked');
select pg_temp.exec_as(:D, $q$select marathon.admin_set_info('Flug: Alicante · Unterkunft: Dénia')$q$, 'D sets info for active edition');
select pg_temp.exec_as(:A, $q$select marathon.admin_set_info('Flug: Alicante · Bike: Blanca Bikes')$q$, 'A overwrites info (upsert)');
select pg_temp.expect_count(:A, $q$select 1 from marathon.info where edition = 'costablanca' and text like '%Blanca Bikes%'$q$, 1, 'members read info');
select pg_temp.expect_count(:A, 'select 1 from marathon.info', 1, '… one row per edition');
-- realtime for the new tables
do $$ declare n int; begin
  select count(*) into n from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'marathon'
    and tablename in ('routes', 'rides', 'info');
  if n <> 3 then raise exception 'TEST FAILED: routes/rides/info realtime (% of 3)', n; end if;
  raise notice 'ok  – routes, rides, info are realtime';
end $$;
-- deleting a member cascades rides
select pg_temp.exec_as(:A, $q$select marathon.admin_delete_member('dddddddd-dddd-4ddd-8ddd-dddddddddddd')$q$, 'A deletes member D');
select pg_temp.expect_count(:A, 'select 1 from marathon.rides', 0, 'D''s rides gone with the member');
select pg_temp.exec_as(:A, $q$select marathon.admin_delete_route('66666666-6666-4666-8666-666666666666')$q$, 'A deletes the route');
select pg_temp.expect_count(:A, 'select 1 from marathon.routes', 0, '… gone');
select pg_temp.exec_as(:A, $q$select marathon.admin_set_edition('christkindl')$q$, 'A switches back to Christkindl');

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
