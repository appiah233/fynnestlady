begin;

create schema shop_insights;
revoke all on schema shop_insights from public, anon, authenticated;

create role fynnest_insights_reader nologin noinherit nobypassrls;
create role fynnest_insights_writer nologin noinherit nobypassrls;
grant usage on schema shop_insights to fynnest_insights_reader, fynnest_insights_writer;

create table shop_insights.browsers (
  id uuid primary key,
  source text not null check (source in ('direct', 'search', 'social', 'referral')),
  country text not null check (country ~ '^[A-Z]{2}$'),
  has_cart boolean not null,
  observed_at bigint not null,
  last_seen timestamptz not null default now()
);
create index shop_insights_browsers_seen_idx on shop_insights.browsers(last_seen);
create table shop_insights.withdrawals (
  id uuid primary key,
  expires_at timestamptz not null default now() + interval '10 minutes'
);
create index shop_insights_withdrawals_expiry_idx on shop_insights.withdrawals(expires_at);
revoke all on all tables in schema shop_insights from public, anon, authenticated;
alter table shop_insights.browsers enable row level security;
alter table shop_insights.withdrawals enable row level security;

-- Run this once daily on the staging/production database through its scheduler
-- before enabling collection. No browser or application login can run retention.
create function shop_insights.purge_expired() returns void
language sql security definer set search_path = pg_catalog as $$
  delete from shop_insights.browsers where last_seen <= now() - interval '7 days';
  delete from shop_insights.withdrawals where expires_at <= now();
$$;

create function shop_insights.is_scoped(expected name) returns boolean
language sql stable security invoker set search_path = pg_catalog as $$
  select case when expected not in ('fynnest_insights_writer', 'fynnest_insights_reader')
    then false
    else pg_has_role(current_user, expected, 'USAGE')
      and not pg_has_role(current_user, case when expected = 'fynnest_insights_writer'
        then 'fynnest_insights_reader'::name else 'fynnest_insights_writer'::name end, 'MEMBER')
      and exists(select 1 from pg_catalog.pg_roles where rolname=current_user
        and rolcanlogin and not rolsuper and not rolbypassrls and not rolcreaterole and not rolcreatedb)
      and not has_table_privilege('shop_insights.browsers', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
      and not has_any_column_privilege('public.orders', 'SELECT,INSERT,UPDATE')
      and not has_any_column_privilege('public.payments', 'SELECT,INSERT,UPDATE')
      and not has_any_column_privilege('public.customer_messages', 'SELECT,INSERT,UPDATE')
  end;
$$;

create function shop_insights.record_browser(
  browser_id uuid, channel text, country_code text, cart_nonempty boolean, sequence_ms bigint
) returns void language plpgsql security definer set search_path = pg_catalog as $$
begin
  if sequence_ms < extract(epoch from now()) * 1000 - 120000
    or sequence_ms > extract(epoch from now()) * 1000 + 30000 then
    return;
  end if;
  -- Serialize withdrawal against in-flight snapshots for the same pseudonym.
  perform pg_advisory_xact_lock(hashtextextended(browser_id::text, 117));
  if exists (select 1 from shop_insights.withdrawals where id = browser_id and expires_at > now()) then
    return;
  end if;
  insert into shop_insights.browsers as b(id, source, country, has_cart, observed_at)
    values(browser_id, channel, country_code, cart_nonempty, sequence_ms)
    on conflict(id) do update set
      source = case when b.last_seen <= now() - interval '7 days' then excluded.source else b.source end,
      country = case when b.last_seen <= now() - interval '7 days' or b.country = 'ZZ' then excluded.country else b.country end,
      has_cart = excluded.has_cart, observed_at = excluded.observed_at, last_seen = now()
    where b.observed_at < excluded.observed_at;
end;
$$;

create function shop_insights.forget_browser(browser_id uuid) returns void
language plpgsql security definer set search_path = pg_catalog as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(browser_id::text, 117));
  delete from shop_insights.browsers where id = browser_id;
  insert into shop_insights.withdrawals (id) values (browser_id)
    on conflict (id) do update set expires_at = now() + interval '10 minutes';
end;
$$;

create function shop_insights.traffic_summary() returns jsonb
language sql stable security definer set search_path = pg_catalog as $$
  with recent as (
    select source, country, has_cart, last_seen from shop_insights.browsers
    where last_seen > now() - interval '7 days'
  ), source_counts as (
    select source as label, count(*) as visits from recent group by source
  ), country_counts as (
    select country as label, count(*) as visits from recent group by country order by visits desc, label limit 8
  )
  select jsonb_build_object(
    'visitors', (select count(*) from recent),
    'activeCarts', (select count(*) from recent where has_cart and last_seen > now() - interval '24 hours'),
    'sources', coalesce((select jsonb_agg(to_jsonb(source_counts) order by visits desc, label) from source_counts), '[]'::jsonb),
    'countries', coalesce((select jsonb_agg(to_jsonb(country_counts) order by visits desc, label) from country_counts), '[]'::jsonb)
  );
$$;

create function shop_insights.sales_summary() returns jsonb
language sql stable security definer set search_path = pg_catalog as $$
  with confirmed as (
    select o.id, o.total_minor
    from public.orders o
    join lateral (
      select min(e.verified_at) as first_paid_at
      from public.payments p
      join public.payment_events e on e.payment_id = p.id
      where p.order_id = o.id and p.status = 'succeeded' and p.provider = 'paystack'
        and p.currency = o.currency and p.amount_minor = o.total_minor
        and e.processed_at is not null
    ) evidence on evidence.first_paid_at > now() - interval '7 days' and evidence.first_paid_at <= now()
    where o.currency = 'GHS' and o.status in ('paid', 'processing', 'fulfilled')
  )
  select jsonb_build_object('orders', count(*), 'grossMinor', coalesce(sum(total_minor),0)) from confirmed;
$$;

revoke execute on all functions in schema shop_insights from public, anon, authenticated;
grant execute on function shop_insights.is_scoped(name) to fynnest_insights_reader, fynnest_insights_writer;
grant execute on function shop_insights.record_browser(uuid,text,text,boolean,bigint), shop_insights.forget_browser(uuid) to fynnest_insights_writer;
grant execute on function shop_insights.traffic_summary(), shop_insights.sales_summary() to fynnest_insights_reader;

commit;
