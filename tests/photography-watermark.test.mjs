import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { watermarkPhoto, WATERMARK_TEXT } from '../src/lib/data/photography-watermark.ts';
import { isBundledProductPhoto, protectedPhotoSrc } from '../src/lib/data/catalogue-images.ts';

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
    // Require altered pixels in every quadrant, so the repeated stamp
    // is not a single central overlay, and guard against changing the whole photo.
    let changed = 0;
    for (const top of [0, 210]) for (const left of [0, 210]) {
      let quadrant = 0;
      for (let y = top; y < top + 210; y++) for (let x = left; x < left + 210; x++) {
        const i = (y * 420 + x) * 3;
        if (Math.abs(before[i] - after[i]) > 12) quadrant++;
      }
      assert.ok(quadrant > 250, 'watermark remains present throughout saved raster');
      changed += quadrant;
    }
    assert.ok(changed < 420 * 420 * 0.20, 'light patterned marks leave most source pixels alone');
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

test('versioned delivery uses fresh optimizer cache without changing stored product paths', () => {
  for (const path of ['/images/products/product-1.jpeg','/images/campaign-hero.png','/images/footer-banner-luxury.jpg','/Product 3.jpeg']) {
    assert.equal(protectedPhotoSrc(path), path + '?wm=tile-2');
    assert.equal(protectedPhotoSrc(protectedPhotoSrc(path)), path + '?wm=tile-2');
  }
  for (const path of ['/brand/fynnestlady-logo.jpeg','/media/catalogue/26a9ac88-46a3-46c6-83d9-02d2a8116367','https://example.invalid/raw.jpeg']) {
    assert.equal(protectedPhotoSrc(path), path);
  }
});

test('strong translucent watermark is legible on dark and bright backgrounds', async () => {
  for (const level of [20, 235]) {
    const original = await sharp({create: {width: 420, height: 420, channels: 3,
      background: {r: level, g: level, b: level}}}).png().toBuffer();
    const pixels = await sharp(await watermarkPhoto(original, 'png')).removeAlpha().raw().toBuffer();
    for (const top of [0, 210]) for (const left of [0, 210]) {
      let contrastingPixels = 0;
      for (let y = top; y < top + 210; y++) for (let x = left; x < left + 210; x++) {
        if (Math.abs(pixels[(y * 420 + x) * 3] - level) >= 35) contrastingPixels++;
      }
      assert.ok(contrastingPixels > 800, 'visible fill or outline in each quadrant');
    }
  }
});
