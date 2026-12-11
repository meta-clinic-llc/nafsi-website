import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { patchLegacyAsset } from '../tools/source/patch-legacy-assets.mjs';
import { fixLegacyScripts } from '../tools/source/fix-legacy-scripts.mjs';

const asset = '/wp-content/plugins/elementor-pro/assets/js/elements-handlers.min.js';
const source = await readFile(new URL('../public' + asset, import.meta.url), 'utf8');
const method = source.match(/setFocusToElement\(e\)\{const t=this\.config\.modalType==="popup"\?250:100;setTimeout\(\(\)=>\{[^}]+(?:\}[^}]*)?\},t\)\}/)?.[0];

function focusScenario({ modalType = 'popup', modalId = '1383', scrollY = 0, missing = false } = {}) {
  assert.ok(method, 'Expected the mirrored modal keyboard focus method');
  const pending = [];
  const focus = vm.runInNewContext('({' + method + '}).setFocusToElement', {
    setTimeout(callback, delay) { pending.push({ callback, delay }); },
  });
  const state = { scrollY, focused: false, options: null };
  const target = missing ? null : {
    focus(options) {
      state.focused = true;
      state.options = options;
      if (!options?.preventScroll) state.scrollY = 4800;
    },
  };
  focus.call({ config: { modalType, modalId } }, target);
  assert.equal(state.focused, false, 'Keep the existing animation/focus delay');
  assert.equal(pending.length, 1);
  pending[0].callback();
  return { ...state, delay: pending[0].delay };
}

test('English and Arabic popup focus preserves viewport position on open and return', () => {
  for (const modalId of ['1383', '2188']) {
    for (const scrollY of [0, 160, 420]) {
      const result = focusScenario({ modalId, scrollY });
      assert.equal(result.scrollY, scrollY);
      assert.equal(result.focused, true);
      assert.equal(result.options.preventScroll, true);
      assert.equal(result.delay, 250);
    }
  }
});

test('non-popup focus retains its existing scrolling and timing', () => {
  const result = focusScenario({ modalType: 'lightbox', scrollY: 160 });
  assert.equal(result.scrollY, 4800);
  assert.equal(result.options.preventScroll, false);
  assert.equal(result.delay, 100);
});

test('a missing focus target remains harmless', () => {
  const result = focusScenario({ missing: true, scrollY: 160 });
  assert.equal(result.focused, false);
  assert.equal(result.scrollY, 160);
});

test('refreshing the mirrored plugin reapplies popup scroll prevention exactly once', () => {
  const fixed = 'setTimeout(()=>{e==null||e.focus({preventScroll:this.config.modalType==="popup"})},t)';
  const original = 'setTimeout(()=>{e==null||e.focus()},t)';
  assert.equal(source.split(fixed).length - 1, 1);
  assert.equal(patchLegacyAsset(asset, source.replace(fixed, original)), source);
  assert.equal(patchLegacyAsset(asset, source), source);
});

test('regenerated pages request the scroll-safe script instead of a cached old copy', async () => {
  const component = await readFile(new URL('../components/site/ProElementsHandlers.jsx', import.meta.url), 'utf8');
  assert.match(component, /elements-handlers\.min\.js\?ver=popup-focus-20261210/);
  assert.equal(fixLegacyScripts(component.replace('popup-focus-20261210', 'old-version'), 'ProElementsHandlers'), component);
  assert.equal(fixLegacyScripts(component, 'ProElementsHandlers'), component);
  assert.throws(() => fixLegacyScripts('unexpected', 'ProElementsHandlers'), /Expected one popup handler asset/);
});
