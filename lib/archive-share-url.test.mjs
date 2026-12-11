import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fixArchiveShareUrl } from './archive-share-url.mjs';
import { loadPage } from './pages.mjs';

const keys = ['R0ad78c94', 'R96f0c954', 'R2121efcd', 'Re64d65c8'];
const canonical = page => page.head.find(item => item.tag === 'link' && item.attrs?.rel === 'canonical');
const share = page => page.head.find(item => item.tag === 'meta' && item.attrs?.property === 'og:url');

test('each saved page-two archive shares its own validated canonical', async () => {
  for (const key of keys) {
    const source = JSON.parse(await readFile(`content/site/pages/${key}.json`, 'utf8'));
    const loaded = await loadPage(key);
    assert.notEqual(new URL(share(source).attrs.content).href, new URL(canonical(source).attrs.href).href);
    assert.equal(share(loaded).attrs.content, new URL(canonical(source).attrs.href).href);
    const expected = structuredClone(source);
    share(expected).attrs.content = canonical(source).attrs.href;
    assert.deepEqual(fixArchiveShareUrl(structuredClone(source)), expected, key);
  }
});

test('unknown routes, ambiguous tags and unexpected hosts are left unchanged', async () => {
  const source = JSON.parse(await readFile('content/site/pages/R96f0c954.json', 'utf8'));
  for (const change of [
    p => { p.route = '/other/page/2/'; },
    p => { canonical(p).attrs.href = 'https://audit.nafsihealth.com/author/nareman/page/2/'; },
    p => { canonical(p).attrs.href = 'https://nafsihealth.com/author/nareman/page/2/?id=1'; },
    p => { share(p).attrs.content = 'https://other.example/author/nareman/'; },
    p => { p.head.push(structuredClone(canonical(p))); },
    p => { p.head.push(structuredClone(share(p))); },
    p => { p.head = p.head.filter(item => item !== canonical(p)); },
  ]) {
    const page = structuredClone(source);
    change(page);
    const original = structuredClone(page);
    assert.deepEqual(fixArchiveShareUrl(page), original);
  }
});
