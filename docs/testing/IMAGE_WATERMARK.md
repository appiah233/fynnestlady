# Embedded shop photography watermark

Issue #147, consistent with the [Building Memo](../governance/BUILDING_MEMO.md).

The literal **fynnestlady.com** wordmark is repeated in a light, staggered diagonal pattern across the entire photograph and composited into raster pixels before
storage, not drawn in HTML. Existing product photographs, legacy public URLs,
campaign and hero/footer photographs, and duplicate product source filenames
are stamped. Brand logos and the generic placeholder are not photographs.
New JPEG, PNG and WebP uploads are decoded, bounded to 16 megapixels / 4 MiB,
oriented, resized to fit 2048px, stripped of metadata and re-encoded. Images
smaller than 96px on either output dimension and animated files are rejected.
The 43%-opacity wordmark with larger lettering and a stronger contrasting outline uses precomputed vector glyph outlines so no server font is needed.

## Deployment safety and verification

- As of 2027-01-02 the live read-only audit counted six active products, each
  referencing one of the six bundled photos; one ready upload was unattached.
  Recheck this immediately before approving deployment.
- Migration `20270102103600_catalogue_watermark.sql` is additive and fails
  before activation if an existing active product points to legacy or
  external media. Do not bypass that guard. If the audit changes, stage
  a reviewed per-photo replacement first; do not delete the original object.
- During the controlled release, suspend catalogue edits briefly, apply the
  approved migration, deploy reviewed main, confirm admin image upload
  and attachment, and verify guest direct media download, Storage anonymous GET
  and private preview boundaries. Leave deployment paused until the owner
  authorizes resuming. No live migration was applied by this PR.
- Before releasing, verify that the six current catalogue URLs, legacy aliases,
  campaign photos and optimized image URLs download as visibly watermarked bytes.
  The storefront and admin previews use a new versioned cache key for bundled photography (canonical stored paths are untouched). Clear stale caches as appropriate; caches or prior deployment URLs may
  still retain previous copies. The public GitHub history already contains
  originals; the new commit cannot retroactively revoke previously copied images.
- For any future bundled photo, generate its raster using watermarkPhoto from
  the trusted original, verify visual placement, and update the explicit path
  allowlist and DB enforcement together if applicable. Do not save an unmarked
  source in public/ or the public repository.
- Version 0 uploaded objects remain available only to authorized admin preview;
  re-upload an original to publish it as version 1. The existing exact admin
  and scoped download/info policies still apply. The DB trigger rejects
  non-approved image references, including external URLs, for active products.
- This is deterrence and attribution, not DRM. Screenshots and deliberate
  cropping or retouching cannot be prevented absolutely.
- Rollback: stop deployments, revert code with protected release review. Keep
  watermarked bytes and the access restriction; an older writer cannot create
  newly publishable media until the correct app is restored. Do not weaken the
  policy or drop the column without owner review.

## Evidence

`npm run lint`, `npm run typecheck`, `npm test`. Dedicated tests verify JPEG,
PNG and WebP raster contrast in every quadrant, light coverage, and EXIF removal, malformed/mismatched/tiny file
rejection and exact bundled path allowlist. The disposable database suite checks
legacy media and external path publication rejection, normal stamped photo
publication, anonymous denial, and exact-admin private preview. Local embedded
PostgreSQL preflight applied all migrations and four assertion files with its
built-in UUID function; GitHub's real PostgreSQL gate remains mandatory.
