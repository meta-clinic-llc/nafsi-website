import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, devices } from 'playwright';

const base = process.env.NAFSI_ARCHIVE_TEST_URL;
test('Arabic author page two selects the observed mobile card and preserves desktop', { skip: !base, timeout: 60000 }, async () => {
  const origin = new URL(base);
  assert.ok(['127.0.0.1', 'localhost', '::1'].includes(origin.hostname) && origin.protocol === 'http:');
  const browser = await chromium.launch();
  const order = JSON.parse(await readFile(new URL('../../content/arabic-archive-orders.json', import.meta.url), 'utf8'));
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
        const response = await page.goto(new URL('/ar/author/nareman/page/2/', origin).href, { waitUntil: 'domcontentloaded' });
        assert.equal(response.status(), 200);
        const cards = page.locator('main article');
        assert.equal(await cards.count(), 1);
        assert.equal(await cards.first().getAttribute('id'), mobile ? 'post-2367' : 'post-2347');
        assert.match(await cards.first().locator('h2 a').innerText(), mobile ? /هل جلسات العلاج النفسي/ : /ماذا تفعل عندما يصبح الخوف/);
        const href = decodeURIComponent(await cards.first().locator('h2 a').getAttribute('href'));
        assert.match(href, mobile ? /هل-جلسات-العلاج/ : /ماذا-تفعل-عندما/);
        assert.match(await cards.first().locator('img').getAttribute('src'), mobile ? /Are-Online-Therapy/ : /What-to-do-when-Fomo/);
        {
          const category = await page.goto(new URL('/ar/category/uncategorized-ar/', origin).href, { waitUntil: 'domcontentloaded' });
          assert.equal(category.status(), 200);
          assert.deepEqual(await page.locator('main article').evaluateAll(nodes => nodes.map(node => node.id)), (mobile ? order.uncategorizedMobile : order.uncategorizedDesktop).map(id => `post-${id}`));
          const excerpts = await page.locator('main article').evaluateAll(nodes => Object.fromEntries(nodes.map(node => [node.id, node.innerText.replace(/\s+/g, ' ').trim()])));
          assert.match(excerpts['post-2347'], mobile ? /الإمارات،\s*\[…]$/ : /الإمارات،$/);
          assert.match(excerpts['post-2357'], /مميزات الحزمة$/);
        }
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
});
