import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { watermarkPhoto, WATERMARK_TEXT } from '../src/lib/data/photography-watermark.ts';
import { isBundledProductPhoto } from '../src/lib/data/catalogue-images.ts';

for (const format of ['jpeg', 'png', 'webp']) {
  test(`watermark is burned into ${format} pixels and metadata is stripped`, async () => {
    const original = await sharp({create: {width: 420, height: 420, channels: 3, background: '#997766'}})
      .withMetadata({orientation: 1}).toFormat(format).toBuffer();
    const output = await watermarkPhoto(original, format);
    const meta = await sharp(output).metadata();
    assert.equal(meta.format, format);
    assert.equal(meta.width, 420);
    assert.equal(meta.height, 420);
    assert.equal(meta.exif, undefined);
    const before = await sharp(original).removeAlpha().raw().toBuffer();
    const after = await sharp(output).removeAlpha().raw().toBuffer();
    assert.equal(before.length, after.length);
    assert.notDeepEqual(before, after);
    // Verify significant actual contrast inside the expected stamp region.
    let changed = 0;
    for (let y = 260; y < 315; y++) for (let x = 75; x < 345; x++) {
      const i = (y * 420 + x) * 3;
      if (Math.abs(before[i] - after[i]) > 35) changed++;
    }
    assert.ok(changed > 250, 'watermark is visible in raster pixels');
  });
}
test('reject malformed/mismatched and too-small image bytes', async () => {
  const png = await sharp({create: {width: 32,height:32,channels:3,background:'white'}}).png().toBuffer();
  await assert.rejects(watermarkPhoto(png,'png'));
  await assert.rejects(watermarkPhoto(png,'jpeg'));
  await assert.rejects(watermarkPhoto(Buffer.from('not an image'),'png'));
});
test('public photo source allowlist excludes raw third-party paths and traversal', () => {
  assert.equal(WATERMARK_TEXT, 'fynnestlady.com');
  assert.ok(isBundledProductPhoto('/images/products/product-6.jpeg'));
  for (const value of ['https://third-party.invalid/photo.jpeg','/images/products/uploads/raw.jpeg','/images/products/product-1.jpeg?raw=1','/images/products/../product-1.jpeg']) {
    assert.equal(isBundledProductPhoto(value), false);
  }
});
