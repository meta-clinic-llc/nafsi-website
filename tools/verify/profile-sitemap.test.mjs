import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { resolve } from '../../lib/pages.mjs';
import { updateProfileSitemap } from '../../lib/profile-sitemap.mjs';

const routes = JSON.parse(await readFile('content/site/routes.json', 'utf8'));
const readPage = async key => JSON.parse(await readFile(`content/site/pages/${key}.json`, 'utf8'));

test('saved page sitemap has one validated canonical per existing profile and is reproducible', async () => {
  const xml = await readFile('public/page-sitemap.xml', 'utf8');
  assert.doesNotMatch(xml, /<loc>https:\/\/nafsihealth\.com\/(?:sample-page|meta-pixel-test)\/<\/loc>/);
  assert.equal(await updateProfileSitemap(xml, routes, readPage), xml, 'run tools/source/update-profile-sitemap.mjs after changing profile routes');
  const section = xml.split('<!-- BEGIN NEXT THERAPIST PROFILES -->')[1]?.split('<!-- END NEXT THERAPIST PROFILES -->')[0];
  assert.ok(section);
  const locations = [...section.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1].replaceAll('&amp;', '&'));
  const profiles = Object.entries(routes).filter(([route]) => route.startsWith('/therapist-profile/?') || route.startsWith('/ar/المعالج/?'));
  assert.equal(profiles.length, 50);
  assert.equal(locations.length, profiles.length);
  assert.equal(new Set(locations).size, locations.length);
  const ids = path => profiles.filter(([route]) => route.startsWith(`${path}?`)).map(([route]) => new URL(route, 'https://nafsihealth.com').searchParams.get('id')).sort();
  assert.equal(ids('/therapist-profile/').length, 25);
  assert.deepEqual(ids('/ar/المعالج/'), ids('/therapist-profile/'));
  assert.doesNotMatch(section, /<lastmod>/, 'no unverified dates');
  for (const [route, key] of profiles) {
    const url = new URL(route, 'https://nafsihealth.com');
    assert.equal(resolve(url.pathname, url.searchParams).status, 200, route);
    const page = await readPage(key);
    const canonical = page.head.find(item => item.tag === 'link' && item.attrs?.rel === 'canonical').attrs.href;
    assert.ok(locations.includes(canonical), route);
  }
});

test('sitemap refresh removes only retired test entries and remains idempotent', async () => {
  const saved = await readFile('public/page-sitemap.xml', 'utf8');
  const sample = '\t<url>\n\t\t<loc>https://nafsihealth.com/sample-page/</loc>\n\t\t<lastmod>2026-07-26</lastmod>\n\t</url>\n';
  const pixel = '\t<url>\n\t\t<loc>https://nafsihealth.com/meta-pixel-test/</loc>\n\t\t<lastmod>2026-09-24</lastmod>\n\t</url>\n';
  const withRetired = saved.replace('</urlset>', `${sample}${pixel}</urlset>`);
  const updated = await updateProfileSitemap(withRetired, routes, readPage);
  assert.equal(updated, saved, 'every other entry and generated profile is preserved');
  assert.equal(await updateProfileSitemap(updated, routes, readPage), updated);
});

test('rejects malformed routes, untrusted canonicals, duplicate URLs and broken markers', async () => {
  const base = '<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>';
  const route = '/therapist-profile/?id=123';
  const page = href => ({ head: [{ tag: 'link', attrs: { rel: 'canonical', href } }] });
  for (const href of [
    'https://evil.example/therapist-profile/?id=123',
    'https://nafsihealth.com/therapist-profile/?id=124',
    'https://nafsihealth.com/therapist-profile/?id=123&extra=1',
    'https://nafsihealth.com/therapist-profile/?id=123#fragment',
  ]) await assert.rejects(updateProfileSitemap(base, { [route]: 'p' }, async () => page(href)));
  await assert.rejects(updateProfileSitemap(base, { '/therapist-profile/?id=123&extra=1': 'p' }, async () => page('https://nafsihealth.com/therapist-profile/?id=123')));
  await assert.rejects(updateProfileSitemap(base, { [route]: 'p' }, async () => ({ head: [...page('https://nafsihealth.com/therapist-profile/?id=123').head, ...page('https://nafsihealth.com/therapist-profile/?id=123').head] })));
  await assert.rejects(updateProfileSitemap(base.replace('</urlset>', '\t<!-- BEGIN NEXT THERAPIST PROFILES -->\n</urlset>'), { [route]: 'p' }, async () => page('https://nafsihealth.com/therapist-profile/?id=123')));
  await assert.rejects(updateProfileSitemap(base.replace('</urlset>', '<url><loc>https://nafsihealth.com/therapist-profile/?id=123</loc></url></urlset>'), { [route]: 'p' }, async () => page('https://nafsihealth.com/therapist-profile/?id=123')));
});
