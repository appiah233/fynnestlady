-- Run after all migrations in an isolated disposable database only.
begin;

do $$
begin
  if has_table_privilege('anon', 'public.products', 'INSERT,UPDATE,DELETE')
     or has_table_privilege('authenticated', 'public.product_variants', 'INSERT,UPDATE,DELETE')
     or has_schema_privilege('anon', 'private', 'USAGE')
     or has_table_privilege('authenticated', 'private.catalogue_images', 'SELECT')
     or has_table_privilege('fynnest_catalogue_writer', 'private.catalogue_activation', 'INSERT,UPDATE')
     or has_table_privilege('fynnest_catalogue_writer', 'public.products', 'DELETE')
     or has_table_privilege('fynnest_catalogue_writer', 'public.customer_messages', 'SELECT')
     or has_table_privilege('fynnest_catalogue_writer', 'public.payment_events', 'SELECT')
     or has_table_privilege('fynnest_catalogue_writer', 'public.inventory', 'UPDATE')
     or has_column_privilege('fynnest_catalogue_writer', 'public.product_variants', 'product_id', 'UPDATE')
     or has_column_privilege('fynnest_catalogue_writer', 'public.products', 'legacy_cart_id', 'UPDATE')
     or has_column_privilege('fynnest_catalogue_writer', 'public.product_variants', 'legacy_cart_id', 'INSERT')
     or has_table_privilege('fynnest_catalogue_writer', 'storage.objects', 'INSERT,UPDATE,DELETE')
     or has_table_privilege('authenticated', 'private.catalogue_images', 'SELECT')
     or has_table_privilege('authenticated', 'private.catalogue_media_admins', 'SELECT')
  then raise exception 'unexpected privilege in catalogue roles'; end if;
  if exists (select 1 from private.catalogue_activation)
  then raise exception 'catalogue was activated implicitly'; end if;
end
$$;

insert into private.catalogue_activation (storage_origin) values ('https://local-synthetic.invalid');

insert into public.products (id,slug,name,status)
values ('0584d071-cad0-41af-9a46-500326479e79','catalogue-draft-assertion','Draft fixture','draft');

set local role fynnest_catalogue_writer;
do $$
declare held uuid;
begin
  insert into public.products (slug,name,status,is_fixture)
  values ('catalogue-active-assertion','Active fixture','active',false)
  returning id into held;
  insert into public.product_variants (product_id,sku,name,price_minor,status)
  values (held,'FT-SQL-ASSERT','Test variant',1250,'active');
  update public.product_variants set status='archived' where product_id=held;
  update public.products set status='archived' where id=held;
  if (select status from public.products where id=held) <> 'archived'
  then raise exception 'archive did not persist'; end if;
  if (select count(*) from public.product_variants where product_id=held and status='archived') <> 1
  then raise exception 'archive did not preserve variant identity'; end if;
  update public.products set status='active' where slug='catalogue-draft-assertion';
  if found then raise exception 'draft activation was unexpectedly permitted'; end if;
end
$$;

reset role;
set local role anon;
do $$
begin
  if exists (select 1 from public.products where slug in ('catalogue-active-assertion','catalogue-draft-assertion'))
  then raise exception 'archived or draft product visible publicly'; end if;
end
$$;

reset role;
-- Simulate a legacy broad permissive policy; the scoped restrictive boundary
-- must still refuse noncatalogue operations for the catalogue bucket.
create policy legacy_fixture_broad_selection on storage.objects for select to anon, authenticated using (true);
create policy legacy_fixture_broad_upload on storage.objects for insert to authenticated with check (true);
insert into private.catalogue_media_admins values ('https://clerk-test.invalid','user_fixture_catalogue_admin');
insert into private.catalogue_images (id,object_key,creator_subject,content_type,byte_count,watermark_version)
values ('26a9ac88-46a3-46c6-83d9-02d2a8116367','products/26a9ac88-46a3-46c6-83d9-02d2a8116367',
        'user_fixture_catalogue_admin','image/png',128,1);
set local role fynnest_catalogue_writer;
do $$
begin
  begin
    update private.catalogue_images set state='ready' where id='26a9ac88-46a3-46c6-83d9-02d2a8116367';
    raise exception 'metadata confirmed without a Storage object';
  exception when insufficient_privilege then null;
  end;
end
$$;

set local role authenticated;
select set_config('test.storage.operation','object.upload',true);
select set_config('request.jwt.claims','{"sub":"user_fixture_catalogue_admin","iss":"https://wrong-issuer.invalid"}',true);
do $$
begin
  begin
    insert into storage.objects(bucket_id,name,owner_id)
    values ('catalogue-images','products/26a9ac88-46a3-46c6-83d9-02d2a8116367','user_fixture_catalogue_admin');
    raise exception 'wrong issuer unexpectedly uploaded';
  exception when insufficient_privilege then null;
  end;
end
$$;
select set_config('request.jwt.claims','{"sub":"user_fixture_catalogue_shopper","iss":"https://clerk-test.invalid"}',true);
do $$
begin
  begin
    insert into storage.objects(bucket_id,name,owner_id)
    values ('catalogue-images','products/26a9ac88-46a3-46c6-83d9-02d2a8116367','user_fixture_catalogue_shopper');
    raise exception 'shopper unexpectedly uploaded';
  exception when insufficient_privilege then null;
  end;
end
$$;
select set_config('request.jwt.claims','{"sub":"user_fixture_catalogue_admin","iss":"https://clerk-test.invalid"}',true);
insert into storage.objects(bucket_id,name,owner_id,metadata)
values ('catalogue-images','products/26a9ac88-46a3-46c6-83d9-02d2a8116367','user_fixture_catalogue_admin',
        '{"size":128,"mimetype":"image/png"}');
select set_config('test.storage.operation','object.get_authenticated',true);
do $$
begin
  if exists (select 1 from storage.objects where bucket_id='catalogue-images')
  then raise exception 'pending object was unexpectedly downloadable'; end if;
end
$$;

select set_config('test.storage.operation','object.get_authenticated_info',true);
do $$
begin
  if exists (select 1 from storage.objects where bucket_id='catalogue-images')
  then raise exception 'pending object info was unexpectedly readable'; end if;
end
$$;

set local role fynnest_catalogue_writer;
update private.catalogue_images set state='ready' where id='26a9ac88-46a3-46c6-83d9-02d2a8116367';
set local role authenticated;
do $$
begin
  if not exists (select 1 from storage.objects where bucket_id='catalogue-images')
  then raise exception 'verified admin unexpectedly unable to read object info'; end if;
end
$$;
select set_config('test.storage.operation','object.get_authenticated',true);
do $$
begin
  if not exists (select 1 from storage.objects where bucket_id='catalogue-images')
  then raise exception 'verified admin unexpectedly unable to download'; end if;
end
$$;
select set_config('test.storage.operation','object.get_authenticated_info',true);
select set_config('request.jwt.claims','{"sub":"user_fixture_catalogue_admin","iss":"https://wrong-issuer.invalid"}',true);
do $$
begin
  if exists (select 1 from storage.objects where bucket_id='catalogue-images')
  then raise exception 'wrong issuer unexpectedly read private object info'; end if;
end
$$;
select set_config('request.jwt.claims','{"sub":"user_fixture_catalogue_shopper","iss":"https://clerk-test.invalid"}',true);
do $$
begin
  if exists (select 1 from storage.objects where bucket_id='catalogue-images')
  then raise exception 'shopper unexpectedly read private object info'; end if;
end
$$;

set local role anon;
select set_config('request.jwt.claims','{}',true);
do $$
begin
  if exists (select 1 from storage.objects where bucket_id='catalogue-images')
  then raise exception 'ready but unattached object info unexpectedly public'; end if;
end
$$;

reset role;
-- Old assets must stay in the private scope even when ready. The trigger
-- independently stops a stale application attaching one to an active product.
insert into private.catalogue_images (id,object_key,creator_subject,content_type,byte_count,state)
values ('26a9ac88-46a3-46c6-83d9-02d2a8116368','products/26a9ac88-46a3-46c6-83d9-02d2a8116368',
        'user_fixture_catalogue_admin','image/png',128,'ready');
insert into storage.objects(bucket_id,name,owner_id,metadata)
values ('catalogue-images','products/26a9ac88-46a3-46c6-83d9-02d2a8116368','user_fixture_catalogue_admin',
        '{"size":128,"mimetype":"image/png"}');
do $$
begin
  begin
    insert into public.products(slug,name,status,image_url) values
      ('catalogue-old-photo','Legacy fixture','active','/media/catalogue/26a9ac88-46a3-46c6-83d9-02d2a8116368');
    raise exception 'legacy object unexpectedly publishable';
  exception when check_violation then null;
  end;
  begin
    insert into public.products(slug,name,status,image_url) values
      ('catalogue-external-photo','External fixture','active','https://example.invalid/raw.jpeg');
    raise exception 'external object unexpectedly publishable';
  exception when check_violation then null;
  end;
end
$$;
insert into public.products(slug,name,status,image_url) values
('catalogue-media-public-assertion','Public fixture','active','/media/catalogue/26a9ac88-46a3-46c6-83d9-02d2a8116367');
set local role anon;
do $$
begin
  if not exists (select 1 from storage.objects where bucket_id='catalogue-images')
  then raise exception 'listed media info unexpectedly private'; end if;
end
$$;
select set_config('test.storage.operation','object.get_authenticated',true);
do $$
begin
  if not exists (select 1 from storage.objects where bucket_id='catalogue-images')
  then raise exception 'listed media download unexpectedly private'; end if;
  if exists (select 1 from storage.objects where name='products/26a9ac88-46a3-46c6-83d9-02d2a8116368')
  then raise exception 'unmarked object unexpectedly public'; end if;
end
$$;
select set_config('test.storage.operation','object.sign',true);
do $$
begin
  if exists (select 1 from storage.objects where bucket_id='catalogue-images')
  then raise exception 'anonymous signed URL unexpectedly permitted'; end if;
end
$$;
select set_config('test.storage.operation','object.list',true);
do $$
begin
  if exists (select 1 from storage.objects where bucket_id='catalogue-images')
  then raise exception 'anon media enumeration unexpectedly enabled'; end if;
end
$$;

rollback;
