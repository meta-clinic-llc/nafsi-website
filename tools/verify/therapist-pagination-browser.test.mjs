import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';

// The local Next server must be started with NODE_OPTIONS=--import=<absolute
// path to therapist-pagination-fixture.mjs> so SSR never calls the real API.
const base = process.env.NAFSI_PAGINATION_TEST_URL;
test('directory opens and moves between synthetic pages in both languages', { skip: !base, timeout: 60000 }, async () => {
  const origin = new URL(base);
  assert.equal(origin.protocol, 'http:');
  assert.ok(['127.0.0.1', 'localhost', '::1'].includes(origin.hostname));
  const browser = await chromium.launch({ args: ['--disable-background-networking', '--disable-preconnect', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1'] });
  try {
    for (const lang of ['en', 'ar']) for (const mobile of [true, false]) {
      const context = await browser.newContext({ viewport: { width: mobile ? 390 : 1440, height: 900 }, userAgent: mobile ? devices['iPhone 13'].userAgent : devices['Desktop Chrome'].userAgent, serviceWorkers: 'block' });
      try {
        await context.routeWebSocket('**/*', socket => socket.close());
        await context.route('**/*', route => {
          const req = route.request(), url = new URL(req.url());
          if (url.origin !== origin.origin || req.method() !== 'GET' || url.pathname.startsWith('/api/') || url.pathname.includes('admin-ajax')) return route.abort();
          return route.continue();
        });
        const page = await context.newPage();
        const url = new URL(lang === 'en' ? '/therapists/' : '/ar/المعالجون/', origin);
        if (lang === 'en') {
          assert.equal((await page.goto(origin.href, { waitUntil: 'load' })).status(), 200);
          const homeLink = page.locator('a[href="/therapists/"]:visible').first();
          assert.equal(await homeLink.count(), 1);
          await Promise.all([page.waitForURL(url.href), homeLink.click()]);
          assert.equal(await page.locator('.therapists-grid .therapist-card-link').count(), 20);
          const redirect = await page.request.get(new URL('/therapists?view_size=20', origin).href, { maxRedirects: 0 });
          assert.equal(redirect.status(), 301);
          assert.equal(redirect.headers().location, '/therapists/?view_size=20');
        }
        const response = await page.goto(url.href, { waitUntil: 'load' });
        assert.equal(response.status(), 200);
        const cards = page.locator('.therapists-grid .therapist-card-link');
        assert.equal(await cards.count(), 20);
        assert.equal(await cards.first().getAttribute('data-id'), 'test1');
        assert.equal(await cards.last().getAttribute('data-id'), 'test20');
        const nav = page.locator('.therapists-pagination');
        const next = nav.getByRole('link', { name: lang === 'en' ? 'Next' : 'التالي', exact: true });
        await Promise.all([page.waitForURL(/therapists_page=2/), next.click()]);
        assert.equal(await cards.count(), 5);
        assert.equal(await cards.first().getAttribute('data-id'), 'test21');
        assert.equal(await cards.last().getAttribute('data-id'), 'test25');
        assert.equal(await nav.locator('[aria-current="page"]').textContent(), '2');
        const previous = nav.getByRole('link', { name: lang === 'en' ? 'Previous' : 'السابق', exact: true });
        await Promise.all([page.waitForURL(/therapists_page=1/), previous.click()]);
        assert.equal(await cards.count(), 20);
        assert.equal(await cards.first().getAttribute('data-id'), 'test1');
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
});
