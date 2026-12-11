import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';

const base = process.env.NAFSI_PAGINATION_TEST_URL;
test('native directory exposes all 25 upstream fixtures and filters without document navigation', { skip: !base, timeout: 60000 }, async () => {
  const origin = new URL(base);
  assert.equal(origin.protocol, 'http:');
  assert.ok(['127.0.0.1', 'localhost', '::1'].includes(origin.hostname));
  const browser = await chromium.launch();
  try {
    for (const locale of ['en', 'ar']) for (const mobile of [true, false]) {
      const context = await browser.newContext({ viewport: { width: mobile ? 390 : 1440, height: 900 }, userAgent: devices[mobile ? 'iPhone 13' : 'Desktop Chrome'].userAgent, serviceWorkers: 'block' });
      try {
        await context.route('**/*', route => new URL(route.request().url()).origin === origin.origin && route.request().method() === 'GET' ? route.continue() : route.abort());
        const page = await context.newPage();
        const url = new URL(locale === 'en' ? '/therapists/' : '/ar/المعالجون/', origin);
        let navigations = 0;
        page.on('request', request => { if (request.isNavigationRequest() && request.frame() === page.mainFrame()) navigations++; });
        assert.equal((await page.goto(url.href, { waitUntil: 'networkidle' })).status(), 200);
        const cards = page.locator('.nf-therapist-card');
        assert.equal(await cards.count(), 25);
        assert.equal(await cards.first().getAttribute('data-therapist-id'), 'test1');
        assert.equal(await cards.last().getAttribute('data-therapist-id'), 'test25');
        assert.equal(await page.locator('[data-therapist-id="test24"] .nf-card-rating').count(), 0);
        assert.equal(await page.locator('a.nf-therapist-card').count(), 0);
        const initial = navigations;
        await page.locator('#nf-therapist-search').fill(locale === 'en' ? 'Person25' : 'شخص 25');
        await page.waitForURL(address => address.searchParams.has('q'));
        assert.equal(await cards.count(), 1);
        assert.equal(await cards.first().getAttribute('data-therapist-id'), 'test25');
        assert.equal(navigations, initial);
        await page.goBack({ waitUntil: 'networkidle' });
        assert.equal(await cards.count(), 25);
        assert.equal(navigations, initial);
        const legacyPage = new URL(url);
        legacyPage.searchParams.set(locale === 'en' ? 'therapists_page' : 'therapist_page', '2');
        assert.equal((await page.goto(legacyPage.href, { waitUntil: 'networkidle' })).status(), 200);
        assert.equal(await cards.count(), 25);
        const redirect = await page.request.get(new URL('/therapists?view_size=20', origin).href, { maxRedirects: 0 });
        assert.equal(redirect.status(), 301);
        assert.equal(redirect.headers().location, '/therapists/?view_size=20');
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
});
