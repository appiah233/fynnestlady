-- Disposable database only. All synthetic records and activation rolled back.
begin;
do $$ begin
  begin
    perform private.shipping_quote_test('GH','Greater Accra','90000000-0000-4000-8000-000000000001');
    raise exception 'unexpected quote success';
  exception when raise_exception then
    if sqlerrm <> 'Shipping test unavailable' then raise; end if;
  end;
  if has_function_privilege('authenticated','private.shipping_customer_tracking_test(text,uuid)','execute') then raise exception 'browser tracking execution leaked'; end if;
  if has_function_privilege('anon','private.shipping_options_test(text,text)','execute') then raise exception 'browser shipping options execution leaked'; end if;
  if has_function_privilege('fynnest_shipping_reader','private.shipping_admin_list_test()','execute') then raise exception 'reader could read admin records'; end if;
  if has_function_privilege('fynnest_shipping_reader','private.shipping_save_provider_test(text,uuid,text,text,text,text,boolean)','execute') then raise exception 'reader could write providers'; end if;
  if has_table_privilege('fynnest_shipping_admin','private.shipping_test_orders','SELECT,INSERT,UPDATE,DELETE') then raise exception 'admin can read recipient/alter test order boundary'; end if;
  if has_table_privilege('fynnest_shipping_reader','private.shipping_notification_outbox','SELECT,INSERT,UPDATE,DELETE') then raise exception 'reader can inspect notifications'; end if;
end $$;
insert into private.shipping_test_gate(singleton,enabled) values(true,true);
insert into public.orders(id,clerk_user_id,public_reference,status,subtotal_minor,delivery_address)
values ('91000000-0000-4000-8000-000000000001','user_shipping_fixture','SHP-FIX-1','paid',1000,'{}'),
       ('91000000-0000-4000-8000-000000000002','user_shipping_other','SHP-FIX-2','paid',1000,'{}'),
       ('91000000-0000-4000-8000-000000000003','user_shipping_fixture','SHP-FIX-3','pending_payment',1000,'{}'),
       ('91000000-0000-4000-8000-000000000004','user_shipping_fixture','SHP-FIX-4','paid',1000,'{}');
insert into private.shipping_test_orders(order_id,recipient_email,country)
values ('91000000-0000-4000-8000-000000000001','fixture@example.invalid','GB'),
       ('91000000-0000-4000-8000-000000000002','other@example.invalid','GH'),
       ('91000000-0000-4000-8000-000000000003','fixture@example.invalid','GH');
insert into private.shipping_providers(id,name,active,scope,capability,carrier) values
('90000000-0000-4000-8000-000000000001','Fixture Local',true,'local','manual','custom'),
('90000000-0000-4000-8000-000000000002','Fixture International',true,'international','carrier_live_pending','dhl'),
('90000000-0000-4000-8000-000000000003','Disabled',false,'both','manual','custom');
set local role fynnest_shipping_admin;
select private.shipping_save_rate_test('admin_fixture','90000000-0000-4000-8000-000000000001','GH','Greater Accra',2500,true);
select private.shipping_save_rate_test('admin_fixture','90000000-0000-4000-8000-000000000002','GB','London',12000,true);
select private.shipping_save_rate_test('admin_fixture','90000000-0000-4000-8000-000000000003','GH','Greater Accra',0,true);
do $$ begin
  begin
    perform private.shipping_save_rate_test('admin_fixture','90000000-0000-4000-8000-000000000001','GB','London',2500,true);
    raise exception 'unserved destination accepted';
  exception when raise_exception then
    if sqlerrm <> 'Provider does not serve this destination' then raise; end if;
  end;
  begin
    perform private.shipping_assign_test('admin_fixture','91000000-0000-4000-8000-000000000003','90000000-0000-4000-8000-000000000001','UNPAID');
    raise exception 'unpaid order assigned';
  exception when raise_exception then
    if sqlerrm <> 'Shipment unavailable' then raise; end if;
  end;
  begin
    perform private.shipping_assign_test('admin_fixture','91000000-0000-4000-8000-000000000004','90000000-0000-4000-8000-000000000001','UNREGISTERED');
    raise exception 'non-test order assigned';
  exception when raise_exception then
    if sqlerrm <> 'Shipment unavailable' then raise; end if;
  end;
end $$;
select private.shipping_assign_test('admin_fixture','91000000-0000-4000-8000-000000000001','90000000-0000-4000-8000-000000000002','TEST-INT');
select private.shipping_assign_test('admin_fixture','91000000-0000-4000-8000-000000000002','90000000-0000-4000-8000-000000000001','TEST-LOCAL');
select private.shipping_add_event_test('admin_fixture','91000000-0000-4000-8000-000000000001','collected');
select private.shipping_add_event_test('admin_fixture','91000000-0000-4000-8000-000000000001','exception');
select private.shipping_add_event_test('admin_fixture','91000000-0000-4000-8000-000000000001','collected');
select private.shipping_add_event_test('admin_fixture','91000000-0000-4000-8000-000000000001','in_transit');
select private.shipping_add_event_test('admin_fixture','91000000-0000-4000-8000-000000000002','collected');
select private.shipping_add_event_test('admin_fixture','91000000-0000-4000-8000-000000000002','in_transit');
do $$ begin
  begin
    perform private.shipping_add_event_test('admin_fixture','91000000-0000-4000-8000-000000000002','arrived_destination');
    raise exception 'local shipment created international milestone';
  exception when raise_exception then if sqlerrm <> 'Invalid shipment transition' then raise; end if;
  end;
  begin
    perform private.shipping_add_event_test('admin_fixture','91000000-0000-4000-8000-000000000001','out_for_delivery');
    raise exception 'international shipment skipped arrival';
  exception when raise_exception then if sqlerrm <> 'Invalid shipment transition' then raise; end if;
  end;
end $$;
select private.shipping_add_event_test('admin_fixture','91000000-0000-4000-8000-000000000001','arrived_destination');
select private.shipping_add_event_test('admin_fixture','91000000-0000-4000-8000-000000000001','out_for_delivery');
select private.shipping_add_event_test('admin_fixture','91000000-0000-4000-8000-000000000001','delivered');
select private.shipping_add_event_test('admin_fixture','91000000-0000-4000-8000-000000000002','out_for_delivery');
select private.shipping_add_event_test('admin_fixture','91000000-0000-4000-8000-000000000002','delivered');
reset role;
set local role fynnest_shipping_reader;
do $$ declare options jsonb; t jsonb; begin
  options := private.shipping_options_test('GH','Greater Accra');
  if jsonb_array_length(options)<>1 or (options->0->>'feeMinor')::integer<>2500 then raise exception 'active quote selection invalid'; end if;
  if private.shipping_options_test('GH','Ashanti')<>'[]'::jsonb then raise exception 'missing region got fallback'; end if;
  if private.shipping_customer_tracking_test('user_shipping_other','91000000-0000-4000-8000-000000000001') is not null then raise exception 'customer tracking IDOR'; end if;
  t := private.shipping_customer_tracking_test('user_shipping_fixture','91000000-0000-4000-8000-000000000001');
  if t->>'source'<>'manual_test' or t->>'trackingReference'<>'TEST-INT' or jsonb_array_length(t->'events')<>8 then raise exception 'own timeline absent'; end if;
  if t::text like '%fixture@example.invalid%' or t::text like '%admin_fixture%' then raise exception 'private metadata leaked'; end if;
end $$;
reset role;
do $$ begin
  if (private.shipping_quote_test('GB','London','90000000-0000-4000-8000-000000000002')->>'feeMinor')::int<>12000 then raise exception 'authoritative quote failed'; end if;
  if (select count(*) from private.shipping_notification_outbox where order_id='91000000-0000-4000-8000-000000000001')<>4 then raise exception 'international notification dedupe failed'; end if;
  if (select count(*) from private.shipping_notification_outbox where order_id='91000000-0000-4000-8000-000000000002')<>3 then raise exception 'local milestones incorrect'; end if;
  if exists(select 1 from private.shipping_notification_outbox n join private.shipping_test_orders t using(order_id) where n.recipient_email<>t.recipient_email or n.source<>'manual_admin_test') then raise exception 'recipient or source mismatch'; end if;
  if private.shipping_mock_drain_test()<>7 or private.shipping_mock_drain_test()<>0 then raise exception 'mock drain not idempotent'; end if;
end $$;
rollback;
