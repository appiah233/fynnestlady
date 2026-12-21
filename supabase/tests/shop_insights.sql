begin;

create role insights_fixture_reader login inherit;
create role insights_fixture_writer login inherit;
grant fynnest_insights_reader to insights_fixture_reader;
grant fynnest_insights_writer to insights_fixture_writer;

set local role insights_fixture_writer;
do $$
declare seq bigint := floor(extract(epoch from now()) * 1000);
begin
  if not shop_insights.is_scoped('fynnest_insights_writer') then raise exception 'unexpected writer scope'; end if;
  if has_function_privilege('shop_insights.traffic_summary()', 'execute') then raise exception 'writer sees summaries'; end if;
  perform shop_insights.record_browser('47db0b2a-ec81-4e9e-b9a0-11743ccbeb44', 'social', 'GH', true, seq);
  perform shop_insights.record_browser('47db0b2a-ec81-4e9e-b9a0-11743ccbeb44', 'direct', 'US', false, seq-20);
end $$;
reset role;

set local role insights_fixture_reader;
do $$
declare summary jsonb := shop_insights.traffic_summary();
begin
  if not shop_insights.is_scoped('fynnest_insights_reader') then raise exception 'unexpected reader scope'; end if;
  if has_function_privilege('shop_insights.forget_browser(uuid)', 'execute') then raise exception 'reader can write'; end if;
  if summary != '{"visitors":1,"activeCarts":1,"sources":[{"label":"social","visits":1}],"countries":[{"label":"GH","visits":1}]}'::jsonb then
    raise exception 'snapshot did not deduplicate, keep first attribution or reject stale cart: %', summary;
  end if;
end $$;
reset role;

set local role insights_fixture_writer;
do $$
declare seq bigint := floor(extract(epoch from now()) * 1000) + 10;
begin
  perform shop_insights.record_browser('47db0b2a-ec81-4e9e-b9a0-11743ccbeb44', 'direct', 'US', false, seq);
end $$;
reset role;
do $$ begin
  if (shop_insights.traffic_summary()->>'activeCarts')::int != 0 then raise exception 'clearing cart did not update'; end if;
end $$;
set local role insights_fixture_writer;
do $$
declare seq bigint := floor(extract(epoch from now()) * 1000) + 20;
begin
  perform shop_insights.forget_browser('47db0b2a-ec81-4e9e-b9a0-11743ccbeb44');
  perform shop_insights.record_browser('47db0b2a-ec81-4e9e-b9a0-11743ccbeb44', 'direct', 'GH', true, seq);
end $$;
reset role;
do $$ begin
  if exists (select 1 from shop_insights.browsers) then raise exception 'withdrawn visitor recreated by retry'; end if;
  if has_schema_privilege('anon','shop_insights','usage') or has_schema_privilege('authenticated','shop_insights','usage') then raise exception 'browser role has analytics access'; end if;
end $$;

insert into shop_insights.browsers(id,source,country,has_cart,observed_at,last_seen)
values ('57db0b2a-ec81-4e9e-b9a0-11743ccbeb45','direct','ZZ',true,1,now()-interval '8 days');
select shop_insights.purge_expired();
do $$ begin
  if exists (select 1 from shop_insights.browsers) then raise exception 'policy did not purge old browser rows'; end if;
end $$;

insert into auth.users(id) values('43f49286-5c29-42d7-98df-cb50d0c63fb5');
insert into public.orders(id,customer_id,public_reference,status,subtotal_minor,delivery_address) values
('14e5af3a-1df3-40e4-bd71-a7e2e8f01ec1','43f49286-5c29-42d7-98df-cb50d0c63fb5','insights-paid','paid',550,'{}'),
('24e5af3a-1df3-40e4-bd71-a7e2e8f01ec2','43f49286-5c29-42d7-98df-cb50d0c63fb5','insights-mismatch','paid',900,'{}'),
('34e5af3a-1df3-40e4-bd71-a7e2e8f01ec3','43f49286-5c29-42d7-98df-cb50d0c63fb5','insights-pending','pending_payment',950,'{}');
insert into public.payments(id,order_id,provider,provider_reference,status,amount_minor) values
('a4e5af3a-1df3-40e4-bd71-a7e2e8f01ec1','14e5af3a-1df3-40e4-bd71-a7e2e8f01ec1','paystack','insights-payment','succeeded',550),
('b4e5af3a-1df3-40e4-bd71-a7e2e8f01ec2','24e5af3a-1df3-40e4-bd71-a7e2e8f01ec2','paystack','insights-small','succeeded',500),
('c4e5af3a-1df3-40e4-bd71-a7e2e8f01ec3','34e5af3a-1df3-40e4-bd71-a7e2e8f01ec3','paystack','insights-pending-payment','pending',950);
insert into public.payment_events(payment_id,provider_event_key,verified_at,processed_at) values
('a4e5af3a-1df3-40e4-bd71-a7e2e8f01ec1','insights-paid-first',now()-interval '3 hours',now()),
('a4e5af3a-1df3-40e4-bd71-a7e2e8f01ec1','insights-paid-retry',now(),now()),
('b4e5af3a-1df3-40e4-bd71-a7e2e8f01ec2','insights-mismatch-event',now(),now());
set local role insights_fixture_reader;
do $$ begin
  if shop_insights.sales_summary() != '{"orders":1,"grossMinor":550}'::jsonb then raise exception 'non-settled payment counted or settled payment duplicated'; end if;
end $$;
reset role;

rollback;
