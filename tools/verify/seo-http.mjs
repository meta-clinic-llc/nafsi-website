import { writeFile } from 'node:fs/promises';
import { parse } from 'parse5';
import profiles from '../../content/therapist-slugs.json' with { type: 'json' };
import approvedPageSeo from '../../content/shared/page-seo.json' with { type: 'json' };
import resources from '../../content/shared/emergency-resources.json' with { type: 'json' };
import { getNativePage } from '../../lib/native-content.mjs';
import { sitemapEntries } from '../../lib/site-sitemap.mjs';
import { therapistHref, legacyProfilePaths } from '../../lib/therapist-urls.mjs';

const base = process.env.NAFSI_LOCAL_URL || 'http://127.0.0.1:3217';
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname)) throw new Error('This verification runner is local only');
const destination = process.argv[2];
const results = { base, generatedAt: new Date().toISOString(), pages: [], redirects: [], errors: [] };
const agents = {
  desktop: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
  mobile: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
};
const attribute = (node, name) => node.attrs?.find(item => item.name === name)?.value;
const textOf = node => ['script', 'style'].includes(node.tagName) ? '' : node.value ?? (node.childNodes || []).map(textOf).join('');
function descendants(node, predicate) {
  return [...(predicate(node) ? [node] : []), ...(node.childNodes || []).flatMap(child => descendants(child, predicate))];
}
function check(condition, message) { if (!condition) results.errors.push(message); }
for (const entry of await sitemapEntries()) {
  const path = new URL(entry.url).pathname;
  for (const [device, agent] of Object.entries(agents)) {
    const response = await fetch(base + path, { redirect: 'manual', headers: { 'User-Agent': agent }, signal: AbortSignal.timeout(30000) });
    const html = await response.text();
    const document = parse(html);
    const nodes = descendants(document, node => Boolean(node.tagName));
    const meta = name => nodes.filter(node => node.tagName === 'meta' && attribute(node, 'name') === name).map(node => attribute(node, 'content'));
    const canonicals = nodes.filter(node => node.tagName === 'link' && attribute(node, 'rel') === 'canonical').map(node => attribute(node, 'href'));
    const headings = nodes.filter(node => node.tagName === 'h1').map(node => textOf(node).replace(/\s+/g, ' ').trim());
    const footer = nodes.find(node => attribute(node, 'data-id') === 'b8db114' || attribute(node, 'data-nafsi-footer-contact') !== undefined);
    const legacyLinks = nodes.filter(node => node.tagName === 'a' && /(?:therapist-profile|\/المعالج\/)\/?\?id=/.test(attribute(node, 'href') || '')).map(node => attribute(node, 'href'));
    const schemas = nodes.filter(node => node.tagName === 'script' && attribute(node, 'type') === 'application/ld+json');
    for (const schema of schemas) {
      try { JSON.parse((schema.childNodes || []).map(node => node.value || '').join('')); }
      catch { check(false, path + ': invalid JSON-LD'); }
    }
    const record = { path, device, status: response.status, canonical: canonicals, title: textOf(nodes.find(node => node.tagName === 'title') || {}).trim(), descriptions: meta('description'), h1: headings, robots: response.headers.get('x-robots-tag'), xFrameOptions: response.headers.get('x-frame-options'), permissionsPolicy: response.headers.get('permissions-policy'), legacyLinks };
    results.pages.push(record);
    const approved = approvedPageSeo[decodeURI(path)];
    if (approved) {
      const source = await getNativePage(decodeURI(path));
      const postHeading = source.data?.postTitleText?.replace(/\s+/g, ' ').trim();
      if (!approved.h1) check(postHeading && headings.length === 1 && headings[0] === postHeading, path + ': post title must be the H1');
      record.approvedMetadata = true;
      if (approved.title) check(record.title === approved.title, path + ': approved title mismatch');
      if (approved.description) check(record.descriptions[0] === approved.description, path + ': approved description mismatch');
      if (approved.h1) check(headings.length === 1 && headings[0] === approved.h1, path + ': approved H1 mismatch');
      for (const [key, expected] of [['title', record.title], ['description', record.descriptions[0]]]) {
        const social = nodes.filter(node => node.tagName === 'meta' && attribute(node, 'property') === 'og:' + key);
        check(social.length === 1 && attribute(social[0], 'content') === expected, path + ': Open Graph ' + key + ' mismatch');
        const twitter = meta('twitter:' + key);
        check(twitter.length === 1 && twitter[0] === expected, path + ': Twitter ' + key + ' mismatch');
      }
      if (approved.cardHeading) {
        const cards = nodes.filter(node => attribute(node, 'data-widget_type') === 'theme-post-title.default' || (attribute(node, 'class') || '').split(' ').includes('nf-article-card'));
        record.articleCardHeadings = cards.map(card => descendants(card, node => /^h[1-6]$/.test(node.tagName)).map(node => node.tagName));
        check(cards.length >= 6 && record.articleCardHeadings.every(tags => tags.length === 1 && tags[0] === 'h3'), path + ': article cards must use H3');
      }
    }
    check(response.status === 200, path + ': HTTP ' + response.status);
    check(canonicals.length === 1 && canonicals[0] === entry.url, path + ': canonical mismatch');
    check(record.descriptions.length === 1 && record.descriptions[0].length > 30, path + ': missing description');
    check(headings.length === 1 && Boolean(headings[0]), path + ': expected one meaningful H1');
    check(record.robots === 'noindex, nofollow', path + ': preview indexing protection missing');
    check(record.xFrameOptions === 'SAMEORIGIN' && Boolean(record.permissionsPolicy), path + ': security headers missing');
    check(legacyLinks.length === 0, path + ': old therapist links');
    check(Boolean(footer) && textOf(footer).includes('+971 4 393 0096'), path + ': footer phone');
    const cards = nodes.filter(node => (attribute(node, 'class') || '').split(' ').includes('nf-footer-card'));
    const locale = path.startsWith('/ar/') ? 'ar' : 'en';
    const expected = resources[locale];
    const cardTitle = cards[0] && descendants(cards[0], node => node.tagName === 'h2');
    const action = cards[0] && descendants(cards[0], node => attribute(node, 'class') === 'nf-footer-action');
    record.footerCard = cards.length === 1 && cardTitle.length === 1 && textOf(cardTitle[0]) === expected.heading
      && action.length === 1 && textOf(action[0]) === expected.buttonText && !['', '#'].includes(attribute(action[0], 'href') || '');
    check(record.footerCard, path + ': missing resources card, heading or action');
    check(!/Text HOME|800\s*4673|291 reviews|291 تقييم/.test(textOf(document)), path + ': forbidden stale copy');
  }
}
async function redirect(path, expected) {
  const response = await fetch(base + path, { redirect: 'manual', signal: AbortSignal.timeout(30000) });
  await response.arrayBuffer();
  const rawLocation = response.headers.get('location');
  const location = rawLocation ? new URL(rawLocation, base).pathname + new URL(rawLocation, base).search : null;
  const expectedStatus = expected ? 301 : 404;
  results.redirects.push({ path, status: response.status, location, expected, expectedStatus });
  check(response.status === expectedStatus && (!expected || decodeURI(location || '') === expected), path + ': redirect/status mismatch');
}
for (const profile of profiles) for (const locale of ['en', 'ar']) await redirect(legacyProfilePaths[locale] + '?id=' + profile.id, therapistHref(profile.id, locale));
await redirect('/therapist-profile/', '/therapists/');
await redirect('/ar/المعالج/', '/ar/المعالجون/');
await redirect('/ar/الرئيسية/', '/ar/');
await redirect('/therapists/ayesha-abdulla', '/therapists/ayesha-abdulla/');
await redirect('/therapist-profile/?id=' + profiles[0].id + '&utm_source=qa', therapistHref(profiles[0].id) + '?utm_source=qa');
await redirect('/therapist-profile/?id=unknown', null);
await redirect('/therapists/not-a-real-person/', null);
await redirect('/ar/المعالجون/not-a-real-person/', null);
await redirect('/does-not-exist/', null);
const sitemap = await fetch(base + '/sitemap.xml');
const xml = await sitemap.text();
check(sitemap.status === 200 && [...xml.matchAll(/<loc>/g)].length === 104 && !xml.includes('?id='), 'generated sitemap HTTP response');
const robots = await fetch(base + '/robots.txt');
check((await robots.text()).includes('Disallow: /'), 'robots.txt preview protection');
results.summary = { pages: results.pages.length, approvedPages: results.pages.filter(page => page.approvedMetadata).length, redirects: results.redirects.length, errors: results.errors.length, h1NotOne: results.pages.filter(page => page.h1.length !== 1).length };
if (destination) await writeFile(destination, JSON.stringify(results, null, 2) + '\n');
console.log(JSON.stringify(results.summary));
if (results.errors.length) console.log(JSON.stringify(results.errors));
process.exitCode = results.errors.length ? 1 : 0;
