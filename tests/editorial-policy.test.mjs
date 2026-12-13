import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { reviewedText, reviewedBlocks } from '../lib/editorial-policy.mjs';
import { nativeArticle, getNativePage } from '../lib/native-content.mjs';
import { nativeMetadata } from '../lib/native-profile.mjs';
import { sitemapEntries } from '../lib/site-sitemap.mjs';

test('withholds unsourced statistics in English and Arabic without adding a source or retaining empty list items', () => {
  const blocks = [{ tag: 'ul', children: [{ tag: 'li', children: [{ tag: 'p', children: [{ text: '62% considering therapy a “luxury”' }] }] }, { tag: 'li', children: [{ text: '45% يخشون الأحكام الاجتماعية' }] }, { tag: 'li', children: [{ text: 'Existing unaffected text' }] }] }];
  assert.equal(reviewedBlocks(blocks)[0].children.length, 1);
  assert.match(JSON.stringify(reviewedBlocks(blocks)), /Existing unaffected text/);
  assert.match(JSON.stringify(blocks), /62%/);
  assert.equal(reviewedText('Nafsi, the UAE’s first fully licensed online therapy and mental health platform'), 'Nafsi, the online therapy and mental health platform');
});

test('active article text, recommendations and metadata do not reintroduce the disputed statistics or licensing superlative', async () => {
  for (const entry of await sitemapEntries()) {
    const page = await getNativePage(new URL(entry.url).pathname);
    if (!page.data?.bodyBlocks && !page.data?.newsContent) continue;
    assert.doesNotMatch(JSON.stringify({ article: nativeArticle(page), metadata: nativeMetadata(page) }), /68%|62%|45%|UAE’s first fully licensed/);
  }
});

// 2026-12-12: the site owner decided the Next.js home page must match the live WordPress site
// exactly, so the insurance sentence, "24/7" wording, "+1k" reviews row, testimonials counter and
// reviews wall were restored on the home page. This guard encoded the earlier QA hold on those
// claims; it is skipped, not deleted, so the hold can be reinstated by removing `.skip` if QA
// requires it before launch. The emergency-resources and statistics holds are NOT lifted.
test.skip('active homepage withholds unapproved insurance, support and testimonial claims', async () => {
  const home = await readFile('components/native/Home.jsx', 'utf8');
  const hero = await readFile('components/native/Hero.jsx', 'utf8');
  assert.doesNotMatch(home + hero, /Covered by insurance|مشمولة بالتأمين|24\/7 Support|دعم على مدار الساعة|\+1k|thousands of happy|vrtjhfcdwwedd|reviews\[locale\]/);
  assert.match(home, /replace\('24\/7 ', ''\)/);
});
