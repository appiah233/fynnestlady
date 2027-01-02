export const CATALOGUE_IMAGE_LIMIT = 4 * 1024 * 1024;
const IMAGE_PREFIX = "/media/catalogue/";
export const CATALOGUE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function catalogueImagePath(id: string): string {
  return IMAGE_PREFIX + id.toLowerCase();
}

export function catalogueImageId(url: string): string | null {
  if (!url.startsWith(IMAGE_PREFIX)) return null;
  const id = url.slice(IMAGE_PREFIX.length);
  return CATALOGUE_UUID.test(id) ? id.toLowerCase() : null;
}

/** Only our pre-watermarked built-in product paths are publishable without an upload. */
export function isBundledProductPhoto(value: string): boolean {
  return /^\/images\/products\/product-[1-6]\.jpeg$/.test(value);
}

/** Cache key for bundled photography only. Database paths stay canonical;
 * a new derivative must not reuse a previously optimized or browser-cached image.
 */
export function protectedPhotoSrc(path: string): string {
  const campaign = /^\/images\/(?:campaign-(?:face|hero)\.png|(?:hero|footer)-banner-luxury\.jpg)$/;
  if (isBundledProductPhoto(path) || campaign.test(path) || /^\/Product [1-6]\.jpeg$/.test(path)) {
    return path + "?wm=tile-2";
  }
  return path;
}
