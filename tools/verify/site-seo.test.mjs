import assert from 'node:assert/strict';
import { test } from 'node:test';
import profiles from '../../content/therapist-slugs.json' with { type: 'json' };
import { canonicalSiteHref, therapistHref, siteOrigin, legacyProfilePaths } from '../../lib/therapist-urls.mjs';
import { resolve, loadPage } from '../../lib/pages.mjs';
import { sitemapEntries } from '../../lib/site-sitemap.mjs';

test('all fifty bilingual profiles redirect from their old IDs to stable named routes', async () => {
  for (const profile of profiles) for (const locale of ['en', 'ar']) {
    const path = therapistHref(profile.id, locale);
    const redirect = resolve(legacyProfilePaths[locale], new URLSearchParams({ id: profile.id }));
    assert.deepEqual(redirect, { redirect: path, dropId: true });
    const found = resolve(path, new URLSearchParams());
    assert.equal(found.status, 200);
    assert.equal(found.profileId, profile.id);
    const page = await loadPage(found.key);
    const canonical = new URL(path, siteOrigin).href;
    assert.equal(page.profileId, profile.id);
    assert.equal(page.facts.langHref, therapistHref(profile.id, locale === 'ar' ? 'en' : 'ar'));
    assert.equal(page.head.find(item => item.attrs?.rel === 'canonical').attrs.href, canonical);
    const description = page.head.find(item => item.attrs?.name === 'description').attrs.content;
    assert.ok(description.length > 60 && description.length <= 165, path);
    const schema = page.head.filter(item => item.attrs?.type === 'application/ld+json');
    assert.equal(schema.length, 1);
    const graph = JSON.parse(schema[0].html)['@graph'];
    assert.equal(graph.find(item => item['@type'] === 'Person').url, canonical);
    assert.doesNotMatch(schema[0].html, /therapist-profile|\?id=|291 reviews|291 تقييم|aggregateRating/);
    assert.deepEqual(resolve(path.slice(0, -1), new URLSearchParams()), { redirect: path, dropId: true });
  }
});

test('unprefixed Arabic directory links go straight to the Arabic canonical profile', () => {
  const legacy = '/' + encodeURIComponent('المعالج');
  for (const { id } of profiles) {
    const href = therapistHref(id, 'ar');
    assert.deepEqual(resolve(legacy + '/', new URLSearchParams({ id })), { redirect: href, dropId: true });
    assert.equal(canonicalSiteHref(legacy + '?id=' + id + '&ref=card#about'), href + '?ref=card#about');
  }
  assert.equal(resolve(legacy, new URLSearchParams()).redirect, '/ar/المعالجون/');
  assert.equal(resolve(legacy, new URLSearchParams('id=no-match')).status, 404);
  const ambiguous = 'id=' + profiles[0].id + '&id=' + profiles[1].id;
  assert.equal(resolve(legacy, new URLSearchParams(ambiguous)).status, 404);
  assert.equal(canonicalSiteHref(legacy + '?' + ambiguous), legacy + '?' + ambiguous);
});

test('invalid IDs/slugs do not silently render an empty or unrelated profile', () => {
  for (const locale of ['en', 'ar']) {
    const legacy = legacyProfilePaths[locale];
    assert.equal(resolve(legacy, new URLSearchParams('id=not-real')).status, 404);
    assert.equal(resolve(legacy, new URLSearchParams('id=' + profiles[0].id + '&id=' + profiles[1].id)).status, 404);
  }
  assert.equal(resolve('/therapists/not-a-real-person/', new URLSearchParams()).status, 404);
  assert.equal(therapistHref('bad'), null);
  assert.equal(canonicalSiteHref('https://evil.example/therapist-profile/?id=' + profiles[0].id), 'https://evil.example/therapist-profile/?id=' + profiles[0].id);
  assert.equal(canonicalSiteHref('/therapist-profile/?id=' + profiles[0].id + '&utm_source=qa#bio'), therapistHref(profiles[0].id) + '?utm_source=qa#bio');
  assert.equal(resolve('/ar/الرئيسية/', new URLSearchParams()).redirect, '/ar/');
  assert.equal(resolve('/ar/', new URLSearchParams()).status, 200);
});

test('all canonical public pages have consistent descriptions, language alternates and preview protection', async () => {
  for (const entry of await sitemapEntries()) {
    const url = new URL(entry.url);
    const page = await loadPage(resolve(url.pathname, url.searchParams).key);
    const description = page.head.filter(item => item.attrs?.name === 'description');
    assert.equal(description.length, 1);
    assert.ok(description[0].attrs.content.trim().length > 30, entry.url);
    assert.equal(page.head.find(item => item.attrs?.property === 'og:description').attrs.content, description[0].attrs.content);
    assert.equal(page.head.find(item => item.attrs?.name === 'robots').attrs.content, 'noindex, nofollow');
    assert.equal(page.head.filter(item => item.attrs?.hreflang === 'x-default').length, 1);
    for (const alternate of entry.alternates) {
      const target = new URL(alternate.href);
      assert.equal(resolve(target.pathname, target.searchParams).status, 200);
    }
  }
});
