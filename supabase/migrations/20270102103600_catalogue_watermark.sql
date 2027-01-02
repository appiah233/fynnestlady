begin;
lock table public.products in share row exclusive mode;

-- Existing objects are unverified. Do not claim they were stamped retroactively.
-- Abort the migration rather than break an active product picture.
do $$
begin
  if exists (select 1 from public.products where status='active'
    and image_url <> '/images/product-placeholder.svg'
    and image_url !~ '^/images/products/product-[1-6]\.jpeg$') then
    raise exception 'Re-upload and stage replacement for existing live catalogue media before watermark enforcement';
  end if;
end
$$;
alter table private.catalogue_images add column watermark_version smallint not null
  default 0 check (watermark_version in (0,1));
grant insert (watermark_version) on private.catalogue_images to fynnest_catalogue_writer;

-- Only verified, ready, already-stamped objects may be read by the public.
-- Existing exact Clerk admin access is preserved for private previews.
create or replace function private.catalogue_media_download_allowed(key text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from private.catalogue_images i
    where i.object_key=key and i.state='ready'
      and (
        (i.watermark_version=1 and exists (select 1 from public.products p
          where p.status='active' and p.image_url='/media/catalogue/' || i.id::text))
        or exists (select 1 from private.catalogue_media_admins a
          where a.clerk_subject=(select auth.jwt()->>'sub')
            and a.clerk_issuer=(select auth.jwt()->>'iss'))
      )
  ) and exists (select 1 from private.catalogue_activation)
$$;

-- A stale application cannot accidentally publish an unmarked legacy object.
-- Apply to previously supported local static photos and verified private uploads.
create function private.enforce_catalogue_watermarked_photo() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status='active' and new.image_url is not null and new.image_url <> '' then
    if new.image_url = '/images/product-placeholder.svg' or new.image_url ~ '^/images/products/product-[1-6]\.jpeg$' then
      return new;
    end if;
    if not exists (
      select 1 from private.catalogue_images i where i.state='ready'
        and i.watermark_version=1 and new.image_url='/media/catalogue/' || i.id::text
    ) then
      raise exception 'Product photo must be uploaded with the embedded watermark' using errcode='23514';
    end if;
  end if;
  return new;
end
$$;
revoke all on function private.enforce_catalogue_watermarked_photo() from public, anon, authenticated;
create trigger catalogue_require_watermarked_photo
  before insert or update of image_url, status on public.products
  for each row execute function private.enforce_catalogue_watermarked_photo();

commit;
