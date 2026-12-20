-- Invoked only by the existing disposable local PostgreSQL gate.
begin;

insert into private.admin_memberships (clerk_user_id)
values ('user_fixture_inbox_admin');

do $$
begin
  if has_schema_privilege('authenticated', 'private', 'USAGE') then
    raise exception 'authenticated can access the private schema';
  end if;
  if has_column_privilege('authenticated', 'public.customer_messages', 'customer_email', 'UPDATE') then
    raise exception 'authenticated can edit customer identity columns';
  end if;
  if has_table_privilege('fynnest_contact_writer', 'public.customer_messages', 'SELECT,UPDATE,DELETE') then
    raise exception 'contact writer can read or modify existing messages';
  end if;
  if has_column_privilege('fynnest_contact_writer', 'public.customer_messages', 'status', 'INSERT')
    or has_column_privilege('fynnest_contact_writer', 'public.customer_messages', 'admin_notes', 'INSERT') then
    raise exception 'contact writer can set admin-only insert columns';
  end if;
end;
$$;

set local role anon;
do $$
begin
  begin
    insert into public.customer_messages (customer_name, customer_email, subject, message)
    values ('Fixture sender', 'fixture@example.invalid', 'Fixture inquiry', 'Disposable fixture inquiry');
    raise exception 'public contact insert unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;

set local role fynnest_contact_writer;
insert into public.customer_messages (id, customer_name, customer_email, subject, message)
values ('30000000-0000-4000-8000-000000000023', 'Fixture sender', 'fixture@example.invalid', 'Fixture inquiry', 'Disposable fixture inquiry');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"user_fixture_inbox_customer"}', true);
do $$
declare
  affected integer;
begin
  begin
    insert into public.customer_messages (customer_name, customer_email, subject, message)
    values ('Fixture sender', 'fixture@example.invalid', 'Fixture inquiry', 'Disposable fixture inquiry');
    raise exception 'customer contact insert unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;

  if exists (select 1 from public.customer_messages) then
    raise exception 'non-admin can read the inbox';
  end if;
  update public.customer_messages set status = 'archived';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'non-admin can update the inbox'; end if;
  delete from public.customer_messages;
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'non-admin can delete inbox entries'; end if;
end;
$$;

select set_config('request.jwt.claims', '{"sub":"user_fixture_inbox_admin"}', true);
do $$
declare
  affected integer;
begin
  if not exists (
    select 1 from public.customer_messages
    where id = '30000000-0000-4000-8000-000000000023' and status = 'unread' and admin_notes is null
  ) then raise exception 'admin cannot read the persisted inquiry'; end if;
  update public.customer_messages
    set status = 'read', admin_notes = 'verified fixture', updated_at = now()
    where id = '30000000-0000-4000-8000-000000000023';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'admin cannot update the persisted inquiry'; end if;
  if not exists (
    select 1 from public.customer_messages
    where id = '30000000-0000-4000-8000-000000000023' and status = 'read' and admin_notes = 'verified fixture'
  ) then raise exception 'admin patch was not persisted'; end if;
  delete from public.customer_messages where id = '30000000-0000-4000-8000-000000000023';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'admin cannot delete the persisted inquiry'; end if;
end;
$$;
reset role;

rollback;
