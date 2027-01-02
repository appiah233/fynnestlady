-- Permit only the companion metadata lookup required by hosted Storage downloads.
-- Keep the same product/publication or exact-admin verdict for both operations.
alter policy catalogue_media_get on storage.objects using (
  bucket_id='catalogue-images'
  and (storage.allow_only_operation('object.get_authenticated') or storage.allow_only_operation('object.get_authenticated_info'))
  and private.catalogue_media_download_allowed(name)
);
alter policy catalogue_media_select_boundary on storage.objects using (
  bucket_id<>'catalogue-images' or (
    (storage.allow_only_operation('object.get_authenticated') or storage.allow_only_operation('object.get_authenticated_info'))
    and private.catalogue_media_download_allowed(name)
  )
);
