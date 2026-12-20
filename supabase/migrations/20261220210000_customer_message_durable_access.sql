-- RLS protects hosted inquiries. Public browser roles never directly insert:
-- the Next.js contact server completes Turnstile before using a dedicated writer.
do $$
begin
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'fynnest_contact_writer') then
    create role fynnest_contact_writer nologin;
  end if;
  if exists (
    select 1 from pg_catalog.pg_roles
    where rolname = 'fynnest_contact_writer'
      and (rolcanlogin or rolsuper or rolcreaterole or rolcreatedb or rolreplication or rolbypassrls)
  ) then
    raise exception 'Unsafe fynnest_contact_writer role';
  end if;
end
$$;

drop policy customer_messages_public_insert on public.customer_messages;
revoke insert on public.customer_messages from public, anon, authenticated;
grant usage on schema public to fynnest_contact_writer;
grant insert (id, customer_name, customer_email, customer_phone, topic, subject, message, product_slug)
  on public.customer_messages to fynnest_contact_writer;
create policy customer_messages_verified_contact_insert
  on public.customer_messages
  for insert
  to fynnest_contact_writer
  with check (status = 'unread' and admin_notes is null);

-- The existing policies queried a table intentionally inaccessible to browser
-- roles. Check only the verified JWT subject inside a restricted function;
-- do not grant any direct access to the membership table or private schema.
create function private.can_manage_customer_messages() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from private.admin_memberships as membership
    where membership.clerk_user_id is not null
      and membership.clerk_user_id = (select auth.jwt()->>'sub')
  );
$$;
revoke all on function private.can_manage_customer_messages() from public, anon;
grant execute on function private.can_manage_customer_messages() to authenticated;

alter policy customer_messages_admin_read
  on public.customer_messages using ((select private.can_manage_customer_messages()));
alter policy customer_messages_admin_update
  on public.customer_messages
  using ((select private.can_manage_customer_messages()))
  with check ((select private.can_manage_customer_messages()));
alter policy customer_messages_admin_delete
  on public.customer_messages using ((select private.can_manage_customer_messages()));
revoke update on public.customer_messages from authenticated;
grant update (status, admin_notes, updated_at) on public.customer_messages to authenticated;

alter table public.customer_messages
  add constraint customer_messages_admin_notes_length
  check (admin_notes is null or pg_catalog.char_length(admin_notes) <= 2000) not valid;
