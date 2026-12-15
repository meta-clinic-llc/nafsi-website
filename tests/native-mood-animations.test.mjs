import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const assets = [
  ['delighted', 'dbc7585f08e23e6a0c87de5951e575dc6edb80fd-1.gif'],
  ['neutral', '3663ddb2c832d30c34ec28e934b29511d73f67b4-1.gif'],
  ['smile', '09e70c0ddc0b45ef344c0c6a799a894e1a4ca1d3-1.gif'],
];

test('home mood images preserve the original animation timing at twice the displayed size', async () => {
  let bytes = 0;
  for (const [name, file] of assets) {
    const source = await readFile(new URL('../public/wp-content/uploads/2026/08/' + file, import.meta.url));
    const image = await readFile(new URL('../public/native/mood-' + name + '.webp', import.meta.url));
    const expected = await sharp(source, { animated: true }).metadata();
    const metadata = await sharp(image, { animated: true }).metadata();
    assert.equal(metadata.format, 'webp');
    assert.equal(metadata.pages, expected.pages, name);
    assert.equal(metadata.loop, expected.loop, name);
    assert.deepEqual(metadata.delay, expected.delay, name);
    assert.ok(metadata.width >= 56 && metadata.pageHeight === metadata.width);
    bytes += image.length;
  }
  assert.ok(bytes < 256 * 1024, 'Unexpected increase in animation size');
});
