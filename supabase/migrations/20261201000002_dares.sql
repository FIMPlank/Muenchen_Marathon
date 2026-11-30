-- Krampus-Modus: penalty dares sent by the current Krampus (last place) to another member.
-- Rules: members only; sender = auth.uid(); max 1 dare per sender per 30 min (trigger);
-- only the recipient can mark a dare done (RPC complete_dare). No deletes from clients.

create table if not exists marathon.dares (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null default auth.uid() references marathon.profiles (id) on delete cascade,
  to_user uuid not null references marathon.profiles (id) on delete cascade,
  text text not null check (char_length(btrim(text)) between 1 and 140),
  created_at timestamptz not null default now(),
  done_at timestamptz,
  constraint dares_not_self check (from_user <> to_user)
);
create index if not exists dares_from_created_idx on marathon.dares (from_user, created_at desc);
create index if not exists dares_to_idx on marathon.dares (to_user);

-- cooldown + server clock
create or replace function marathon_private.dares_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.created_at := now();
  new.done_at := null;
  if exists (
    select 1 from marathon.dares d
    where d.from_user = new.from_user and d.created_at > now() - interval '30 minutes'
  ) then
    raise exception 'dare_cooldown' using errcode = 'P0001', hint = 'One dare per 30 minutes';
  end if;
  return new;
end $$;
drop trigger if exists dares_before_insert on marathon.dares;
create trigger dares_before_insert before insert on marathon.dares
  for each row execute function marathon_private.dares_before_insert();

create or replace function marathon.complete_dare(p_id uuid) returns marathon.dares
language plpgsql security definer set search_path = '' as $$
declare v marathon.dares;
begin
  if not marathon.is_member() then raise exception 'not_member' using errcode = '42501'; end if;
  update marathon.dares
    set done_at = coalesce(done_at, now())
    where id = p_id and to_user = auth.uid()
  returning * into v;
  if v.id is null then raise exception 'dare_not_yours' using errcode = '42501'; end if;
  return v;
end $$;

revoke all on function marathon.complete_dare(uuid) from public, anon;
grant execute on function marathon.complete_dare(uuid) to authenticated;
revoke all on function marathon_private.dares_before_insert() from public, anon, authenticated;

revoke all on marathon.dares from anon;
grant select, insert on marathon.dares to authenticated;

alter table marathon.dares enable row level security;
drop policy if exists "dares: members read" on marathon.dares;
create policy "dares: members read" on marathon.dares
  for select to authenticated using (marathon.is_member());
drop policy if exists "dares: send own" on marathon.dares;
create policy "dares: send own" on marathon.dares
  for insert to authenticated
  with check (from_user = auth.uid() and marathon.is_member());

alter table marathon.dares replica identity full;
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'marathon' and tablename = 'dares') then
    alter publication supabase_realtime add table marathon.dares;
  end if;
end $$;
