import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { pageModel, attr } from '../source/page-model.mjs';
import { toJSX } from '../source/jsx.mjs';
import { ARABIC_FILTER_ICONS, fixArabicFilterIcons } from '../source/arabic-filter-icons.mjs';

test('Arabic filter changes only four unavailable icons to matching English filter assets', async () => {
  const component = await readFile('components/site/Popup2188.jsx', 'utf8');
  const english = await readFile('components/site/Popup1383.jsx', 'utf8');
  let original = component;
  for (const icon of ARABIC_FILTER_ICONS) {
    assert.equal(component.split(icon.replacement).length - 1, 1);
    assert.equal(english.split(icon.replacement).length - 1, 1);
    await access(`public${icon.replacement}`);
    original = original.replace(icon.replacement, icon.old);
  }
  assert.equal(fixArabicFilterIcons(original), component);
  assert.equal(fixArabicFilterIcons(component), component);
  assert.throws(() => fixArabicFilterIcons(component.replace(ARABIC_FILTER_ICONS[0].replacement, ARABIC_FILTER_ICONS[0].old)), /Unexpected Arabic filter icons/);
  assert.throws(() => fixArabicFilterIcons(original.replace(' نوع الجلسة', 'wrong label')), /Unexpected Arabic filter heading/);
  assert.equal(fixArabicFilterIcons('<div>other component</div>'), '<div>other component</div>');
});

test('the saved WordPress popup goes through the generator fix unchanged except image URLs', async () => {
  const model = pageModel(await readFile('source/wordpress/331ab4410e0187f08c44.html', 'utf8'));
  const popups = [];
  function visit(node) {
    if (attr(node, 'data-elementor-type') === 'popup' && attr(node, 'data-elementor-id') === '2188') popups.push(node);
    for (const child of node.childNodes ?? []) visit(child);
  }
  visit(model.body);
  assert.equal(popups.length, 1);
  const original = toJSX(popups[0], { indent: 2 });
  const fixed = fixArabicFilterIcons(original);
  assert.notEqual(fixed, original);
  assert.equal(ARABIC_FILTER_ICONS.reduce((s, icon) => s.replace(icon.replacement, icon.old), fixed), original);
});
