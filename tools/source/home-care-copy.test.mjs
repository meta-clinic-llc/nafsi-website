import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { pageModel, attr } from './page-model.mjs';
import { homeCareCopy } from './home-care-copy.mjs';
import HomeCareCopy, { careFields } from '../../components/core/HomeCareCopy.mjs';

const index = JSON.parse(await readFile('source/wordpress/index.json', 'utf8'));
const saved = JSON.parse(await readFile('content/site/home-care-copy.json', 'utf8'));
for (const [path, locale] of [['/', 'en'], ['/ar/الرئيسية/', 'ar']]) {
  test(`${locale} care text and responsive wrappers match the captured source`, async () => {
    const html = await readFile(`source/wordpress/${index[path].desktop.file}`, 'utf8');
    const { body } = pageModel(html);
    // Extraction verifies each generated widget against source structure and attributes.
    const extracted = homeCareCopy(body, locale);
    assert.deepEqual(extracted.copy, saved[locale]);
    assert.deepEqual(Object.keys(extracted.copy), Object.keys(careFields));
    const altered = structuredClone(extracted.copy);
    altered.heading[0][0] = '<script>not HTML</script>';
    const rendered = renderToStaticMarkup(React.createElement(HomeCareCopy, { locale, field: 'heading', copy: altered }));
    assert.match(rendered, /&lt;script&gt;not HTML&lt;\/script&gt;/);
    assert.doesNotMatch(rendered, /<script>/);
    assert.throws(() => HomeCareCopy({ locale, field: 'invalid', copy: altered }), /Unknown/);
  });
}

test('rejects missing or changed source instead of silently dropping content', async () => {
  assert.throws(() => homeCareCopy({ childNodes: [] }, 'en'), /Missing/);
  assert.throws(() => homeCareCopy({ childNodes: [] }, 'fr'), /Unsupported/);
  const html = await readFile(`source/wordpress/${index['/'].desktop.file}`, 'utf8');
  const { body } = pageModel(html);
  function find(node) {
    if (attr(node, 'data-id') === '97591cf') return node;
    for (const child of node.childNodes || []) { const found = find(child); if (found) return found; }
  }
  find(body).childNodes.find(n => n.tagName === 'h2').tagName = 'h3';
  assert.throws(() => homeCareCopy(body, 'en'), /Unexpected/);
});

test('component output preserves the exact rendered source DOM for all fields', async () => {
  const { parseFragment, serialize } = await import('parse5');
  const { reactProps } = await import('../../lib/html-attrs.mjs');
  function original(node, key) {
    if (node.nodeName === '#text') return /^[ \t\n\r\f]+$/.test(node.value) ? ' ' : node.value;
    return React.createElement(node.tagName, { ...reactProps(Object.fromEntries(node.attrs.map(a => [a.name, a.value]))), key }, ...(node.childNodes || []).map(original));
  }
  function find(node, id) {
    if (attr(node, 'data-id') === id) return node;
    for (const child of node.childNodes || []) { const result = find(child, id); if (result) return result; }
  }
  for (const [path, locale] of [['/', 'en'], ['/ar/الرئيسية/', 'ar']]) {
    const { body } = pageModel(await readFile(`source/wordpress/${index[path].desktop.file}`, 'utf8'));
    for (const [field, definition] of Object.entries(careFields)) {
      const id = typeof definition.id === 'string' ? definition.id : definition.id[locale];
      const before = renderToStaticMarkup(original(find(body, id)));
      const after = renderToStaticMarkup(React.createElement(HomeCareCopy, { locale, field, copy: saved[locale] }));
      assert.equal(serialize(parseFragment(after)), serialize(parseFragment(before)), `${locale} ${field}`);
    }
  }
});
