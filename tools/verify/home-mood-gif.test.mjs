import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { deduplicateHomeMoodGifs, restoreHomeMoodGifs, verifyMoodGifAssets } from '../source/home-mood-gif.mjs';

test('homepage GIF deduplication is byte-preserving and survives regeneration', async () => {
  verifyMoodGifAssets();
  for (const name of ['ContentP11', 'ContentP1910']) {
    const current = await readFile(new URL(`../../components/content/${name}.jsx`, import.meta.url), 'utf8');
    const source = restoreHomeMoodGifs(current, name);
    assert.equal(deduplicateHomeMoodGifs(source, name), current);
    assert.equal((current.match(/09e70c0ddc0b45ef344c0c6a799a894e1a4ca1d3-1\.gif/g) || []).length, 6);
    assert.throws(() => deduplicateHomeMoodGifs(source.replace('wp-image-541', 'wp-image-999'), name), /count/);
  }
  assert.equal(deduplicateHomeMoodGifs('unchanged', 'ContentOther'), 'unchanged');
});
