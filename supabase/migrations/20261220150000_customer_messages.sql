-- Additive migration: customer inquiry inbox for storefront contact and admin dashboard.
-- Clerk is the sole identity provider; admin RLS evaluates private.admin_memberships.clerk_user_id.

create table if not exists public.customer_messages (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (length(trim(customer_name)) between 2 and 120),
  customer_email text not null check (length(trim(customer_email)) between 3 and 200),
  customer_phone text,
  topic text not null default 'general'
    check (topic in ('product-inquiry', 'order-support', 'skincare-routine', 'wholesale', 'general')),
  subject text not null check (length(trim(subject)) between 3 and 160),
  message text not null check (length(trim(message)) between 10 and 4000),
  product_slug text,
  status text not null default 'unread'
    check (status in ('unread', 'read', 'replied', 'archived')),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists customer_messages_status_created_at_idx
  on public.customer_messages (status, created_at desc);

create index if not exists customer_messages_created_at_idx
  on public.customer_messages (created_at desc);

alter table public.customer_messages enable row level security;

revoke all on public.customer_messages from anon, authenticated;
grant insert on public.customer_messages to anon, authenticated;
grant select, update, delete on public.customer_messages to authenticated;

create policy customer_messages_public_insert
  on public.customer_messages
  for insert
  to anon, authenticated
  with check (
    status = 'unread'
    and admin_notes is null
  );

create policy customer_messages_admin_read
  on public.customer_messages
  for select
  to authenticated
  using (
    exists (
      select 1
      from private.admin_memberships am
      where am.clerk_user_id is not null
        and am.clerk_user_id = (select auth.jwt()->>'sub')
    )
  );

create policy customer_messages_admin_update
  on public.customer_messages
  for update
  to authenticated
  using (
    exists (
      select 1
      from private.admin_memberships am
      where am.clerk_user_id is not null
        and am.clerk_user_id = (select auth.jwt()->>'sub')
    )
  )
  with check (
    exists (
      select 1
      from private.admin_memberships am
      where am.clerk_user_id is not null
        and am.clerk_user_id = (select auth.jwt()->>'sub')
    )
  );

create policy customer_messages_admin_delete
  on public.customer_messages
  for delete
  to authenticated
  using (
    exists (
      select 1
      from private.admin_memberships am
      where am.clerk_user_id is not null
        and am.clerk_user_id = (select auth.jwt()->>'sub')
    )
  );

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant select, insert, update, delete on public.customer_messages to service_role;
  end if;
end $$;
