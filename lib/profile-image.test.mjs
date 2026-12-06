import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { applyProfileMetadata } from './profile-metadata.mjs';
const root = fileURLToPath(new URL('..', import.meta.url));
const load = async path => JSON.parse(await readFile(`${root}/${path}`, 'utf8'));

test('50 profile pages use their own consistent saved portrait source, retaining canonical', async () => {
  const routes = await load('content/site/routes.json');
  const pairs = new Map();
  let count = 0;
  for (const [route, key] of Object.entries(routes)) {
    if (!route.includes('?id=')) continue;
    const page = await load(`content/site/pages/${key}.json`);
    const canonical = page.head.find(m => m.attrs?.rel === 'canonical')?.attrs.href;
    const local = page.data.portraitDesktop.children.find(n => n.type === 'image').src;
    await access(`${root}/public${local}`);
    applyProfileMetadata(page);
    const image = page.head.find(m => m.attrs?.property === 'og:image')?.attrs.content;
    const twitter = page.head.find(m => m.attrs?.name === 'twitter:image')?.attrs.content;
    assert.match(image, /^https:\/\/nafsihealth-files-eu\.s3\.eu-central-1\.amazonaws\.com\/[^?#]+\.png$/);
    assert.equal(image, twitter);
    assert.equal(page.head.find(m => m.attrs?.rel === 'canonical')?.attrs.href, canonical);
    assert.equal(page.head.some(m => ['og:image:width','og:image:height','og:image:type'].includes(m.attrs?.property)), false);
    const id = new URL(route, 'https://nafsihealth.com').searchParams.get('id');
    if (pairs.has(id)) assert.equal(pairs.get(id), image); else pairs.set(id, image);
    count++;
  }
  assert.equal(count, 50);
  assert.equal(pairs.size, 25);
  assert.equal(new Set(pairs.values()).size, 25);
});

test('missing, different, or unrecognized portraits retain original social image', async () => {
  const routes = await load('content/site/routes.json');
  const key = Object.entries(routes).find(([r]) => r.includes('?id='))[1];
  const input = await load(`content/site/pages/${key}.json`);
  const generic = input.head.find(m => m.attrs?.property === 'og:image').attrs.content;
  for (const mutate of [p => delete p.data.portraitMobile, p => {p.data.portraitMobile.children.find(n => n.type === 'image').src='/vendor/00000000000000000000.png'}, p => {p.data.portraitDesktop.children.find(n => n.type === 'image').src='/not-known.png'}]) {
    const p = structuredClone(input); mutate(p); applyProfileMetadata(p);
    assert.equal(p.head.find(m => m.attrs?.property === 'og:image').attrs.content, generic);
    assert.equal(p.head.some(m => m.attrs?.name === 'twitter:image'), false);
  }
});
