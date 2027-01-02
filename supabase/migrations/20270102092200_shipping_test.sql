-- Shipping test foundation. Never activated by migration.
create table private.shipping_test_gate (
  singleton boolean primary key default true check(singleton),
  enabled boolean not null default false
);
create table private.shipping_providers (
  id uuid primary key default gen_random_uuid(),
  name text not null check(length(btrim(name)) between 1 and 100),
  active boolean not null default false,
  scope text not null check(scope in ('local','international','both')),
  capability text not null default 'manual' check(capability in ('manual','carrier_live_pending')),
  carrier text not null default 'custom' check(carrier in ('dhl','fedex','custom')),
  updated_at timestamptz not null default now()
);
create table private.shipping_rates (
  provider_id uuid not null references private.shipping_providers(id),
  country text not null check(country ~ '^[A-Z]{2}$'),
  region text not null check(length(btrim(region)) between 1 and 100 and region=btrim(region)),
  fee_minor integer not null check(fee_minor between 0 and 100000000),
  currency text not null default 'GHS' check(currency='GHS'),
  check (country <> 'GH' or region in ('Ahafo','Ashanti','Bono','Bono East','Central','Eastern','Greater Accra','North East','Northern','Oti','Savannah','Upper East','Upper West','Volta','Western','Western North')),
  active boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key(provider_id,country,region)
);
create table private.shipping_test_orders (
  order_id uuid primary key references public.orders(id),
  recipient_email text not null check(length(recipient_email) between 3 and 254 and recipient_email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
  country text not null check(country ~ '^[A-Z]{2}$')
);
create table private.shipping_shipments (
  order_id uuid primary key references private.shipping_test_orders(order_id),
  provider_id uuid not null references private.shipping_providers(id),
  provider_name text not null,
  carrier text not null check(carrier in ('custom','dhl','fedex')),
  tracking_reference text not null check(tracking_reference ~ '^TEST-[A-Za-z0-9-]{1,95}$'),
  assigned_at timestamptz not null default now()
);
create table private.shipping_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references private.shipping_shipments(order_id),
  status text not null check(status in ('booked','collected','in_transit','arrived_destination','out_for_delivery','delivered','exception')),
  recorded_at timestamptz not null default clock_timestamp(),
  actor_subject text not null check(length(actor_subject) between 1 and 255)
);
create index shipping_events_order_idx on private.shipping_events(order_id,id desc);
create table private.shipping_notification_outbox (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references private.shipping_shipments(order_id),
  milestone text not null check(milestone in ('shipped','arrived_destination','out_for_delivery','delivered')),
  event_id bigint not null references private.shipping_events(id),
  source text not null default 'manual_admin_test' check(source='manual_admin_test'),
  recipient_email text not null,
  created_at timestamptz not null default now(),
  mock_delivered_at timestamptz,
  unique(order_id,milestone)
);
alter table private.shipping_notification_outbox enable row level security;
revoke all on private.shipping_notification_outbox from public,anon,authenticated,service_role;
create table private.shipping_audit (
  id uuid primary key default gen_random_uuid(),
  actor_subject text not null check(length(actor_subject) between 1 and 255),
  action text not null check(action in ('provider_saved','rate_saved','shipment_assigned','event_recorded')),
  target text not null,
  recorded_at timestamptz not null default now()
);
alter table private.shipping_test_gate enable row level security;
alter table private.shipping_providers enable row level security;
alter table private.shipping_rates enable row level security;
alter table private.shipping_test_orders enable row level security;
alter table private.shipping_shipments enable row level security;
alter table private.shipping_events enable row level security;
alter table private.shipping_audit enable row level security;
revoke all on private.shipping_test_gate,private.shipping_providers,private.shipping_rates,private.shipping_test_orders,private.shipping_shipments,private.shipping_events,private.shipping_audit from public,anon,authenticated,service_role;
do $$ begin
  if not exists(select 1 from pg_roles where rolname='fynnest_shipping_admin') then
    create role fynnest_shipping_admin nologin nosuperuser nobypassrls nocreaterole nocreatedb noreplication;
  end if;
  if not exists(select 1 from pg_roles where rolname='fynnest_shipping_reader') then
    create role fynnest_shipping_reader nologin nosuperuser nobypassrls nocreaterole nocreatedb noreplication;
  end if;
end $$;
grant usage on schema private to fynnest_shipping_admin,fynnest_shipping_reader;
create function private.shipping_require_test() returns void language plpgsql
security definer set search_path=pg_catalog as $$
begin
  if not exists(select 1 from private.shipping_test_gate where singleton and enabled) then
    raise exception 'Shipping test unavailable' using errcode='P0001';
  end if;
end $$;
revoke all on function private.shipping_require_test() from public,anon,authenticated,service_role;

create function private.shipping_options_test(p_country text,p_region text)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  return coalesce((
    select jsonb_agg(jsonb_build_object('providerId',p.id,'providerName',p.name,
      'country',r.country,'region',r.region,'feeMinor',r.fee_minor,'currency',r.currency)
      order by r.fee_minor,p.name,p.id)
    from private.shipping_rates r join private.shipping_providers p on p.id=r.provider_id
    where p.active and r.active and r.country=upper(btrim(p_country))
      and r.region=btrim(p_region)
      and (p.scope='both' or (p.scope='local' and r.country='GH') or (p.scope='international' and r.country<>'GH'))
  ),'[]'::jsonb);
end $$;
revoke all on function private.shipping_options_test(text,text) from public,anon,authenticated,service_role;
grant execute on function private.shipping_options_test(text,text) to fynnest_shipping_reader;
create function private.shipping_quote_test(p_country text,p_region text,p_provider uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare quote jsonb;
begin
  select j into quote from jsonb_array_elements(private.shipping_options_test(p_country,p_region)) j
    where (j->>'providerId')::uuid=p_provider;
  if quote is null then raise exception 'Shipping rate unavailable' using errcode='P0001'; end if;
  return quote;
end $$;
revoke all on function private.shipping_quote_test(text,text,uuid) from public,anon,authenticated,service_role;

create function private.shipping_admin_list_test() returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  return jsonb_build_object(
    'providers',coalesce((select jsonb_agg(to_jsonb(p) order by p.name,p.id) from private.shipping_providers p),'[]'::jsonb),
    'rates',coalesce((select jsonb_agg(to_jsonb(r) order by r.country,r.region,r.provider_id) from private.shipping_rates r),'[]'::jsonb),
    'orders',coalesce((select jsonb_agg(jsonb_build_object('orderId',o.order_id,'country',o.country,'shipment',to_jsonb(s)) order by o.order_id)
      from private.shipping_test_orders o join public.orders po on po.id=o.order_id left join private.shipping_shipments s using(order_id) where po.status::text in ('paid','processing','fulfilled')),'[]'::jsonb));
end $$;
revoke all on function private.shipping_admin_list_test() from public,anon,authenticated,service_role;
grant execute on function private.shipping_admin_list_test() to fynnest_shipping_admin;

create function private.shipping_save_provider_test(p_actor text,p_id uuid,p_name text,p_scope text,p_capability text,p_carrier text,p_active boolean)
returns uuid language plpgsql security definer set search_path=pg_catalog as $$
declare v_id uuid;
begin
  perform private.shipping_require_test();
  if p_id is null then
    insert into private.shipping_providers(name,scope,capability,carrier,active)
    values(btrim(p_name),p_scope,p_capability,p_carrier,p_active) returning id into v_id;
  else
    update private.shipping_providers set name=btrim(p_name),scope=p_scope,capability=p_capability,
      carrier=p_carrier,active=p_active,updated_at=now() where id=p_id returning id into v_id;
  end if;
  if v_id is null then raise exception 'Unknown provider' using errcode='P0001'; end if;
  insert into private.shipping_audit(actor_subject,action,target) values(p_actor,'provider_saved',v_id::text);
  return v_id;
end $$;
revoke all on function private.shipping_save_provider_test(text,uuid,text,text,text,text,boolean) from public,anon,authenticated,service_role;
grant execute on function private.shipping_save_provider_test(text,uuid,text,text,text,text,boolean) to fynnest_shipping_admin;

create function private.shipping_save_rate_test(p_actor text,p_provider uuid,p_country text,p_region text,p_fee integer,p_active boolean)
returns void language plpgsql security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  if not exists(select 1 from private.shipping_providers where id=p_provider and
    (scope='both' or (scope='local' and upper(btrim(p_country))='GH') or (scope='international' and upper(btrim(p_country))<>'GH'))) then
    raise exception 'Provider does not serve this destination' using errcode='P0001';
  end if;
  insert into private.shipping_rates(provider_id,country,region,fee_minor,active)
  values(p_provider,upper(btrim(p_country)),btrim(p_region),p_fee,p_active)
  on conflict(provider_id,country,region) do update set fee_minor=excluded.fee_minor,active=excluded.active,updated_at=now();
  insert into private.shipping_audit(actor_subject,action,target) values(p_actor,'rate_saved',p_provider::text);
end $$;
revoke all on function private.shipping_save_rate_test(text,uuid,text,text,integer,boolean) from public,anon,authenticated,service_role;
grant execute on function private.shipping_save_rate_test(text,uuid,text,text,integer,boolean) to fynnest_shipping_admin;

create function private.shipping_assign_test(p_actor text,p_order uuid,p_provider uuid,p_reference text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  insert into private.shipping_shipments(order_id,provider_id,provider_name,carrier,tracking_reference)
    select p_order,p.id,p.name,p.carrier,p_reference
    from private.shipping_providers p where p.id=p_provider and p.active and
      exists(select 1 from private.shipping_test_orders t join public.orders o on o.id=t.order_id where t.order_id=p_order and o.status::text in ('paid','processing','fulfilled')
        and (p.scope='both' or (p.scope='local' and t.country='GH') or (p.scope='international' and t.country<>'GH')));
  if not found then raise exception 'Shipment unavailable' using errcode='P0001'; end if;
  insert into private.shipping_events(order_id,status,actor_subject) values(p_order,'booked',p_actor);
  insert into private.shipping_audit(actor_subject,action,target) values(p_actor,'shipment_assigned',p_order::text);
end $$;
revoke all on function private.shipping_assign_test(text,uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function private.shipping_assign_test(text,uuid,uuid,text) to fynnest_shipping_admin;

create function private.shipping_add_event_test(p_actor text,p_order uuid,p_status text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare previous text; country_code text; event_number bigint; milestone_name text;
begin
  perform private.shipping_require_test();
  perform 1 from private.shipping_shipments where order_id=p_order for update;
  if not found then raise exception 'Shipment unavailable' using errcode='P0001'; end if;
  select e.status into previous from private.shipping_events e where e.order_id=p_order
    order by e.id desc limit 1;
  select t.country into country_code from private.shipping_test_orders t join public.orders o on o.id=t.order_id where t.order_id=p_order and o.status::text in ('paid','processing','fulfilled');
  if country_code is null then raise exception 'Order not eligible for shipment update' using errcode='P0001'; end if;
  if previous is null or not (
    (previous='booked' and p_status in ('collected','exception')) or
    (previous='collected' and p_status in ('in_transit','exception')) or
    (previous='in_transit' and (p_status='exception' or (country_code='GH' and p_status='out_for_delivery') or (country_code<>'GH' and p_status='arrived_destination'))) or
    (previous='arrived_destination' and p_status in ('out_for_delivery','exception')) or
    (previous='out_for_delivery' and p_status in ('delivered','exception')) or
    (previous='exception' and (p_status in ('collected','in_transit') or (country_code<>'GH' and p_status='arrived_destination') or (p_status='out_for_delivery' and (country_code='GH' or exists(select 1 from private.shipping_events e where e.order_id=p_order and e.status='arrived_destination')))))
  ) then raise exception 'Invalid shipment transition' using errcode='P0001'; end if;
  insert into private.shipping_events(order_id,status,actor_subject) values(p_order,p_status,p_actor) returning id into event_number;
  milestone_name := case when p_status='collected' then 'shipped' when p_status in ('arrived_destination','out_for_delivery','delivered') then p_status else null end;
  if milestone_name is not null then
    insert into private.shipping_notification_outbox(order_id,milestone,event_id,recipient_email)
      select p_order,milestone_name,event_number,t.recipient_email from private.shipping_test_orders t where t.order_id=p_order
      on conflict(order_id,milestone) do nothing;
  end if;
  insert into private.shipping_audit(actor_subject,action,target) values(p_actor,'event_recorded',p_order::text);
end $$;
revoke all on function private.shipping_add_event_test(text,uuid,text) from public,anon,authenticated,service_role;
grant execute on function private.shipping_add_event_test(text,uuid,text) to fynnest_shipping_admin;

create function private.shipping_tracking_projection_test(p_order uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  return (select jsonb_build_object('orderId',s.order_id,'providerName',s.provider_name,'carrier',s.carrier,
    'trackingReference',s.tracking_reference,'source','manual_test',
    'events',coalesce((select jsonb_agg(jsonb_build_object('status',e.status,'recordedAt',e.recorded_at)
      order by e.id) from private.shipping_events e where e.order_id=s.order_id),'[]'::jsonb))
    from private.shipping_shipments s where s.order_id=p_order);
end $$;
revoke all on function private.shipping_tracking_projection_test(uuid) from public,anon,authenticated,service_role;
grant execute on function private.shipping_tracking_projection_test(uuid) to fynnest_shipping_admin;
create function private.shipping_customer_tracking_test(p_subject text,p_order uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  if not exists(select 1 from private.shipping_test_orders t join public.orders o on o.id=t.order_id
    where t.order_id=p_order and o.clerk_user_id=p_subject) then return null; end if;
  return private.shipping_tracking_projection_test(p_order);
end $$;
revoke all on function private.shipping_customer_tracking_test(text,uuid) from public,anon,authenticated,service_role;
grant execute on function private.shipping_customer_tracking_test(text,uuid) to fynnest_shipping_reader;
),
  country text not null check(country ~ '^[A-Z]{2}
create table private.shipping_shipments (
  order_id uuid primary key references private.shipping_test_orders(order_id),
  provider_id uuid not null references private.shipping_providers(id),
  provider_name text not null,
  carrier text not null check(carrier in ('custom','dhl','fedex')),
  tracking_reference text not null check(tracking_reference ~ '^[A-Za-z0-9-]{1,100}$'),
  assigned_at timestamptz not null default now()
);
create table private.shipping_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references private.shipping_shipments(order_id),
  status text not null check(status in ('booked','collected','in_transit','out_for_delivery','delivered','exception')),
  recorded_at timestamptz not null default now(),
  actor_subject text not null check(length(actor_subject) between 1 and 255)
);
create index shipping_events_order_idx on private.shipping_events(order_id,recorded_at desc,id);
create table private.shipping_audit (
  id uuid primary key default gen_random_uuid(),
  actor_subject text not null check(length(actor_subject) between 1 and 255),
  action text not null check(action in ('provider_saved','rate_saved','shipment_assigned','event_recorded')),
  target text not null,
  recorded_at timestamptz not null default now()
);
alter table private.shipping_test_gate enable row level security;
alter table private.shipping_providers enable row level security;
alter table private.shipping_rates enable row level security;
alter table private.shipping_test_orders enable row level security;
alter table private.shipping_shipments enable row level security;
alter table private.shipping_events enable row level security;
alter table private.shipping_audit enable row level security;
revoke all on private.shipping_test_gate,private.shipping_providers,private.shipping_rates,private.shipping_test_orders,private.shipping_shipments,private.shipping_events,private.shipping_audit from public,anon,authenticated,service_role;
do $$ begin
  if not exists(select 1 from pg_roles where rolname='fynnest_shipping_admin') then
    create role fynnest_shipping_admin nologin nosuperuser nobypassrls nocreaterole nocreatedb noreplication;
  end if;
  if not exists(select 1 from pg_roles where rolname='fynnest_shipping_reader') then
    create role fynnest_shipping_reader nologin nosuperuser nobypassrls nocreaterole nocreatedb noreplication;
  end if;
end $$;
grant usage on schema private to fynnest_shipping_admin,fynnest_shipping_reader;
create function private.shipping_require_test() returns void language plpgsql
security definer set search_path=pg_catalog as $$
begin
  if not exists(select 1 from private.shipping_test_gate where singleton and enabled) then
    raise exception 'Shipping test unavailable' using errcode='P0001';
  end if;
end $$;
revoke all on function private.shipping_require_test() from public,anon,authenticated,service_role;

create function private.shipping_options_test(p_country text,p_region text)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  return coalesce((
    select jsonb_agg(jsonb_build_object('providerId',p.id,'providerName',p.name,
      'country',r.country,'region',r.region,'feeMinor',r.fee_minor,'currency',r.currency)
      order by r.fee_minor,p.name,p.id)
    from private.shipping_rates r join private.shipping_providers p on p.id=r.provider_id
    where p.active and r.active and r.country=upper(btrim(p_country))
      and r.region=btrim(p_region)
      and (p.scope='both' or (p.scope='local' and r.country='GH') or (p.scope='international' and r.country<>'GH'))
  ),'[]'::jsonb);
end $$;
revoke all on function private.shipping_options_test(text,text) from public,anon,authenticated,service_role;
grant execute on function private.shipping_options_test(text,text) to fynnest_shipping_reader;
create function private.shipping_quote_test(p_country text,p_region text,p_provider uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare quote jsonb;
begin
  select j into quote from jsonb_array_elements(private.shipping_options_test(p_country,p_region)) j
    where (j->>'providerId')::uuid=p_provider;
  if quote is null then raise exception 'Shipping rate unavailable' using errcode='P0001'; end if;
  return quote;
end $$;
revoke all on function private.shipping_quote_test(text,text,uuid) from public,anon,authenticated,service_role;

create function private.shipping_admin_list_test() returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  return jsonb_build_object(
    'providers',coalesce((select jsonb_agg(to_jsonb(p) order by p.name,p.id) from private.shipping_providers p),'[]'::jsonb),
    'rates',coalesce((select jsonb_agg(to_jsonb(r) order by r.country,r.region,r.provider_id) from private.shipping_rates r),'[]'::jsonb),
    'orders',coalesce((select jsonb_agg(jsonb_build_object('orderId',o.order_id,'shipment',to_jsonb(s)) order by o.order_id)
      from private.shipping_test_orders o left join private.shipping_shipments s using(order_id)),'[]'::jsonb));
end $$;
revoke all on function private.shipping_admin_list_test() from public,anon,authenticated,service_role;
grant execute on function private.shipping_admin_list_test() to fynnest_shipping_admin;

create function private.shipping_save_provider_test(p_actor text,p_id uuid,p_name text,p_scope text,p_capability text,p_carrier text,p_active boolean)
returns uuid language plpgsql security definer set search_path=pg_catalog as $$
declare v_id uuid;
begin
  perform private.shipping_require_test();
  if p_id is null then
    insert into private.shipping_providers(name,scope,capability,carrier,active)
    values(btrim(p_name),p_scope,p_capability,p_carrier,p_active) returning id into v_id;
  else
    update private.shipping_providers set name=btrim(p_name),scope=p_scope,capability=p_capability,
      carrier=p_carrier,active=p_active,updated_at=now() where id=p_id returning id into v_id;
  end if;
  if v_id is null then raise exception 'Unknown provider' using errcode='P0001'; end if;
  insert into private.shipping_audit(actor_subject,action,target) values(p_actor,'provider_saved',v_id::text);
  return v_id;
end $$;
revoke all on function private.shipping_save_provider_test(text,uuid,text,text,text,text,boolean) from public,anon,authenticated,service_role;
grant execute on function private.shipping_save_provider_test(text,uuid,text,text,text,text,boolean) to fynnest_shipping_admin;

create function private.shipping_save_rate_test(p_actor text,p_provider uuid,p_country text,p_region text,p_fee integer,p_active boolean)
returns void language plpgsql security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  if not exists(select 1 from private.shipping_providers where id=p_provider and
    (scope='both' or (scope='local' and upper(btrim(p_country))='GH') or (scope='international' and upper(btrim(p_country))<>'GH'))) then
    raise exception 'Provider does not serve this destination' using errcode='P0001';
  end if;
  insert into private.shipping_rates(provider_id,country,region,fee_minor,active)
  values(p_provider,upper(btrim(p_country)),btrim(p_region),p_fee,p_active)
  on conflict(provider_id,country,region) do update set fee_minor=excluded.fee_minor,active=excluded.active,updated_at=now();
  insert into private.shipping_audit(actor_subject,action,target) values(p_actor,'rate_saved',p_provider::text);
end $$;
revoke all on function private.shipping_save_rate_test(text,uuid,text,text,integer,boolean) from public,anon,authenticated,service_role;
grant execute on function private.shipping_save_rate_test(text,uuid,text,text,integer,boolean) to fynnest_shipping_admin;

create function private.shipping_assign_test(p_actor text,p_order uuid,p_provider uuid,p_reference text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  insert into private.shipping_shipments(order_id,provider_id,provider_name,carrier,tracking_reference)
    select p_order,p.id,p.name,p.carrier,p_reference
    from private.shipping_providers p where p.id=p_provider and p.active and
      exists(select 1 from private.shipping_test_orders t where t.order_id=p_order);
  if not found then raise exception 'Shipment unavailable' using errcode='P0001'; end if;
  insert into private.shipping_events(order_id,status,actor_subject) values(p_order,'booked',p_actor);
  insert into private.shipping_audit(actor_subject,action,target) values(p_actor,'shipment_assigned',p_order::text);
end $$;
revoke all on function private.shipping_assign_test(text,uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function private.shipping_assign_test(text,uuid,uuid,text) to fynnest_shipping_admin;

create function private.shipping_add_event_test(p_actor text,p_order uuid,p_status text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare previous text;
begin
  perform private.shipping_require_test();
  perform 1 from private.shipping_shipments where order_id=p_order for update;
  if not found then raise exception 'Shipment unavailable' using errcode='P0001'; end if;
  select e.status into previous from private.shipping_events e where e.order_id=p_order
    order by e.recorded_at desc,e.id desc limit 1;
  if previous is null or not (
    (previous='booked' and p_status in ('collected','exception')) or
    (previous='collected' and p_status in ('in_transit','exception')) or
    (previous='in_transit' and p_status in ('out_for_delivery','exception')) or
    (previous='out_for_delivery' and p_status in ('delivered','exception')) or
    (previous='exception' and p_status in ('collected','in_transit','out_for_delivery'))
  ) then raise exception 'Invalid shipment transition' using errcode='P0001'; end if;
  insert into private.shipping_events(order_id,status,actor_subject) values(p_order,p_status,p_actor);
  insert into private.shipping_audit(actor_subject,action,target) values(p_actor,'event_recorded',p_order::text);
end $$;
revoke all on function private.shipping_add_event_test(text,uuid,text) from public,anon,authenticated,service_role;
grant execute on function private.shipping_add_event_test(text,uuid,text) to fynnest_shipping_admin;

create function private.shipping_tracking_projection_test(p_order uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  return (select jsonb_build_object('orderId',s.order_id,'providerName',s.provider_name,'carrier',s.carrier,
    'trackingReference',s.tracking_reference,'source','manual_test',
    'events',coalesce((select jsonb_agg(jsonb_build_object('status',e.status,'recordedAt',e.recorded_at)
      order by e.recorded_at,e.id) from private.shipping_events e where e.order_id=s.order_id),'[]'::jsonb))
    from private.shipping_shipments s where s.order_id=p_order);
end $$;
revoke all on function private.shipping_tracking_projection_test(uuid) from public,anon,authenticated,service_role;
grant execute on function private.shipping_tracking_projection_test(uuid) to fynnest_shipping_admin;
create function private.shipping_customer_tracking_test(p_subject text,p_order uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  if not exists(select 1 from private.shipping_test_orders t join public.orders o on o.id=t.order_id
    where t.order_id=p_order and o.clerk_user_id=p_subject) then return null; end if;
  return private.shipping_tracking_projection_test(p_order);
end $$;
revoke all on function private.shipping_customer_tracking_test(text,uuid) from public,anon,authenticated,service_role;
grant execute on function private.shipping_customer_tracking_test(text,uuid) to fynnest_shipping_reader;
)
);
create table private.shipping_shipments (
  order_id uuid primary key references private.shipping_test_orders(order_id),
  provider_id uuid not null references private.shipping_providers(id),
  provider_name text not null,
  carrier text not null check(carrier in ('custom','dhl','fedex')),
  tracking_reference text not null check(tracking_reference ~ '^[A-Za-z0-9-]{1,100}$'),
  assigned_at timestamptz not null default now()
);
create table private.shipping_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references private.shipping_shipments(order_id),
  status text not null check(status in ('booked','collected','in_transit','out_for_delivery','delivered','exception')),
  recorded_at timestamptz not null default now(),
  actor_subject text not null check(length(actor_subject) between 1 and 255)
);
create index shipping_events_order_idx on private.shipping_events(order_id,recorded_at desc,id);
create table private.shipping_audit (
  id uuid primary key default gen_random_uuid(),
  actor_subject text not null check(length(actor_subject) between 1 and 255),
  action text not null check(action in ('provider_saved','rate_saved','shipment_assigned','event_recorded')),
  target text not null,
  recorded_at timestamptz not null default now()
);
alter table private.shipping_test_gate enable row level security;
alter table private.shipping_providers enable row level security;
alter table private.shipping_rates enable row level security;
alter table private.shipping_test_orders enable row level security;
alter table private.shipping_shipments enable row level security;
alter table private.shipping_events enable row level security;
alter table private.shipping_audit enable row level security;
revoke all on private.shipping_test_gate,private.shipping_providers,private.shipping_rates,private.shipping_test_orders,private.shipping_shipments,private.shipping_events,private.shipping_audit from public,anon,authenticated,service_role;
do $$ begin
  if not exists(select 1 from pg_roles where rolname='fynnest_shipping_admin') then
    create role fynnest_shipping_admin nologin nosuperuser nobypassrls nocreaterole nocreatedb noreplication;
  end if;
  if not exists(select 1 from pg_roles where rolname='fynnest_shipping_reader') then
    create role fynnest_shipping_reader nologin nosuperuser nobypassrls nocreaterole nocreatedb noreplication;
  end if;
end $$;
grant usage on schema private to fynnest_shipping_admin,fynnest_shipping_reader;
create function private.shipping_require_test() returns void language plpgsql
security definer set search_path=pg_catalog as $$
begin
  if not exists(select 1 from private.shipping_test_gate where singleton and enabled) then
    raise exception 'Shipping test unavailable' using errcode='P0001';
  end if;
end $$;
revoke all on function private.shipping_require_test() from public,anon,authenticated,service_role;

create function private.shipping_options_test(p_country text,p_region text)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  return coalesce((
    select jsonb_agg(jsonb_build_object('providerId',p.id,'providerName',p.name,
      'country',r.country,'region',r.region,'feeMinor',r.fee_minor,'currency',r.currency)
      order by r.fee_minor,p.name,p.id)
    from private.shipping_rates r join private.shipping_providers p on p.id=r.provider_id
    where p.active and r.active and r.country=upper(btrim(p_country))
      and r.region=btrim(p_region)
      and (p.scope='both' or (p.scope='local' and r.country='GH') or (p.scope='international' and r.country<>'GH'))
  ),'[]'::jsonb);
end $$;
revoke all on function private.shipping_options_test(text,text) from public,anon,authenticated,service_role;
grant execute on function private.shipping_options_test(text,text) to fynnest_shipping_reader;
create function private.shipping_quote_test(p_country text,p_region text,p_provider uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare quote jsonb;
begin
  select j into quote from jsonb_array_elements(private.shipping_options_test(p_country,p_region)) j
    where (j->>'providerId')::uuid=p_provider;
  if quote is null then raise exception 'Shipping rate unavailable' using errcode='P0001'; end if;
  return quote;
end $$;
revoke all on function private.shipping_quote_test(text,text,uuid) from public,anon,authenticated,service_role;

create function private.shipping_admin_list_test() returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  return jsonb_build_object(
    'providers',coalesce((select jsonb_agg(to_jsonb(p) order by p.name,p.id) from private.shipping_providers p),'[]'::jsonb),
    'rates',coalesce((select jsonb_agg(to_jsonb(r) order by r.country,r.region,r.provider_id) from private.shipping_rates r),'[]'::jsonb),
    'orders',coalesce((select jsonb_agg(jsonb_build_object('orderId',o.order_id,'shipment',to_jsonb(s)) order by o.order_id)
      from private.shipping_test_orders o left join private.shipping_shipments s using(order_id)),'[]'::jsonb));
end $$;
revoke all on function private.shipping_admin_list_test() from public,anon,authenticated,service_role;
grant execute on function private.shipping_admin_list_test() to fynnest_shipping_admin;

create function private.shipping_save_provider_test(p_actor text,p_id uuid,p_name text,p_scope text,p_capability text,p_carrier text,p_active boolean)
returns uuid language plpgsql security definer set search_path=pg_catalog as $$
declare v_id uuid;
begin
  perform private.shipping_require_test();
  if p_id is null then
    insert into private.shipping_providers(name,scope,capability,carrier,active)
    values(btrim(p_name),p_scope,p_capability,p_carrier,p_active) returning id into v_id;
  else
    update private.shipping_providers set name=btrim(p_name),scope=p_scope,capability=p_capability,
      carrier=p_carrier,active=p_active,updated_at=now() where id=p_id returning id into v_id;
  end if;
  if v_id is null then raise exception 'Unknown provider' using errcode='P0001'; end if;
  insert into private.shipping_audit(actor_subject,action,target) values(p_actor,'provider_saved',v_id::text);
  return v_id;
end $$;
revoke all on function private.shipping_save_provider_test(text,uuid,text,text,text,text,boolean) from public,anon,authenticated,service_role;
grant execute on function private.shipping_save_provider_test(text,uuid,text,text,text,text,boolean) to fynnest_shipping_admin;

create function private.shipping_save_rate_test(p_actor text,p_provider uuid,p_country text,p_region text,p_fee integer,p_active boolean)
returns void language plpgsql security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  if not exists(select 1 from private.shipping_providers where id=p_provider and
    (scope='both' or (scope='local' and upper(btrim(p_country))='GH') or (scope='international' and upper(btrim(p_country))<>'GH'))) then
    raise exception 'Provider does not serve this destination' using errcode='P0001';
  end if;
  insert into private.shipping_rates(provider_id,country,region,fee_minor,active)
  values(p_provider,upper(btrim(p_country)),btrim(p_region),p_fee,p_active)
  on conflict(provider_id,country,region) do update set fee_minor=excluded.fee_minor,active=excluded.active,updated_at=now();
  insert into private.shipping_audit(actor_subject,action,target) values(p_actor,'rate_saved',p_provider::text);
end $$;
revoke all on function private.shipping_save_rate_test(text,uuid,text,text,integer,boolean) from public,anon,authenticated,service_role;
grant execute on function private.shipping_save_rate_test(text,uuid,text,text,integer,boolean) to fynnest_shipping_admin;

create function private.shipping_assign_test(p_actor text,p_order uuid,p_provider uuid,p_reference text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  insert into private.shipping_shipments(order_id,provider_id,provider_name,carrier,tracking_reference)
    select p_order,p.id,p.name,p.carrier,p_reference
    from private.shipping_providers p where p.id=p_provider and p.active and
      exists(select 1 from private.shipping_test_orders t where t.order_id=p_order);
  if not found then raise exception 'Shipment unavailable' using errcode='P0001'; end if;
  insert into private.shipping_events(order_id,status,actor_subject) values(p_order,'booked',p_actor);
  insert into private.shipping_audit(actor_subject,action,target) values(p_actor,'shipment_assigned',p_order::text);
end $$;
revoke all on function private.shipping_assign_test(text,uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function private.shipping_assign_test(text,uuid,uuid,text) to fynnest_shipping_admin;

create function private.shipping_add_event_test(p_actor text,p_order uuid,p_status text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare previous text;
begin
  perform private.shipping_require_test();
  perform 1 from private.shipping_shipments where order_id=p_order for update;
  if not found then raise exception 'Shipment unavailable' using errcode='P0001'; end if;
  select e.status into previous from private.shipping_events e where e.order_id=p_order
    order by e.recorded_at desc,e.id desc limit 1;
  if previous is null or not (
    (previous='booked' and p_status in ('collected','exception')) or
    (previous='collected' and p_status in ('in_transit','exception')) or
    (previous='in_transit' and p_status in ('out_for_delivery','exception')) or
    (previous='out_for_delivery' and p_status in ('delivered','exception')) or
    (previous='exception' and p_status in ('collected','in_transit','out_for_delivery'))
  ) then raise exception 'Invalid shipment transition' using errcode='P0001'; end if;
  insert into private.shipping_events(order_id,status,actor_subject) values(p_order,p_status,p_actor);
  insert into private.shipping_audit(actor_subject,action,target) values(p_actor,'event_recorded',p_order::text);
end $$;
revoke all on function private.shipping_add_event_test(text,uuid,text) from public,anon,authenticated,service_role;
grant execute on function private.shipping_add_event_test(text,uuid,text) to fynnest_shipping_admin;

create function private.shipping_tracking_projection_test(p_order uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  return (select jsonb_build_object('orderId',s.order_id,'providerName',s.provider_name,'carrier',s.carrier,
    'trackingReference',s.tracking_reference,'source','manual_test',
    'events',coalesce((select jsonb_agg(jsonb_build_object('status',e.status,'recordedAt',e.recorded_at)
      order by e.recorded_at,e.id) from private.shipping_events e where e.order_id=s.order_id),'[]'::jsonb))
    from private.shipping_shipments s where s.order_id=p_order);
end $$;
revoke all on function private.shipping_tracking_projection_test(uuid) from public,anon,authenticated,service_role;
grant execute on function private.shipping_tracking_projection_test(uuid) to fynnest_shipping_admin;
create function private.shipping_customer_tracking_test(p_subject text,p_order uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
begin
  perform private.shipping_require_test();
  if not exists(select 1 from private.shipping_test_orders t join public.orders o on o.id=t.order_id
    where t.order_id=p_order and o.clerk_user_id=p_subject) then return null; end if;
  return private.shipping_tracking_projection_test(p_order);
end $$;
revoke all on function private.shipping_customer_tracking_test(text,uuid) from public,anon,authenticated,service_role;
grant execute on function private.shipping_customer_tracking_test(text,uuid) to fynnest_shipping_reader;

-- Test sink is a durable atomic acknowledgement, not an email provider.
-- Running this twice returns zero on the second drain; no network connection.
create function private.shipping_mock_drain_test() returns integer language plpgsql security definer set search_path=pg_catalog as $$
declare processed integer;
begin
  perform private.shipping_require_test();
  update private.shipping_notification_outbox set mock_delivered_at=clock_timestamp()
    where mock_delivered_at is null;
  get diagnostics processed=row_count;
  return processed;
end $$;
revoke all on function private.shipping_mock_drain_test() from public,anon,authenticated,service_role,fynnest_shipping_admin,fynnest_shipping_reader;
