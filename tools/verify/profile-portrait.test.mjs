import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { parseFragment } from 'parse5';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import TherapistPortrait from '../../components/therapists/TherapistPortrait.mjs';
import { portraitData, migratePortraitTemplate } from '../source/profile-portrait.mjs';

const normalize = node => node.nodeName === '#text' ? { text: node.value } : {
  tag: node.tagName,
  attrs: Object.fromEntries((node.attrs || []).sort((a,b) => a.name.localeCompare(b.name)).map(a => [a.name,a.value])),
  children: (node.childNodes || []).map(normalize),
};
test('all profile portraits preserve the captured DOM in both layouts and languages', async () => {
  const expected = JSON.parse(await readFile('tools/verify/profile-portrait-digests.json', 'utf8'));
  const routes = JSON.parse(await readFile('content/site/routes.json', 'utf8'));
  const seen = {};
  for (const key of new Set(Object.values(routes))) {
    const page = JSON.parse(await readFile(`content/site/pages/${key}.json`, 'utf8'));
    if (!['WpPage1437', 'WpPage2449'].includes(page.template)) continue;
    for (const field of ['portraitDesktop', 'portraitMobile']) {
      const html = renderToStaticMarkup(createElement(TherapistPortrait, { value: page.data[field] }));
      const node = parseFragment(html);
      seen[`${key}:${field}`] = createHash('sha256').update(JSON.stringify(normalize(node))).digest('hex');
    }
  }
  assert.equal(Object.keys(seen).length, 104);
  assert.deepEqual(seen, expected);
});
test('portrait importer rejects unexpected or unsafe markup', () => {
  assert.throws(() => portraitData('<div class="elementor-shortcode"><script>alert(1)</script></div>'));
  assert.throws(() => portraitData('<div class="elementor-shortcode"><img src="https://example.com/x" alt="A" loading="lazy" decoding="async" class="therapist-profile-img"></div>'));
  assert.throws(() => portraitData('<div class="elementor-shortcode"><img></div>'));
});
test('template conversion fails closed when a captured slot changes', () => {
  assert.throws(() => migratePortraitTemplate('WpPage1437', '<div/>'));
  assert.equal(migratePortraitTemplate('OtherPage', '<div/>'), '<div/>');
});
