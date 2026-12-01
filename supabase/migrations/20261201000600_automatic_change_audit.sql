-- Append-only audit history for changes to public sports facts and editorial sources.
-- This function is SECURITY INVOKER (the default): RLS and privileges of the
-- initiating role still apply. It does not elevate privileges.

create or replace function public.audit_sportmitr_change()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  row_id uuid;
  before_row jsonb;
  after_row jsonb;
  action_name text;
begin
  if tg_op = 'INSERT' then
    row_id := new.id;
    before_row := null;
    after_row := to_jsonb(new);
    action_name := 'insert';
  elsif tg_op = 'UPDATE' then
    row_id := new.id;
    before_row := to_jsonb(old);
    after_row := to_jsonb(new);
    action_name := 'update';
  elsif tg_op = 'DELETE' then
    row_id := old.id;
    before_row := to_jsonb(old);
    after_row := null;
    action_name := 'delete';
  else
    raise exception 'Unsupported audit operation: %', tg_op;
  end if;

  insert into public.admin_audit_log (
    actor_id, action, entity_type, entity_id, before_data, after_data
  ) values (
    auth.uid(), action_name, tg_table_name, row_id, before_row, after_row
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists audit_data_sources on public.data_sources;
create trigger audit_data_sources after insert or update or delete on public.data_sources
for each row execute function public.audit_sportmitr_change();

drop trigger if exists audit_sports on public.sports;
create trigger audit_sports after insert or update or delete on public.sports
for each row execute function public.audit_sportmitr_change();

drop trigger if exists audit_competitions on public.competitions;
create trigger audit_competitions after insert or update or delete on public.competitions
for each row execute function public.audit_sportmitr_change();

drop trigger if exists audit_seasons on public.seasons;
create trigger audit_seasons after insert or update or delete on public.seasons
for each row execute function public.audit_sportmitr_change();

drop trigger if exists audit_teams on public.teams;
create trigger audit_teams after insert or update or delete on public.teams
for each row execute function public.audit_sportmitr_change();

drop trigger if exists audit_athletes on public.athletes;
create trigger audit_athletes after insert or update or delete on public.athletes
for each row execute function public.audit_sportmitr_change();

drop trigger if exists audit_matches on public.matches;
create trigger audit_matches after insert or update or delete on public.matches
for each row execute function public.audit_sportmitr_change();

drop trigger if exists audit_match_participants on public.match_participants;
create trigger audit_match_participants after insert or update or delete on public.match_participants
for each row execute function public.audit_sportmitr_change();

drop trigger if exists audit_match_statistics on public.match_statistics;
create trigger audit_match_statistics after insert or update or delete on public.match_statistics
for each row execute function public.audit_sportmitr_change();

drop trigger if exists audit_records on public.records;
create trigger audit_records after insert or update or delete on public.records
for each row execute function public.audit_sportmitr_change();

drop trigger if exists audit_rankings on public.rankings;
create trigger audit_rankings after insert or update or delete on public.rankings
for each row execute function public.audit_sportmitr_change();

drop trigger if exists audit_articles on public.articles;
create trigger audit_articles after insert or update or delete on public.articles
for each row execute function public.audit_sportmitr_change();

drop trigger if exists audit_article_translations on public.article_translations;
create trigger audit_article_translations after insert or update or delete on public.article_translations
for each row execute function public.audit_sportmitr_change();

drop trigger if exists audit_team_memberships on public.team_memberships;
create trigger audit_team_memberships after insert or update or delete on public.team_memberships
for each row execute function public.audit_sportmitr_change();

drop trigger if exists audit_competition_participants on public.competition_participants;
create trigger audit_competition_participants after insert or update or delete on public.competition_participants
for each row execute function public.audit_sportmitr_change();

drop trigger if exists audit_match_events on public.match_events;
create trigger audit_match_events after insert or update or delete on public.match_events
for each row execute function public.audit_sportmitr_change();

drop trigger if exists audit_article_sources on public.article_sources;
create trigger audit_article_sources after insert or update or delete on public.article_sources
for each row execute function public.audit_sportmitr_change();

revoke all on function public.audit_sportmitr_change() from public, anon, authenticated;
grant execute on function public.audit_sportmitr_change() to authenticated, service_role;
