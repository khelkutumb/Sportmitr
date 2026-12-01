drop policy if exists "Users read their own support requests" on public.support_requests;
drop policy if exists "Admins read support requests" on public.support_requests;
create policy "Users and admins read support requests"
  on public.support_requests for select to authenticated
  using (
    user_id = (select auth.uid())
    or coalesce((select auth.jwt())->'app_metadata'->>'role', '') in ('admin', 'sports_data_admin')
  );
