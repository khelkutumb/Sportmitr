-- Track contact, problem reports and product feedback in a private support inbox.
-- Additive schema change only: no sports-data publication policies are modified.

create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  category text not null check (category in ('contact', 'report', 'feedback')),
  sender_name text not null check (char_length(btrim(sender_name)) between 1 and 80),
  reply_email text not null check (char_length(btrim(reply_email)) between 3 and 254),
  subject text not null check (char_length(btrim(subject)) between 3 and 120),
  message text not null check (char_length(btrim(message)) between 10 and 5000),
  page_path text not null default '' check (char_length(page_path) <= 500),
  status text not null default 'new' check (status in ('new', 'in_progress', 'resolved', 'closed')),
  admin_response text not null default '' check (char_length(admin_response) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists support_requests_created_at_idx
  on public.support_requests (created_at desc);
create index if not exists support_requests_user_created_idx
  on public.support_requests (user_id, created_at desc);

alter table public.support_requests enable row level security;

drop policy if exists "Anyone can submit support requests" on public.support_requests;
create policy "Anyone can submit support requests"
  on public.support_requests for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));

drop policy if exists "Users read their own support requests" on public.support_requests;
create policy "Users read their own support requests"
  on public.support_requests for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Admins read support requests" on public.support_requests;
create policy "Admins read support requests"
  on public.support_requests for select to authenticated
  using (coalesce((select auth.jwt())->'app_metadata'->>'role', '') in ('admin', 'sports_data_admin'));

drop policy if exists "Admins update support requests" on public.support_requests;
create policy "Admins update support requests"
  on public.support_requests for update to authenticated
  using (coalesce((select auth.jwt())->'app_metadata'->>'role', '') in ('admin', 'sports_data_admin'))
  with check (coalesce((select auth.jwt())->'app_metadata'->>'role', '') in ('admin', 'sports_data_admin'));

revoke all on public.support_requests from public;
grant select, insert on public.support_requests to anon, authenticated;
grant update (status, admin_response, updated_at) on public.support_requests to authenticated;
grant all on public.support_requests to service_role;
