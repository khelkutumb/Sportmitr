-- Sportmitr initial schema
-- Public sports facts carry source provenance and are only visible when approved.
-- Every exposed table has RLS. Admin authorization is read from app_metadata, never user_metadata.

create extension if not exists pgcrypto;

create table if not exists public.data_sources (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  display_name text not null,
  source_type text not null check (source_type in ('official','licensed_provider','editorial','manual')),
  public_url text,
  terms_url text,
  licence_summary text,
  attribution_text text,
  can_display_publicly boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint data_sources_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create table if not exists public.sports (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name jsonb not null,
  description jsonb not null default '{}'::jsonb,
  category text not null check (category in ('team','individual','mixed')),
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sports_name_is_object check (jsonb_typeof(name) = 'object'),
  constraint sports_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create table if not exists public.competitions (
  id uuid primary key default gen_random_uuid(),
  sport_id uuid not null references public.sports(id) on delete restrict,
  slug text not null,
  name jsonb not null,
  description jsonb not null default '{}'::jsonb,
  competition_format text not null check (competition_format in ('league','knockout','group','individual','series','mixed','other')),
  governing_body text,
  country_code char(2),
  is_active boolean not null default true,
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
  source_id uuid references public.data_sources(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (sport_id, slug),
  constraint competitions_name_is_object check (jsonb_typeof(name) = 'object'),
  constraint competitions_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create table if not exists public.seasons (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  name text not null,
  starts_on date,
  ends_on date,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint seasons_date_order check (starts_on is null or ends_on is null or ends_on >= starts_on),
  unique (competition_id, name)
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  sport_id uuid not null references public.sports(id) on delete restrict,
  slug text not null,
  name jsonb not null,
  short_name text,
  country_code char(2),
  logo_object_key text,
  profile jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
  source_id uuid references public.data_sources(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (sport_id, slug),
  constraint teams_name_is_object check (jsonb_typeof(name) = 'object'),
  constraint teams_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create table if not exists public.athletes (
  id uuid primary key default gen_random_uuid(),
  sport_id uuid not null references public.sports(id) on delete restrict,
  slug text not null,
  full_name text not null,
  display_name jsonb not null,
  nationality_code char(2),
  birth_date date,
  biography jsonb not null default '{}'::jsonb,
  discipline text,
  position text,
  profile jsonb not null default '{}'::jsonb,
  image_object_key text,
  is_active boolean not null default true,
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
  source_id uuid references public.data_sources(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (sport_id, slug),
  constraint athletes_display_name_is_object check (jsonb_typeof(display_name) = 'object'),
  constraint athletes_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  sport_id uuid not null references public.sports(id) on delete restrict,
  competition_id uuid references public.competitions(id) on delete set null,
  season_id uuid references public.seasons(id) on delete set null,
  round_name text,
  scheduled_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  status text not null default 'scheduled' check (status in ('scheduled','live','completed','postponed','cancelled','abandoned','delayed','suspended')),
  venue jsonb not null default '{}'::jsonb,
  result jsonb not null default '{}'::jsonb,
  score_summary jsonb not null default '{}'::jsonb,
  sport_data jsonb not null default '{}'::jsonb,
  source_id uuid references public.data_sources(id) on delete set null,
  source_updated_at timestamptz,
  is_public boolean not null default false,
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint matches_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint matches_time_order check (started_at is null or scheduled_at is null or started_at >= scheduled_at - interval '2 days')
);

create table if not exists public.match_participants (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  participant_type text not null check (participant_type in ('team','athlete')),
  team_id uuid references public.teams(id) on delete restrict,
  athlete_id uuid references public.athletes(id) on delete restrict,
  participant_order smallint not null,
  role text,
  score jsonb not null default '{}'::jsonb,
  outcome text check (outcome in ('winner','loser','draw','no_result','unknown')),
  created_at timestamptz not null default now(),
  constraint match_participant_exactly_one_entity check (
    (participant_type = 'team' and team_id is not null and athlete_id is null) or
    (participant_type = 'athlete' and athlete_id is not null and team_id is null)
  ),
  unique (match_id, participant_order)
);
create unique index if not exists match_participants_team_unique
  on public.match_participants(match_id, team_id) where team_id is not null;
create unique index if not exists match_participants_athlete_unique
  on public.match_participants(match_id, athlete_id) where athlete_id is not null;

create table if not exists public.match_statistics (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  participant_id uuid references public.match_participants(id) on delete cascade,
  segment_key text not null default 'overall',
  statistics jsonb not null,
  schema_version integer not null default 1 check (schema_version > 0),
  source_id uuid references public.data_sources(id) on delete set null,
  source_updated_at timestamptz,
  updated_at timestamptz not null default now()
);
create unique index if not exists match_statistics_match_level_unique
  on public.match_statistics(match_id, segment_key) where participant_id is null;
create unique index if not exists match_statistics_participant_unique
  on public.match_statistics(match_id, participant_id, segment_key) where participant_id is not null;

create table if not exists public.records (
  id uuid primary key default gen_random_uuid(),
  sport_id uuid not null references public.sports(id) on delete restrict,
  record_scope text not null check (record_scope in ('world','national','continental','competition','team','individual','other')),
  record_key text not null,
  title jsonb not null,
  value jsonb not null,
  holder_type text not null check (holder_type in ('athlete','team')),
  athlete_id uuid references public.athletes(id) on delete restrict,
  team_id uuid references public.teams(id) on delete restrict,
  competition_id uuid references public.competitions(id) on delete set null,
  achieved_on date,
  previous_record jsonb,
  source_id uuid not null references public.data_sources(id) on delete restrict,
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
  verified_by uuid references auth.users(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint records_holder_exactly_one_entity check (
    (holder_type = 'athlete' and athlete_id is not null and team_id is null) or
    (holder_type = 'team' and team_id is not null and athlete_id is null)
  )
);

create table if not exists public.rankings (
  id uuid primary key default gen_random_uuid(),
  sport_id uuid not null references public.sports(id) on delete restrict,
  ranking_key text not null,
  ranking_title jsonb not null,
  ranking_date date not null,
  rank_number integer not null check (rank_number > 0),
  entity_type text not null check (entity_type in ('athlete','team')),
  athlete_id uuid references public.athletes(id) on delete cascade,
  team_id uuid references public.teams(id) on delete cascade,
  points numeric(16,4),
  source_id uuid not null references public.data_sources(id) on delete restrict,
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
  created_at timestamptz not null default now(),
  constraint rankings_exactly_one_entity check (
    (entity_type = 'athlete' and athlete_id is not null and team_id is null) or
    (entity_type = 'team' and team_id is not null and athlete_id is null)
  ),
  unique (sport_id, ranking_key, ranking_date, rank_number)
);

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text,
  body_markdown text not null default '',
  category text not null default 'analysis',
  hero_object_key text,
  author_display_name text not null,
  sport_id uuid references public.sports(id) on delete set null,
  related_athlete_id uuid references public.athletes(id) on delete set null,
  related_team_id uuid references public.teams(id) on delete set null,
  related_competition_id uuid references public.competitions(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','review','published','archived')),
  published_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint articles_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint articles_publish_time check (status <> 'published' or published_at is not null)
);

create table if not exists public.article_translations (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  locale text not null check (locale in ('en','hi')),
  slug text not null,
  title text not null,
  excerpt text,
  body_markdown text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (article_id, locale),
  unique (locale, slug)
);

create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferred_language text not null default 'en' check (preferred_language in ('en','hi')),
  avatar_object_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb,
  notification_settings jsonb not null default '{"match_reminders":true,"record_alerts":true,"editorial_updates":false}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.user_favourites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entity_type text not null check (entity_type in ('sport','athlete','team','competition','article')),
  entity_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, entity_type, entity_id)
);

create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);

-- Query and policy indexes
create index if not exists competitions_sport_active_idx on public.competitions(sport_id, is_active);
create index if not exists teams_sport_active_idx on public.teams(sport_id, is_active);
create index if not exists athletes_sport_active_idx on public.athletes(sport_id, is_active);
create index if not exists matches_schedule_idx on public.matches(scheduled_at desc) where is_public = true;
create index if not exists matches_sport_status_schedule_idx on public.matches(sport_id, status, scheduled_at);
create index if not exists match_participants_match_idx on public.match_participants(match_id, participant_order);
create index if not exists records_sport_verified_idx on public.records(sport_id, verification_status, achieved_on desc);
create index if not exists rankings_lookup_idx on public.rankings(sport_id, ranking_key, ranking_date desc, rank_number);
create index if not exists articles_published_idx on public.articles(published_at desc) where status = 'published';
create index if not exists article_translations_locale_idx on public.article_translations(locale, slug);
create index if not exists user_favourites_user_idx on public.user_favourites(user_id, created_at desc);

-- Enable RLS on every exposed public table.
alter table public.data_sources enable row level security;
alter table public.sports enable row level security;
alter table public.competitions enable row level security;
alter table public.seasons enable row level security;
alter table public.teams enable row level security;
alter table public.athletes enable row level security;
alter table public.matches enable row level security;
alter table public.match_participants enable row level security;
alter table public.match_statistics enable row level security;
alter table public.records enable row level security;
alter table public.rankings enable row level security;
alter table public.articles enable row level security;
alter table public.article_translations enable row level security;
alter table public.user_profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.user_favourites enable row level security;
alter table public.admin_audit_log enable row level security;

-- Public read policies expose only active, approved or published facts.
create policy "Public can read disclosable active sources" on public.data_sources
  for select to anon, authenticated using (is_active = true and can_display_publicly = true);
create policy "Public can read active sports" on public.sports
  for select to anon, authenticated using (is_active = true);
create policy "Public can read verified active competitions" on public.competitions
  for select to anon, authenticated using (is_active = true and verification_status = 'verified');
create policy "Public can read seasons of active competitions" on public.seasons
  for select to anon, authenticated using (
    exists (select 1 from public.competitions c where c.id = competition_id and c.is_active = true and c.verification_status = 'verified')
  );
create policy "Public can read verified active teams" on public.teams
  for select to anon, authenticated using (is_active = true and verification_status = 'verified');
create policy "Public can read verified active athletes" on public.athletes
  for select to anon, authenticated using (is_active = true and verification_status = 'verified');
create policy "Public can read published matches" on public.matches
  for select to anon, authenticated using (is_public = true and verification_status = 'verified');
create policy "Public can read participants of public matches" on public.match_participants
  for select to anon, authenticated using (
    exists (select 1 from public.matches m where m.id = match_id and m.is_public = true and m.verification_status = 'verified')
  );
create policy "Public can read statistics of public matches" on public.match_statistics
  for select to anon, authenticated using (
    exists (select 1 from public.matches m where m.id = match_id and m.is_public = true and m.verification_status = 'verified')
  );
create policy "Public can read verified records" on public.records
  for select to anon, authenticated using (verification_status = 'verified');
create policy "Public can read verified rankings" on public.rankings
  for select to anon, authenticated using (verification_status = 'verified');
create policy "Public can read published articles" on public.articles
  for select to anon, authenticated using (status = 'published' and published_at <= now());
create policy "Public can read translations of published articles" on public.article_translations
  for select to anon, authenticated using (
    exists (select 1 from public.articles a where a.id = article_id and a.status = 'published' and a.published_at <= now())
  );

-- Admin/editor authorization is sourced from trusted app_metadata claims.
-- No user_metadata claim is used for privileges.
create policy "Admins manage sources" on public.data_sources for all to authenticated
  using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'))
  with check (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'));
create policy "Admins manage sports" on public.sports for all to authenticated
  using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'))
  with check (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'));
create policy "Admins manage competitions" on public.competitions for all to authenticated
  using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'))
  with check (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'));
create policy "Admins manage seasons" on public.seasons for all to authenticated
  using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'))
  with check (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'));
create policy "Admins manage teams" on public.teams for all to authenticated
  using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'))
  with check (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'));
create policy "Admins manage athletes" on public.athletes for all to authenticated
  using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'))
  with check (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'));
create policy "Admins manage matches" on public.matches for all to authenticated
  using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'))
  with check (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'));
create policy "Admins manage match participants" on public.match_participants for all to authenticated
  using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'))
  with check (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'));
create policy "Admins manage match statistics" on public.match_statistics for all to authenticated
  using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'))
  with check (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'));
create policy "Admins manage records" on public.records for all to authenticated
  using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'))
  with check (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'));
create policy "Admins manage rankings" on public.rankings for all to authenticated
  using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'))
  with check (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'));
create policy "Editors manage articles" on public.articles for all to authenticated
  using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','editor'))
  with check (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','editor'));
create policy "Editors manage article translations" on public.article_translations for all to authenticated
  using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','editor'))
  with check (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','editor'));
create policy "Admins can read audit log" on public.admin_audit_log for select to authenticated
  using (coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin'));

-- Private account data is restricted to the account owner.
create policy "Users read own profile" on public.user_profiles for select to authenticated
  using ((select auth.uid()) is not null and (select auth.uid()) = user_id);
create policy "Users create own profile" on public.user_profiles for insert to authenticated
  with check ((select auth.uid()) is not null and (select auth.uid()) = user_id);
create policy "Users update own profile" on public.user_profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users read own preferences" on public.user_preferences for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users create own preferences" on public.user_preferences for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users update own preferences" on public.user_preferences for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users delete own preferences" on public.user_preferences for delete to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users read own favourites" on public.user_favourites for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users add own favourites" on public.user_favourites for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users remove own favourites" on public.user_favourites for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Explicit grants: RLS decides which rows are visible or writable.
grant select on public.data_sources, public.sports, public.competitions, public.seasons,
  public.teams, public.athletes, public.matches, public.match_participants,
  public.match_statistics, public.records, public.rankings, public.articles,
  public.article_translations to anon, authenticated;
grant insert, update, delete on public.data_sources, public.sports, public.competitions,
  public.seasons, public.teams, public.athletes, public.matches, public.match_participants,
  public.match_statistics, public.records, public.rankings, public.articles,
  public.article_translations, public.user_profiles, public.user_preferences,
  public.user_favourites to authenticated;
grant select, insert, update, delete on public.user_profiles, public.user_preferences,
  public.user_favourites to authenticated;
grant select on public.admin_audit_log to authenticated;
grant all on public.data_sources, public.sports, public.competitions, public.seasons,
  public.teams, public.athletes, public.matches, public.match_participants,
  public.match_statistics, public.records, public.rankings, public.articles,
  public.article_translations, public.user_profiles, public.user_preferences,
  public.user_favourites, public.admin_audit_log to service_role;
