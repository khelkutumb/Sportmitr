-- Proposal only. Review and generate a proper Supabase migration before applying.
-- This file is intentionally outside supabase/migrations and has NOT been run.
-- Public child data must inherit a public, verified, source-permitted parent match,
-- and its own source (when present) must also permit public display.

drop policy if exists "Public can read statistics of public matches" on public.match_statistics;
create policy "Public can read source-permitted statistics of public matches"
on public.match_statistics for select to anon, authenticated
using (
  exists (
    select 1
    from public.matches m
    where m.id = match_id
      and m.is_public = true
      and m.verification_status = 'verified'
      and (
        m.source_id is null
        or exists (
          select 1 from public.data_sources parent_source
          where parent_source.id = m.source_id
            and parent_source.is_active = true
            and parent_source.can_display_publicly = true
        )
      )
  )
  and (
    source_id is null
    or exists (
      select 1 from public.data_sources child_source
      where child_source.id = source_id
        and child_source.is_active = true
        and child_source.can_display_publicly = true
    )
  )
);

drop policy if exists "Public can read verified events of public matches" on public.match_events;
create policy "Public can read source-permitted events of public matches"
on public.match_events for select to anon, authenticated
using (
  verification_status = 'verified'
  and exists (
    select 1
    from public.matches m
    where m.id = match_id
      and m.is_public = true
      and m.verification_status = 'verified'
      and (
        m.source_id is null
        or exists (
          select 1 from public.data_sources parent_source
          where parent_source.id = m.source_id
            and parent_source.is_active = true
            and parent_source.can_display_publicly = true
        )
      )
  )
  and (
    source_id is null
    or exists (
      select 1 from public.data_sources child_source
      where child_source.id = source_id
        and child_source.is_active = true
        and child_source.can_display_publicly = true
    )
  )
);
