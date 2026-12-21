-- No content is inserted and no public write permission is granted by this migration.
alter table public.products add column subtitle text,
  add column legacy_cart_id text unique check (legacy_cart_id ~ '^prod-[a-z0-9-]+$');
alter table public.product_variants add column sort_order integer not null default 0
  check (sort_order >= 0),
  add column legacy_cart_id text unique check (legacy_cart_id ~ '^var-[a-z0-9-]+$');
create index catalogue_products_active_image_idx on public.products (image_url) where status = 'active';

create role fynnest_catalogue_writer nologin nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
grant usage on schema public, private to fynnest_catalogue_writer;

create table private.catalogue_activation (
  singleton boolean primary key default true check (singleton),
  storage_origin text not null check (length(storage_origin) between 8 and 255),
  approved_at timestamptz not null default now()
);
alter table private.catalogue_activation enable row level security;
revoke all on private.catalogue_activation from public, anon, authenticated;
grant select on private.catalogue_activation to fynnest_catalogue_writer;
create policy catalogue_activation_read on private.catalogue_activation for select
  to fynnest_catalogue_writer using (true);

-- Only metadata here. Object bytes are written by the Supabase Storage API.
create table private.catalogue_images (
  id uuid primary key,
  object_key text unique not null check (object_key = 'products/' || id::text),
  creator_subject text not null check (length(creator_subject) between 1 and 255),
  content_type text not null check (content_type in ('image/jpeg', 'image/png', 'image/webp')),
  byte_count integer not null check (byte_count between 1 and 4194304),
  state text not null default 'pending' check (state in ('pending', 'ready', 'retired')),
  created_at timestamptz not null default now()
);
alter table private.catalogue_images enable row level security;
revoke all on private.catalogue_images from public, anon, authenticated;
grant select, insert (id, object_key, creator_subject, content_type, byte_count),
  update (state) on private.catalogue_images to fynnest_catalogue_writer;
create policy catalogue_images_read on private.catalogue_images for select
  to fynnest_catalogue_writer using (true);
create policy catalogue_images_insert on private.catalogue_images for insert
  to fynnest_catalogue_writer with check (state = 'pending' and exists (select 1 from private.catalogue_activation));
create policy catalogue_images_confirm on private.catalogue_images for update
  to fynnest_catalogue_writer using (state = 'pending')
  with check (
    state = 'ready' and exists (select 1 from private.catalogue_activation)
    and exists (
      select 1 from storage.objects o where o.bucket_id='catalogue-images'
        and o.name=object_key and o.owner_id=creator_subject
        and o.metadata->>'size'=byte_count::text and o.metadata->>'mimetype'=content_type
    )
  );

-- Separate capability from customer-message membership. Provision only verified
-- Clerk subjects and bind the project's exact Clerk issuer (without trailing slash).
create table private.catalogue_media_admins (
  clerk_issuer text not null,
  clerk_subject text not null,
  primary key (clerk_issuer, clerk_subject)
);
alter table private.catalogue_media_admins enable row level security;
revoke all on private.catalogue_media_admins from public, anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('catalogue-images', 'catalogue-images', false, 4194304, array['image/jpeg','image/png','image/webp']);

-- The narrowly scoped helpers reveal only policy verdicts; underlying private
-- tables remain invisible, and the Storage request's verified JWT stays in scope.
create function private.catalogue_media_upload_allowed(key text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from private.catalogue_images i
    join private.catalogue_media_admins a on a.clerk_subject=i.creator_subject
    where i.object_key=key and i.state='pending'
      and a.clerk_subject=(select auth.jwt()->>'sub')
      and a.clerk_issuer=(select auth.jwt()->>'iss')
  ) and exists (select 1 from private.catalogue_activation)
$$;
revoke all on function private.catalogue_media_upload_allowed(text) from public, anon, authenticated;
grant execute on function private.catalogue_media_upload_allowed(text) to authenticated;

create function private.catalogue_media_download_allowed(key text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from private.catalogue_images i
    where i.object_key=key and i.state='ready'
      and (
        exists (select 1 from public.products p
          where p.status='active' and p.image_url='/media/catalogue/' || i.id::text)
        or exists (select 1 from private.catalogue_media_admins a
          where a.clerk_subject=(select auth.jwt()->>'sub')
            and a.clerk_issuer=(select auth.jwt()->>'iss'))
      )
  ) and exists (select 1 from private.catalogue_activation)
$$;
revoke all on function private.catalogue_media_download_allowed(text) from public, anon, authenticated;
grant execute on function private.catalogue_media_download_allowed(text) to anon, authenticated;

-- Use the official Storage API; never directly insert/update/delete object records.
create policy catalogue_media_insert on storage.objects for insert to authenticated with check (
  bucket_id='catalogue-images'
  and storage.allow_only_operation('object.upload')
  and private.catalogue_media_upload_allowed(name)
);
create policy catalogue_media_get on storage.objects for select to anon, authenticated using (
  bucket_id='catalogue-images'
  and storage.allow_only_operation('object.get_authenticated')
  and private.catalogue_media_download_allowed(name)
);
-- Existing permissive policies for other buckets must not accidentally grant
-- wider access here. These restrictions are neutral for all other buckets.
create policy catalogue_media_insert_boundary on storage.objects as restrictive
  for insert to anon, authenticated with check (
    bucket_id<>'catalogue-images' or (
      current_user='authenticated' and storage.allow_only_operation('object.upload')
      and private.catalogue_media_upload_allowed(name)
    )
  );
create policy catalogue_media_select_boundary on storage.objects as restrictive
  for select to anon, authenticated using (
    bucket_id<>'catalogue-images' or (
      storage.allow_only_operation('object.get_authenticated')
      and private.catalogue_media_download_allowed(name)
    )
  );
create policy catalogue_media_immutable_boundary on storage.objects as restrictive
  for update to anon, authenticated using (bucket_id<>'catalogue-images')
  with check (bucket_id<>'catalogue-images');
create policy catalogue_media_delete_boundary on storage.objects as restrictive
  for delete to anon, authenticated using (bucket_id<>'catalogue-images');
grant usage on schema storage to fynnest_catalogue_writer;
grant select (name, bucket_id, owner_id, metadata) on storage.objects to fynnest_catalogue_writer;
create policy catalogue_writer_verify_uploaded_object on storage.objects for select
  to fynnest_catalogue_writer using (bucket_id='catalogue-images');

grant select on public.products, public.product_variants to fynnest_catalogue_writer;
grant insert (id, slug, name, subtitle, description, status, category, concerns, skin_types, image_url,
  badge, stock_status, benefits, key_ingredients, how_to_use, warnings, delivery, is_fixture),
  update (slug, name, subtitle, description, status, category, concerns, skin_types, image_url,
  badge, stock_status, benefits, key_ingredients, how_to_use, warnings, delivery, updated_at)
  on public.products to fynnest_catalogue_writer;
grant insert (id, product_id, sku, name, size, price_minor, compare_at_price_minor, stock, status, sort_order),
  update (sku, name, size, price_minor, compare_at_price_minor, stock, status, sort_order, updated_at)
  on public.product_variants to fynnest_catalogue_writer;
create policy catalogue_admin_products_select on public.products for select to fynnest_catalogue_writer using (true);
create policy catalogue_admin_products_insert on public.products for insert to fynnest_catalogue_writer
  with check (status = 'active' and not is_fixture
    and exists (select 1 from private.catalogue_activation));
create policy catalogue_admin_products_update on public.products for update to fynnest_catalogue_writer
  using (status = 'active' and exists (select 1 from private.catalogue_activation))
  with check (status in ('active', 'archived') and exists (select 1 from private.catalogue_activation));
create policy catalogue_admin_variants_select on public.product_variants for select to fynnest_catalogue_writer using (true);
create policy catalogue_admin_variants_insert on public.product_variants for insert to fynnest_catalogue_writer
  with check (status = 'active' and exists (select 1 from private.catalogue_activation) and exists (
    select 1 from public.products p where p.id = product_id and p.status = 'active'
  ));
create policy catalogue_admin_variants_update on public.product_variants for update to fynnest_catalogue_writer
  using (status = 'active' and exists (select 1 from private.catalogue_activation) and exists (
    select 1 from public.products p where p.id = product_id and p.status = 'active'
  )) with check (status in ('active', 'archived') and exists (select 1 from private.catalogue_activation) and exists (
    select 1 from public.products p where p.id = product_id and p.status = 'active'
  ));
