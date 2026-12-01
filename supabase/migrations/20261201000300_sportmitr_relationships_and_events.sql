-- Sportmitr relationship and timeline extensions.
-- These tables support squad membership, tournament entry and event-driven match centres.

create table if not exists public.team_memberships (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  membership_role text,
  shirt_number text,
  started_on date,
  ended_on date,
  is_current boolean not null default false,
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
  source_id uuid references public.data_sources(id) on delete set null,
  source_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint team_memberships_date_order check (started_on is null or ended_on is null or ended_on >= started_on),
  unique (athlete_id, team_id, started_on)
);

create index if not exists team_memberships_team_current_idx
  on public.team_memberships(team_id, is_current, verification_status);
create index if not exists team_memberships_athlete_idx
  on public.team_memberships(athlete_id, started_on desc);

create table if not exists public.competition_participants (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  season_id uuid references public.seasons(id) on delete set null,
  participant_type text not null check (participant_type in ('team','athlete')),
  team_id uuid references public.teams(id) on delete cascade,
  athlete_id uuid references public.athletes(id) on delete cascade,
  group_name text,
  seed_number integer,
  entry_status text not null default 'entered' check (entry_status in ('entered','qualified','withdrawn','disqualified','eliminated','completed')),
  final_position integer,
  points numeric(16,4),
  statistics jsonb not null default '{}'::jsonb,
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
  source_id uuid references public.data_sources(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint competition_participant_exactly_one_entity check (
    (participant_type='team' and team_id is not null and athlete_id is null) or
    (participant_type='athlete' and athlete_id is not null and team_id is null)
  ),
  unique (competition_id, season_id, participant_type, team_id, athlete_id)
);

create index if not exists competition_participants_competition_idx
  on public.competition_participants(competition_id, season_id, verification_status);
create index if not exists competition_participants_team_idx
  on public.competition_participants(team_id) where team_id is not null;
create index if not exists competition_participants_athlete_idx
  on public.competition_participants(athlete_id) where athlete_id is not null;

create table if not exists public.match_events (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  event_key text not null,
  event_type text not null,
  period_key text,
  elapsed_seconds integer check (elapsed_seconds is null or elapsed_seconds >= 0),
  display_clock text,
  sequence_number integer not null default 0,
  team_id uuid references public.teams(id) on delete set null,
  athlete_id uuid references public.athletes(id) on delete set null,
  secondary_athlete_id uuid references public.athletes(id) on delete set null,
  outcome text,
  details jsonb not null default '{}'::jsonb,
  source_id uuid references public.data_sources(id) on delete set null,
  source_updated_at timestamptz,
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (match_id, event_key)
);

create index if not exists match_events_timeline_idx
  on public.match_events(match_id, sequence_number, elapsed_seconds);
create index if not exists match_events_type_idx
  on public.match_events(match_id, event_type);

create table if not exists public.article_sources (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  source_id uuid references public.data_sources(id) on delete set null,
  citation_url text,
  citation_title text,
  citation_note text,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint article_sources_has_reference check (source_id is not null or citation_url is not null)
);

create index if not exists article_sources_article_idx
  on public.article_sources(article_id, display_order);

alter table public.team_memberships enable row level security;
alter table public.competition_participants enable row level security;
alter table public.match_events enable row level security;
alter table public.article_sources enable row level security;

create policy "Public can read verified team memberships"
on public.team_memberships for select to anon, authenticated
using (
  verification_status='verified'
  and exists (select 1 from public.athletes a where a.id=athlete_id and a.is_active and a.verification_status='verified')
  and exists (select 1 from public.teams t where t.id=team_id and t.is_active and t.verification_status='verified')
);

create policy "Admins manage team memberships"
on public.team_memberships for all to authenticated
using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'))
with check (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'));

create policy "Public can read verified competition participants"
on public.competition_participants for select to anon, authenticated
using (
  verification_status='verified'
  and exists (select 1 from public.competitions c where c.id=competition_id and c.is_active and c.verification_status='verified')
  and (
    (participant_type='team' and exists (select 1 from public.teams t where t.id=team_id and t.is_active and t.verification_status='verified'))
    or
    (participant_type='athlete' and exists (select 1 from public.athletes a where a.id=athlete_id and a.is_active and a.verification_status='verified'))
  )
);

create policy "Admins manage competition participants"
on public.competition_participants for all to authenticated
using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'))
with check (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'));

create policy "Public can read verified events of public matches"
on public.match_events for select to anon, authenticated
using (
  verification_status='verified'
  and exists (select 1 from public.matches m where m.id=match_id and m.is_public and m.verification_status='verified')
);

create policy "Admins manage match events"
on public.match_events for all to authenticated
using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'))
with check (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'));

create policy "Public can read citations for published articles"
on public.article_sources for select to anon, authenticated
using (
  exists (select 1 from public.articles a where a.id=article_id and a.status='published' and a.published_at<=now())
);

create policy "Editors manage article citations"
on public.article_sources for all to authenticated
using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','editor'))
with check (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','editor'));

grant select on public.team_memberships, public.competition_participants, public.match_events, public.article_sources to anon, authenticated;
grant insert, update, delete on public.team_memberships, public.competition_participants, public.match_events, public.article_sources to authenticated;
grant all on public.team_memberships, public.competition_participants, public.match_events, public.article_sources to service_role;
