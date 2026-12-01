-- Use semantic action labels for automated audit events.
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

    if before_row ? 'verification_status' and after_row ? 'verification_status' then
      if before_row->>'verification_status' is distinct from after_row->>'verification_status' then
        if after_row->>'verification_status' = 'verified' then
          action_name := 'verify';
        elsif after_row->>'verification_status' = 'rejected' then
          action_name := 'reject';
        end if;
      end if;
    end if;

    if before_row ? 'status' and after_row ? 'status'
       and after_row->>'status' = 'published'
       and before_row->>'status' is distinct from 'published' then
      action_name := 'publish';
    elsif before_row ? 'status' and after_row ? 'status'
       and after_row->>'status' = 'archived'
       and before_row->>'status' is distinct from 'archived' then
      action_name := 'archive';
    end if;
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

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

revoke all on function public.audit_sportmitr_change() from public, anon, authenticated;
grant execute on function public.audit_sportmitr_change() to authenticated, service_role;
