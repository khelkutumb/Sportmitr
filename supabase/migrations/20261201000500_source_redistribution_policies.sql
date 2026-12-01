-- Enforce source redistribution permissions at the public-row boundary.
-- Verification alone is not enough when a source does not permit public display.

drop policy if exists "Public can read verified active competitions" on public.competitions;
create policy "Public can read redistributable verified competitions"
on public.competitions for select to anon, authenticated
using (
  is_active = true
  and verification_status = 'verified'
  and (
    source_id is null
    or exists (select 1 from public.data_sources ds where ds.id=source_id and ds.is_active and ds.can_display_publicly)
  )
);

drop policy if exists "Public can read verified active teams" on public.teams;
create policy "Public can read redistributable verified teams"
on public.teams for select to anon, authenticated
using (
  is_active = true
  and verification_status = 'verified'
  and (
    source_id is null
    or exists (select 1 from public.data_sources ds where ds.id=source_id and ds.is_active and ds.can_display_publicly)
  )
);

drop policy if exists "Public can read verified active athletes" on public.athletes;
create policy "Public can read redistributable verified athletes"
on public.athletes for select to anon, authenticated
using (
  is_active = true
  and verification_status = 'verified'
  and (
    source_id is null
    or exists (select 1 from public.data_sources ds where ds.id=source_id and ds.is_active and ds.can_display_publicly)
  )
);

drop policy if exists "Public can read published matches" on public.matches;
create policy "Public can read redistributable published matches"
on public.matches for select to anon, authenticated
using (
  is_public = true
  and verification_status = 'verified'
  and (
    source_id is null
    or exists (select 1 from public.data_sources ds where ds.id=source_id and ds.is_active and ds.can_display_publicly)
  )
);

drop policy if exists "Public can read verified records" on public.records;
create policy "Public can read redistributable verified records"
on public.records for select to anon, authenticated
using (
  verification_status='verified'
  and exists (select 1 from public.data_sources ds where ds.id=source_id and ds.is_active and ds.can_display_publicly)
);

drop policy if exists "Public can read verified rankings" on public.rankings;
create policy "Public can read redistributable verified rankings"
on public.rankings for select to anon, authenticated
using (
  verification_status='verified'
  and exists (select 1 from public.data_sources ds where ds.id=source_id and ds.is_active and ds.can_display_publicly)
);

drop policy if exists "Public can read citations for published articles" on public.article_sources;
create policy "Public can read permitted citations for published articles"
on public.article_sources for select to anon, authenticated
using (
  exists (select 1 from public.articles a where a.id=article_id and a.status='published' and a.published_at<=now())
  and (
    source_id is null
    or exists (select 1 from public.data_sources ds where ds.id=source_id and ds.is_active and ds.can_display_publicly)
  )
);
