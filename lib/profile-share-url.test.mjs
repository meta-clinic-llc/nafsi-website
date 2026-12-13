import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { fixProfileShareUrl } from './profile-share-url.mjs';
import { loadPage } from './pages.mjs';
import { canonicalSiteHref } from './therapist-urls.mjs';

test('all saved therapist profiles share their own canonical URL', async () => {
  const routes = JSON.parse(await readFile(new URL('../content/site/routes.json', import.meta.url)));
  const profiles = Object.entries(routes).filter(([path]) => path.includes('?id='));
  assert.ok(profiles.length > 0);
  for (const [route, key] of profiles) {
    const page = await loadPage(key);
    const canonical = page.head.find(item => item.tag === 'link' && item.attrs?.rel === 'canonical').attrs.href;
    const share = page.head.find(item => item.tag === 'meta' && item.attrs?.property === 'og:url').attrs.content;
    assert.equal(share, canonical, route);
    assert.equal(share, new URL(canonicalSiteHref(route), 'https://nafsihealth.com').href, route);
    assert.equal(new URL(share).search, '');
  }
});

test('does not modify generic, non-profile or untrusted canonical URLs', () => {
  const page = {
    template: 'WpPage1437', route: '/therapist-profile/?id=123',
    head: [
      {tag: 'link', attrs: {rel: 'canonical', href: 'https://other.example/therapist-profile/?id=123'}},
      {tag: 'meta', attrs: {property: 'og:url', content: 'unchanged'}},
    ],
  };
  fixProfileShareUrl(page);
  assert.equal(page.head[1].attrs.content, 'unchanged');
  page.head[0].attrs.href = 'https://nafsihealth.com/therapist-profile/?id=456';
  fixProfileShareUrl(page);
  assert.equal(page.head[1].attrs.content, 'unchanged');
  page.route = '/therapist-profile/';
  page.head[0].attrs.href = 'https://nafsihealth.com/therapist-profile/';
  fixProfileShareUrl(page);
  assert.equal(page.head[1].attrs.content, 'unchanged');
  page.route = '/therapist-profile/?id=123';
  page.template = 'SomethingElse';
  page.head[0].attrs.href = 'https://nafsihealth.com/therapist-profile/?id=123';
  fixProfileShareUrl(page);
  assert.equal(page.head[1].attrs.content, 'unchanged');
});
