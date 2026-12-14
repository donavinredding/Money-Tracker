-- Separate, encrypted snapshots. No Control Center tables or Auth settings change.
create table public.money_tracker_backups (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null,
  salt text not null check (salt ~ '^[A-Za-z0-9+/]{22}==$'),
  iv text not null check (iv ~ '^[A-Za-z0-9+/]{16}$'),
  ciphertext text not null check (octet_length(ciphertext) between 24 and 5333356),
  updated_at timestamptz not null default now()
);
alter table public.money_tracker_backups enable row level security;
alter table public.money_tracker_backups force row level security;
revoke all on public.money_tracker_backups from public, anon, authenticated;
grant select on public.money_tracker_backups to authenticated;
grant insert (user_id,revision,salt,iv,ciphertext), update (revision,salt,iv,ciphertext)
  on public.money_tracker_backups to authenticated;
create policy money_backup_read_own on public.money_tracker_backups for select to authenticated
  using ((select auth.uid())=user_id and not coalesce((select (auth.jwt()->>'is_anonymous')::boolean),false));
create policy money_backup_insert_own on public.money_tracker_backups for insert to authenticated
  with check ((select auth.uid())=user_id and not coalesce((select (auth.jwt()->>'is_anonymous')::boolean),false));
create policy money_backup_update_own on public.money_tracker_backups for update to authenticated
  using ((select auth.uid())=user_id and not coalesce((select (auth.jwt()->>'is_anonymous')::boolean),false))
  with check ((select auth.uid())=user_id and not coalesce((select (auth.jwt()->>'is_anonymous')::boolean),false));
create function public.money_tracker_backup_stamp() returns trigger language plpgsql
  security invoker set search_path='' as $$
begin
  new.updated_at = statement_timestamp();
  return new;
end;
$$;
revoke all on function public.money_tracker_backup_stamp() from public, anon, authenticated;
create trigger money_tracker_backup_stamp before update on public.money_tracker_backups
  for each row execute function public.money_tracker_backup_stamp();
