# Durable catalogue: protected staging and release

`FYNNEST_DURABLE_CATALOGUE=false` preserves the previous storefront fallback and hosted write guard. Enabled mode reads and writes the same PostgreSQL catalogue. Sanitized JPEG/PNG/WebP bytes go to native Supabase Storage, never a serverless filesystem or PostgreSQL. A dedicated server PostgreSQL login can edit catalogue rows and file metadata but cannot write or delete Storage object rows. Supabase Storage uses the signed Clerk session of the verified admin and a publishable key, not a service key.

## Local rehearsal

From the project root with pinned dependencies, PostgreSQL binaries including `pgcrypto`, and OpenSSL:

```sh
PG_BIN=/path/to/postgresql/bin node scripts/testing/rehearse-durable-catalogue.mjs
```

The script provisions disposable PostgreSQL, a locally trusted TLS certificate and isolated fixture files. It exercises actual application handlers and SDK HTTP requests against a disk-backed **Storage protocol fixture** with native PostgreSQL RLS, and simulates Clerk sessions. It also verifies that the explicit fixture CA permits TLS and a different or malformed CA fails closed. It does not use or prove hosted Clerk or Supabase Storage. An outage must return no success and leave the pending object unattachable. A valid upload is admin-private until attached to an active product and cannot be listed through the Storage API as anon. Product, variant, bytes and the saved cart identity must survive separate application and database restarts. Archiving must hide listings and their images without deleting variant/order references. This does not exercise checkout.

## Protected hosted stage

1. Set up a **separate** Supabase project or approved isolated branch/environment plus the staging-only Clerk application. Do not reuse the live Supabase database, bucket, keys, or live Clerk users. Verify that it supports native Storage and the managed `storage.allow_only_operation(text)` helper. Apply and review the migration only there. The migration creates one private bucket, no products, no admin memberships, and no activation record. File uploads cap both request and bucket at 4 MiB and storage keys cannot overwrite.
2. Connect the staging Clerk issuer to that Supabase project using its official third-party integration. An owner inserts only the staging admin's exact JWT issuer and subject into `private.catalogue_media_admins`. Confirm the same subject passes the app's server-side Clerk admin check. Do not add shoppers to this table; it is separate from inbox membership.
3. An owner provisions a login inheriting only `fynnest_catalogue_writer` with ordinary verified TLS. Put its URL into the deployment's server-only `CATALOGUE_DATABASE_URL`. For the managed Supabase pooler, download the official database root CA from that project's Database Settings and set the full PEM as `CATALOGUE_DATABASE_CA_PEM` in the same environment. The app uses that CA only for the catalogue pool; certificate and hostname verification remain enabled. Never use `NODE_TLS_REJECT_UNAUTHORIZED=0`, `rejectUnauthorized: false`, or `sslmode=require` as a substitute for verification. On certificate rotation, verify the new CA using the exact pooler hostname before replacing the environment value. Keep the project's publishable URL/key in the existing public environment settings. Verify role and environment without revealing credentials. The activation record's `storage_origin` must be the managed project's exact normalized HTTPS origin; the app fails closed if its configured Storage origin differs. Before activation, import and count the signed-off catalogue; do not auto-import unreviewed local snapshots. Set `FYNNEST_DURABLE_CATALOGUE=true` for the protected environment only, and verify that the build can reach it.
4. **Saved cart continuity:** the approved source→database import can set `products.legacy_cart_id` and `product_variants.legacy_cart_id` to the displaced verified storefront IDs. Match each product to its correct reviewed variants using its verified source plus the signed-off manifest; verify unique aliases and SKU/size/slug correspondence before activating. These fields are owner-seeded and immutable to the app. The storefront then returns the legacy IDs for those records; the admin always uses database UUIDs. Existing cart storage stays intact, and adding the published counterpart updates one existing line rather than duplicating it. Do not guess aliases from similar names. Unmapped custom listings stay distinct; inspect a saved-cart fixture before promoting.
5. **Hosted checks:** with actual test accounts, verify shopper API write denial; direct Storage upload denial for shopper; admin upload+preview; anonymous direct download denial before publishing; active product shop page image and anonymous download; archived object private again after cache expiry; and that signed URLs, object listing and overwrite are not allowed for shopper/anonymous. Redeploy or restart the application, then recheck saved product/image/cart. Hosted Storage downloads also require the companion `object.get_authenticated_info` operation. Both exact download/info operations must pass the existing publication or exact-admin verdict; listing, signed URLs, overwrite and delete remain denied. Verify private preview after a reload and anonymous denial for both download and info. Verify the public-origin binding against Storage and app configuration and review permission graphs with the Database, Security and Testing reviewers.
6. **Image lifecycle:** keep media referenced by any active, draft, or archived product, and by held restore points. Review pending and ready-but-unreferenced candidates 14 days after creation. Use the read-only report below in the correct environment. An owner may separately approve quarantining the exact candidates, taking the same transaction lock as catalogue writes (`pg_advisory_xact_lock(948216501)`), rechecking references and age, then changing their metadata state to `retired` so they can no longer be attached. Verify retention/restore-point needs before removing only those exact object keys via the official Storage API/dashboard; never delete from `storage.objects` with SQL. Leave immutable metadata for audit. The runtime roles are never granted bucket-wide delete or overwrite. At launch, schedule a periodic owner review of the report against the project's storage quota; no destructive job runs by default.
7. Roll back code through the separately rehearsed protected staging procedure. Leave approved migrations and saved rows intact. Hiding the feature or reverting code does not undo data writes. No inbox, Insights or checkout changes are required for this branch.

Owner-only lifecycle dry run (read-only):

```sql
select i.id, i.object_key, i.state, i.created_at, i.byte_count,
       exists (select 1 from storage.objects o
         where o.bucket_id='catalogue-images' and o.name=i.object_key) as object_exists
from private.catalogue_images i
where i.state in ('pending','ready')
  and i.created_at < now() - interval '14 days'
  and not exists (
    select 1 from public.products p
    where p.image_url='/media/catalogue/' || i.id::text
  )
order by i.created_at, i.id;
```
