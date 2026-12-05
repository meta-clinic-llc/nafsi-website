import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { patchLegacyAsset } from './patch-legacy-assets.mjs';

const files = ['/wp-content/themes/astra/assets/js/minified/frontend.min.js', '/wp-content/plugins/elementor-pro/assets/js/elements-handlers.min.js'];
test('mirrored theme and plugin keep their popup fixes and are patched idempotently', async () => {
  for (const path of files) {
    const source = await readFile(`public${path}`, 'utf8');
    assert.equal(patchLegacyAsset(path, source), source);
  }
});
test('changed upstream assets fail instead of silently losing the popup fix', () => {
  for (const path of files) assert.throws(() => patchLegacyAsset(path, 'different asset'), /upstream code changed/);
  assert.equal(patchLegacyAsset('/other.js', 'unrelated'), 'unrelated');
});
