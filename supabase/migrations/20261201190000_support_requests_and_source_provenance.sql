-- Support inbox and stricter public sports-data provenance.
-- This migration is committed for review only; it is not applied to production here.

create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  category text not null check (category in ('contact','report','feedback')),
  sender_name text not null check (char_length(btrim(sender_name)) between 1 and 80),
  reply_email text not null check (char_length(btrim(reply_email)) between 3 and 254),
  subject text not null check (char_length(btrim(subject)) between 3 and 120),
  message text not null check (char_length(btrim(message)) between 10 and 5000),
  page_path text not null default '' check (char_length(page_path) <= 500),
  status text not null default 'new' check (status in ('new','in_progress','resolved','closed')),
  admin_response text not null default '' check (char_length(admin_response) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists support_requests_created_at_idx
  on public.support_requests (created_at desc);
create index if not exists support_requests_status_created_idx
  on public.support_requests (status, created_at desc);
create index if not exists support_requests_user_created_idx
  on public.support_requests (user_id, created_at desc);

alter table public.support_requests enable row level security;

drop policy if exists "Anyone can submit support requests" on public.support_requests;
create policy "Anyone can submit support requests"
  on public.support_requests for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));

drop policy if exists "Users can read their own support requests" on public.support_requests;
create policy "Users can read their own support requests"
  on public.support_requests for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Admins can read support requests" on public.support_requests;
create policy "Admins can read support requests"
  on public.support_requests for select to authenticated
  using (coalesce((select auth.jwt())->'app_metadata'->>'role','') in ('admin','sports_data_admin'));

drop policy if exists "Admins can update support requests" on public.support_requests;
create policy "Admins can update support requests"
  on public.support_requests for update to authenticated
  using (coalesce((select auth.jwt())->'app_metadata'->>'role','') in ('admin','sports_data_admin'))
  with check (coalesce((select auth.jwt())->'app_metadata'->>'role','') in ('admin','sports_data_admin'));

grant insert on public.support_requests to anon, authenticated;
grant select on public.support_requests to authenticated;
grant update (status, admin_response, updated_at) on public.support_requests to authenticated;

create or replace function public.enforce_support_request_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  normalized_email text := lower(btrim(new.reply_email));
begin
  perform pg_advisory_xact_lock(hashtextextended(normalized_email, 0));
  if (
    select count(*)
    from public.support_requests sr
    where lower(sr.reply_email) = normalized_email
      and sr.created_at > now() - interval '1 hour'
  ) >= 3 then
    raise exception 'Too many support requests. Please try again later.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists support_requests_rate_limit on public.support_requests;
create trigger support_requests_rate_limit
  before insert on public.support_requests
  for each row execute function public.enforce_support_request_rate_limit();

-- Public entity rows must have a registered, active source that permits public display.
drop policy if exists "Public can read redistributable verified athletes" on public.athletes;
create policy "Public can read redistributable verified athletes"
  on public.athletes for select to anon, authenticated
  using (is_active and verification_status = 'verified'
    and exists (select 1 from public.data_sources ds
      where ds.id = athletes.source_id and ds.is_active and ds.can_display_publicly));

drop policy if exists "Public can read redistributable verified teams" on public.teams;
create policy "Public can read redistributable verified teams"
  on public.teams for select to anon, authenticated
  using (is_active and verification_status = 'verified'
    and exists (select 1 from public.data_sources ds
      where ds.id = teams.source_id and ds.is_active and ds.can_display_publicly));

drop policy if exists "Public can read redistributable verified competitions" on public.competitions;
create policy "Public can read redistributable verified competitions"
  on public.competitions for select to anon, authenticated
  using (is_active and verification_status = 'verified'
    and exists (select 1 from public.data_sources ds
      where ds.id = competitions.source_id and ds.is_active and ds.can_display_publicly));

drop policy if exists "Public can read redistributable published matches" on public.matches;
create policy "Public can read redistributable published matches"
  on public.matches for select to anon, authenticated
  using (is_public and verification_status = 'verified'
    and exists (select 1 from public.data_sources ds
      where ds.id = matches.source_id and ds.is_active and ds.can_display_publicly));

drop policy if exists "Public can read redistributable verified records" on public.records;
create policy "Public can read redistributable verified records"
  on public.records for select to anon, authenticated
  using (verification_status = 'verified'
    and exists (select 1 from public.data_sources ds
      where ds.id = records.source_id and ds.is_active and ds.can_display_publicly));

drop policy if exists "Public can read redistributable verified rankings" on public.rankings;
create policy "Public can read redistributable verified rankings"
  on public.rankings for select to anon, authenticated
  using (verification_status = 'verified'
    and exists (select 1 from public.data_sources ds
      where ds.id = rankings.source_id and ds.is_active and ds.can_display_publicly));

drop policy if exists "Public can read verified team memberships" on public.team_memberships;
create policy "Public can read verified team memberships"
  on public.team_memberships for select to anon, authenticated
  using (verification_status = 'verified'
    and exists (select 1 from public.data_sources ds
      where ds.id = team_memberships.source_id and ds.is_active and ds.can_display_publicly)
    and exists (select 1 from public.athletes a where a.id = team_memberships.athlete_id and a.is_active and a.verification_status = 'verified')
    and exists (select 1 from public.teams t where t.id = team_memberships.team_id and t.is_active and t.verification_status = 'verified'));

drop policy if exists "Public can read verified competition participants" on public.competition_participants;
create policy "Public can read verified competition participants"
  on public.competition_participants for select to anon, authenticated
  using (verification_status = 'verified'
    and exists (select 1 from public.data_sources ds
      where ds.id = competition_participants.source_id and ds.is_active and ds.can_display_publicly)
    and exists (select 1 from public.competitions c where c.id = competition_participants.competition_id and c.is_active and c.verification_status = 'verified')
    and ((participant_type = 'team' and exists (select 1 from public.teams t where t.id = competition_participants.team_id and t.is_active and t.verification_status = 'verified'))
      or (participant_type = 'athlete' and exists (select 1 from public.athletes a where a.id = competition_participants.athlete_id and a.is_active and a.verification_status = 'verified'))));

drop policy if exists "Public can read verified events of public matches" on public.match_events;
create policy "Public can read verified events of public matches"
  on public.match_events for select to anon, authenticated
  using (verification_status = 'verified'
    and exists (select 1 from public.matches m
      join public.data_sources ds on ds.id = coalesce(match_events.source_id, m.source_id)
      where m.id = match_events.match_id and m.is_public and m.verification_status = 'verified'
        and ds.is_active and ds.can_display_publicly));

drop policy if exists "Public can read statistics of public matches" on public.match_statistics;
create policy "Public can read statistics of public matches"
  on public.match_statistics for select to anon, authenticated
  using (exists (select 1 from public.matches m
      join public.data_sources ds on ds.id = coalesce(match_statistics.source_id, m.source_id)
      where m.id = match_statistics.match_id and m.is_public and m.verification_status = 'verified'
        and ds.is_active and ds.can_display_publicly));

drop policy if exists "Public can read participants of public matches" on public.match_participants;
create policy "Public can read participants of public matches"
  on public.match_participants for select to anon, authenticated
  using (exists (select 1 from public.matches m
      join public.data_sources ds on ds.id = m.source_id
      where m.id = match_participants.match_id and m.is_public and m.verification_status = 'verified'
        and ds.is_active and ds.can_display_publicly));
