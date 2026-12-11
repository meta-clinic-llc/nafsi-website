import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, devices } from 'playwright';
import { parseFragment } from 'parse5';

function capturedCards(markup) {
  const attr = (node, name) => node.attrs?.find(attribute => attribute.name === name)?.value;
  const descendants = (node, predicate) => [...(predicate(node) ? [node] : []), ...(node.childNodes || []).flatMap(child => descendants(child, predicate))];
  const textOf = node => (node.value ?? (node.childNodes || []).map(textOf).join('')).replace(/\s+/g, ' ').trim();
  return descendants(parseFragment(markup), node => node.tagName === 'article').map(card => {
    const heading = descendants(card, node => node.tagName === 'h2')[0];
    const link = descendants(heading, node => node.tagName === 'a')[0];
    const portrait = descendants(card, node => node.tagName === 'img')[0];
    return { id: attr(card, 'id'), title: textOf(heading), href: decodeURIComponent(attr(link, 'href')), image: attr(portrait, 'src') };
  });
}

const base = process.env.NAFSI_ARCHIVE_TEST_URL;
test('Arabic author and category cards match the current captured desktop and mobile references', { skip: !base, timeout: 60000 }, async () => {
  const origin = new URL(base);
  assert.ok(['127.0.0.1', 'localhost', '::1'].includes(origin.hostname) && origin.protocol === 'http:');
  const browser = await chromium.launch();
  const observation = JSON.parse(await readFile(new URL('../../source/parity-2026-12-10.json', import.meta.url), 'utf8'));
  try {
    for (const mobile of [true, false]) {
      const context = await browser.newContext({ viewport: { width: mobile ? 390 : 1440, height: 900 }, userAgent: mobile ? devices['iPhone 13'].userAgent : devices['Desktop Chrome'].userAgent, serviceWorkers: 'block' });
      const page = await context.newPage();
      try {
        await page.route('**/*', route => {
          const url = new URL(route.request().url());
          if (url.origin !== origin.origin || url.pathname.startsWith('/api/') || url.pathname.includes('admin-ajax') || route.request().method() !== 'GET') return route.abort();
          return route.continue();
        });
        for (const path of ['/ar/author/nareman/page/2/', '/ar/category/uncategorized-ar/']) {
          const record = observation.pages.find(item => item.path === path);
          assert.ok(record);
          const expected = capturedCards(record[mobile ? 'mobile' : 'desktop']);
          assert.ok(expected.length);
          const response = await page.goto(new URL(path, origin).href, { waitUntil: 'domcontentloaded' });
          assert.equal(response.status(), 200);
          const actual = await page.locator('main article').evaluateAll(cards => cards.map(card => ({
            id: card.id,
            title: card.querySelector('h2').textContent.replace(/\s+/g, ' ').trim(),
            href: decodeURIComponent(card.querySelector('h2 a').getAttribute('href')),
            image: card.querySelector('img').getAttribute('src'),
          })));
          assert.deepEqual(actual, expected, `${path} mobile=${mobile}`);
        }
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
});
