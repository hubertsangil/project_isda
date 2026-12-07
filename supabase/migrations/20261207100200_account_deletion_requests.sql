-- Linaw #96 / #97: in-app account deletion requests (DATA_POLICY §4.7, §6.5).
--
-- A signed-in user can file a request for their own account and read their own
-- requests. Nothing else: the status and completion time are set by an administrator
-- with the service role, who then deletes the Supabase user (which cascades to every
-- backup, tombstone and the backup epoch).
--
-- There is deliberately no foreign key to auth.users: the row is the short audit
-- record that the deletion was done, so it must outlive the user.

create table public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  requested_at timestamptz not null default now(),
  status text not null default 'pending'
    constraint account_deletion_requests_status_value check (status in ('pending', 'completed', 'rejected')),
  completed_at timestamptz,
  constraint account_deletion_requests_completed_at check ((status = 'pending') = (completed_at is null))
);

comment on table public.account_deletion_requests is
  'In-app account deletion requests; completed by an administrator (DATA_POLICY §6.5).';

-- One open request per account; asking again is a no-op for the app to handle.
create unique index account_deletion_requests_one_pending
  on public.account_deletion_requests (user_id)
  where status = 'pending';

alter table public.account_deletion_requests enable row level security;

revoke all on table public.account_deletion_requests from public, anon, authenticated;
grant select on table public.account_deletion_requests to authenticated;
-- Only user_id may be supplied, and only as the caller's own ID; every other column
-- takes its default, so a user cannot mark their own request completed.
grant insert (user_id) on table public.account_deletion_requests to authenticated;

create policy "Users request deletion of their own account"
  on public.account_deletion_requests
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users read their own deletion requests"
  on public.account_deletion_requests
  for select
  to authenticated
  using (user_id = (select auth.uid()));
