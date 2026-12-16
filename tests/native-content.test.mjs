import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { join } from 'node:path';
import { sitemapEntries } from '../lib/site-sitemap.mjs';
import { getNativePage, nativeArticle, nativeCard, nativeLegal, semanticBlocks } from '../lib/native-content.mjs';
import { nativeMetadata } from '../lib/native-profile.mjs';
import { articleImageSources } from '../lib/native-media.mjs';
import listings from '../content/native/listings.json' with { type: 'json' };
import seo from '../content/shared/page-seo.json' with { type: 'json' };
import { reviewedBlocks } from '../lib/editorial-policy.mjs';

const text = nodes => nodes.map(node => Object.hasOwn(node, 'text') ? node.text : text(node.children || [])).join('');
const clean = value => value.replace(/\s+/g, ' ').trim();

async function checkRenditions(data) {
  const sources = articleImageSources(data);
  assert.deepEqual(sources.map(s => s.type), ['image/avif', 'image/webp']);
  for (const { type, sizes, srcSet } of sources) {
    assert.ok(sizes);
    for (const candidate of srcSet.split(', ')) {
      const [url, width] = candidate.split(' ');
      assert.match(url, /^\/media\/uploads\//);
      assert.ok(url.endsWith('.' + type.split('/')[1]));
      assert.match(width, /^\d+w$/);
      await access(join('public', url.replace('/media/', '/wp-content/')));
    }
  }
}

test('all 104 public pages have a native route family and complete metadata', async () => {
  const counts = { home: 0, profiles: 0, directories: 0, articles: 0, news: 0, listings: 0, legal: 0 };
  for (const entry of await sitemapEntries()) {
    const path = decodeURIComponent(new URL(entry.url).pathname);
    const page = await getNativePage(path);
    assert.ok(page, path);
    const metadata = nativeMetadata(page);
    assert.equal(metadata.alternates.canonical, entry.url);
    assert.ok(metadata.title && metadata.description && metadata.alternates.languages['x-default']);
    if (page.profileId) counts.profiles++;
    else if (['/', '/ar/'].includes(path)) counts.home++;
    else if (['/therapists/', '/ar/المعالجون/'].includes(path)) counts.directories++;
    else if (page.data?.bodyBlocks || page.data?.newsContent) {
      const article = nativeArticle(page);
      const source = page.data.newsContent?.bodyBlocks || page.data.bodyBlocks || [];
      assert.equal(clean(text(article.blocks)), clean(text(reviewedBlocks(source))), path + ' article text with explicitly withheld claims removed');
      assert.ok(article.title && article.image.src);
      assert.ok(article.image.width > 0 && article.image.height > 0);
      await access(join('public', article.image.src));
      await checkRenditions(page.data);
      if (article.isNews) {
        for (const card of page.data.cards) await checkRenditions(card);
      }
      assert.doesNotMatch(JSON.stringify(article), /elementor|data-widget|className/);
      assert.ok((article.isNews ? article.newsCards : article.recommendations).length >= 6);
      counts[article.isNews ? 'news' : 'articles']++;
    } else if (listings[path]) counts.listings++;
    else if (['/privacy-policy/', '/terms-conditions/'].includes(path)) {
      const legal = nativeLegal(page);
      assert.equal(legal.heading, seo[path]?.h1 || legal.heading);
      assert.ok(text(legal.blocks).length > 1000);
      counts.legal++;
    } else assert.fail('No native component for ' + path);
  }
  assert.deepEqual(counts, { home: 2, profiles: 50, directories: 2, articles: 22, news: 14, listings: 12, legal: 2 });
});

test('rich content preserves text but strips saved page-builder presentation', () => {
  const blocks = [{ tag: 'h3', attrs: { class: 'elementor-title', style: 'color:red' }, children: [{ text: 'Heading' }] }, { tag: 'p', attrs: {}, children: [{ tag: 'strong', attrs: {}, children: [{ text: 'Exact text.' }] }] }];
  assert.equal(text(semanticBlocks(blocks)), text(blocks));
  assert.equal(semanticBlocks(blocks)[0].tag, 'h2');
  assert.deepEqual(semanticBlocks(blocks)[0].attrs, {});
});

test('news excerpts cannot become fake reading times', () => {
  const card = nativeCard({ title: 'News', href: '/news/', textEditorText: 'The complete news excerpt.', imageSrc: '/image.png' });
  assert.equal(card.readingTime, '');
  assert.equal(card.excerpt, 'The complete news excerpt.');
});

test('repeated observed article links use distinct React keys without dropping source cards', async () => {
  // The home sections live in components/native/home/ since the per-section split.
  for (const name of ['Article', 'home/HomeArticles', 'home/HomeNews', 'Listing']) {
    const source = await readFile('components/native/' + name + '.jsx', 'utf8');
    assert.doesNotMatch(source, /key=\{card\.href\}/);
    assert.match(source, /key=\{card\.href \+ ':' \+ index\}/);
  }
});

test('homepage header changes contrast after the hero and preserves source benefit icons', async () => {
  const header = await readFile('components/native/Header.jsx', 'utf8');
  const styles = await readFile('components/native/home.css', 'utf8');
  const icons = await readFile('components/native/BenefitIcon.jsx', 'utf8');
  const original = await readFile('components/content/ContentP11.jsx', 'utf8');
  assert.match(header, /scrollY <= window\.innerHeight/);
  assert.match(header, /data-on-hero=\{onHero\}/);
  assert.match(styles, /\[data-on-hero=true\] \.nf-header-inner\s*\{\s*color: #fff/);
  assert.doesNotMatch(styles, /\.nf-home \.nf-logo \{ color:white/);
  const data = JSON.parse(icons.slice(icons.indexOf('['), icons.indexOf(';')));
  assert.equal(data.length, 5);
  for (const icon of data) for (const path of icon.paths) assert.ok(original.includes(path));
});

test('responsive archive data retains real cards, pagination, and local images', async () => {
  assert.equal(Object.keys(listings).length, 12);
  for (const [path, listing] of Object.entries(listings)) for (const device of ['desktop', 'mobile']) {
    assert.ok(listing.title);
    const mainListing = ['/articles/', '/ar/المدونات/'].includes(path);
    assert.equal(listing[device].cards.length, path.includes('/page/2/') ? 1 : mainListing ? 9 : 10);
    if (mainListing) assert.notEqual(listing[device].cards[0].title, listing.title);
    for (const card of listing[device].cards) {
      assert.ok(card.title && card.href && card.image.src, path);
      await access(join('public', card.image.src));
      assert.doesNotMatch(card.href, /therapist-profile|\?id=/);
    }
    for (const link of listing[device].pagination) assert.ok(await getNativePage(link.href), link.href);
  }
});

test('pagination covers every article once in each language and layout', () => {
  for (const [path, listing] of Object.entries(listings)) {
    const tail = listings[path + 'page/2/'];
    if (!tail) continue;
    const all = ['desktop', 'mobile'].map(device => {
      const links = [...listing[device].cards, ...tail[device].cards].map(card => decodeURIComponent(card.href));
      assert.equal(new Set(links).size, 11, path + ' ' + device);
      assert.ok(links.every(link => link.startsWith('/ar/') === path.startsWith('/ar/')), path);
      return new Set(links);
    });
    assert.deepEqual(all[0], all[1], path);
  }
});

test('active native components do not import legacy renderers or captured HTML', async () => {
  async function files(directory) { return (await Promise.all((await readdir(directory, { withFileTypes: true })).map(entry => entry.isDirectory() ? files(join(directory, entry.name)) : join(directory, entry.name)))).flat(); }
  const paths = [...await files('components/native'), ...await files('app')].filter(path => /\.[cm]?jsx?$/.test(path));
  for (const path of paths) {
    const source = await readFile(path, 'utf8');
    assert.doesNotMatch(source, /from\s+['"][^'"]*components\/(?:content|templates|site)\//, path);
    assert.doesNotMatch(source, /data-elementor|data-widget_type|className=["']elementor|jquery|elementor\/assets/, path);
    for (const match of source.matchAll(/dangerouslySetInnerHTML/g)) assert.match(source.slice(Math.max(0, match.index - 45), match.index), /application\/ld\+json/, path + ': HTML injection other than JSON-LD');
  }
  await assert.rejects(access('pages/[[...slug]].jsx'));
  await assert.rejects(access('pages/_document.jsx'));
});
