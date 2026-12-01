-- Allow trusted administrators and editors to append auditable review actions.
-- Audit rows remain immutable to normal authenticated users after insertion.
create policy "Trusted staff can append audit entries"
on public.admin_audit_log for insert to authenticated
with check (
  actor_id = (select auth.uid())
  and coalesce(((select auth.jwt())->'app_metadata'->>'role'),'') in ('admin','sports_data_admin','editor')
);
grant insert on public.admin_audit_log to authenticated;
