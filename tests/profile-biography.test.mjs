import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { parseFragment } from 'parse5';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { createHash } from 'node:crypto';
import { prepareProfileRatings } from '../lib/profile-ratings.mjs';
import TherapistBiography from '../components/therapists/TherapistBiography.mjs';
import { profileBody, migrateProfileBodyData, migrateProfileBodyTemplate } from '../tools/source/profile-body.mjs';

// Ignore serializer-specific attribute order and React text boundary comments,
// but preserve every element, attribute, text character, and child order.
function normalized(n) {
  const children = [];
  for (const child of n.childNodes ?? []) {
    if (child.nodeName === '#comment') continue;
    const value = normalized(child);
    if (value.type === '#text' && children.at(-1)?.type === '#text') children.at(-1).text += value.text;
    else children.push(value);
  }
  return n.nodeName === '#text' ? { type: '#text', text: n.value } : {
    type: n.tagName ?? n.nodeName,
    attributes: Object.fromEntries((n.attrs ?? []).map(a => [a.name,a.value]).sort(([a],[b]) => a.localeCompare(b))),
    children
  };
}
test('all captured therapist biographies retain the same DOM and text', async () => {
  const digests = JSON.parse(await readFile(new URL('./fixtures/profile-body-digests.json', import.meta.url)));
  let total = 0;
  for (const name of await readdir(new URL('../content/site/pages/', import.meta.url))) {
    const page = JSON.parse(await readFile(new URL(`../content/site/pages/${name}`, import.meta.url)));
    if (!page.data?.biographySections) continue;
    total++;
    assert.equal(page.data.html_e92afb6, undefined);
    const rendered = renderToStaticMarkup(createElement(TherapistBiography, { sections: page.data.biographySections }));
    const digest = createHash('sha256').update(JSON.stringify(normalized(parseFragment(rendered)))).digest('hex');
    assert.equal(digest, digests[name], name);
  }
  assert.equal(total, 52);
});
test('unexpected markup fails closed', () => {
  assert.throws(() => profileBody('<script>alert(1)</script>'));
  assert.throws(() => profileBody('<div data-id="unknown">bad</div>'));
  assert.throws(() => profileBody('<div data-id="54cfb40" onclick="evil()">bad</div>'));
  assert.throws(() => migrateProfileBodyTemplate('WpPage1437', 'unexpected'));
});

test('all captured profiles hide old ratings before the live lookup', async () => {
  let count = 0;
  for (const name of await readdir(new URL('../content/site/pages/', import.meta.url))) {
    const page = JSON.parse(await readFile(new URL(`../content/site/pages/${name}`, import.meta.url)));
    if (!page.data?.biographySections) continue;
    count++;
    const safe = prepareProfileRatings(page);
    const html = renderToStaticMarkup(createElement(TherapistBiography, { sections: safe.data.biographySections }));
    assert(!html.includes('Based on 291 reviews'), name);
    assert(!html.includes('بناءً على 291 تقييمًا'), name);
    assert(!html.includes('Frame-1410105927-1.svg'), name);
    const original = page.data.biographySections.find(s => s.name === 'reviews');
    const sanitized = safe.data.biographySections.find(s => s.name === 'reviews');
    const numberNode = sanitized?.node.children.find(n => n.attributes?.['data-id'] === '6724cd2');
    if (numberNode) assert.deepEqual(numberNode.children, [], name);
    assert.notEqual(sanitized, original); // No mutation of the shared input.
  }
  assert.equal(count, 52);
});
