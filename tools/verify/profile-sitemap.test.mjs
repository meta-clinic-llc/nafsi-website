import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolve, loadPage } from '../../lib/pages.mjs';
import { sitemapEntries, siteSitemap } from '../../lib/site-sitemap.mjs';
import profiles from '../../content/therapist-slugs.json' with { type: 'json' };
import { therapistHref, siteOrigin } from '../../lib/therapist-urls.mjs';

test('generated sitemap contains every canonical public page, including fifty slug profiles', async () => {
  const entries = await sitemapEntries();
  assert.equal(entries.length, 104);
  const urls = entries.map(entry => entry.url);
  assert.equal(new Set(urls).size, urls.length);
  for (const profile of profiles) for (const locale of ['en', 'ar']) assert.ok(urls.includes(new URL(therapistHref(profile.id, locale), siteOrigin).href));
  assert.ok(urls.includes(siteOrigin + '/ar/'));
  for (const entry of entries) {
    const url = new URL(entry.url);
    const route = resolve(url.pathname, url.searchParams);
    assert.equal(route.status, 200);
    assert.equal(url.search, '');
    assert.doesNotMatch(decodeURIComponent(url.pathname), /^\/(?:therapist-profile|ar\/المعالج|ar\/الرئيسية|sample-page|meta-pixel-test|__nafsi-missing__)\//);
    const page = await loadPage(route.key);
    assert.equal(entry.url, page.head.find(item => item.attrs?.rel === 'canonical').attrs.href);
    assert.ok(entry.alternates.some(alternate => alternate.language === 'x-default'));
  }
});

test('generated XML is reproducible and contains neither invented dates nor legacy query links', async () => {
  const xml = await siteSitemap();
  assert.equal(xml, await siteSitemap());
  assert.equal([...xml.matchAll(/<loc>/g)].length, 104);
  assert.doesNotMatch(xml, /<lastmod>|\?id=|audit\.nafsihealth/);
  for (const alias of ['sitemap_index', 'page-sitemap', 'post-sitemap', 'news-sitemap', 'category-sitemap', 'author-sitemap']) {
    assert.equal(resolve('/' + alias + '.xml', new URLSearchParams()).redirect, '/sitemap.xml');
  }
});
