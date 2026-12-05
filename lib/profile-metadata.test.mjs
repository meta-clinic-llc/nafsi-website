import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { extractProfileMetadata } from '../tools/source/profile-metadata-data.mjs';
import { applyProfileMetadata } from './profile-metadata.mjs';

test('each known profile has unique, locally extracted title and description', async () => {
  const routes = JSON.parse(await readFile(new URL('../content/site/routes.json', import.meta.url)));
  const profiles = Object.entries(routes).filter(([route]) => route.includes('?id='));
  assert.equal(profiles.length, 50);
  const titles = new Set();
  for (const [route, key] of profiles) {
    const page = JSON.parse(await readFile(new URL(`../content/site/pages/${key}.json`, import.meta.url)));
    const expected = extractProfileMetadata(page);
    assert.ok(expected, route);
    assert.deepEqual(page.profileMetadata, expected, route);
    const facts = structuredClone(page.facts);
    const body = structuredClone(page.data);
    const canonical = page.head.find(item => item.attrs?.rel === 'canonical')?.attrs.href;
    const image = page.head.find(item => item.attrs?.property === 'og:image')?.attrs.content;
    applyProfileMetadata(page);
    const title = `${expected.name} | Nafsi Health`;
    assert.ok(!titles.has(title), route);
    titles.add(title);
    assert.equal(page.head.find(item => item.tag === 'title').html, title, route);
    assert.equal(page.head.find(item => item.attrs?.name === 'description').attrs.content, `${expected.name} — ${expected.role} | Nafsi Health`, route);
    assert.equal(page.head.find(item => item.attrs?.property === 'og:title').attrs.content, title, route);
    assert.equal(page.head.find(item => item.attrs?.property === 'og:description').attrs.content, `${expected.name} — ${expected.role} | Nafsi Health`, route);
    assert.equal(page.head.find(item => item.attrs?.rel === 'canonical')?.attrs.href, canonical, route);
    assert.equal(page.head.find(item => item.attrs?.property === 'og:image')?.attrs.content, image, route);
    assert.deepEqual(page.facts, facts, route);
    assert.deepEqual(page.data, body, route);
  }
});
test('missing metadata, generic route, invalid route or unsupported template changes nothing', () => {
  const page = {template:'WpPage2449', locale:'ar', route:'/ar/المعالج/?id=1', data:{nameDesktop:{text:'اسم'}}, head:[]};
  assert.equal(extractProfileMetadata(page), null);
  assert.deepEqual(applyProfileMetadata(page).head, []);
  page.data.roleDesktop={text:'اختصاص'};
  page.route = '/ar/المعالج/';
  assert.equal(extractProfileMetadata(page), null);
  page.route = 'http://[bad';
  assert.equal(extractProfileMetadata(page), null);
  page.route = '/ar/المعالج/?id=1';
  page.template = 'Other';
  assert.equal(extractProfileMetadata(page), null);
});
