// Run against a local built preview: NAFSI_PREVIEW_URL=http://127.0.0.1:43113 node tools/verify/article-back-browser.mjs
// All external requests, API calls, and non-GET requests are blocked.
import { readdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';

const base = new URL(process.env.NAFSI_PREVIEW_URL || 'http://127.0.0.1:43113');
if (base.protocol !== 'http:' || !['127.0.0.1', 'localhost', '::1'].includes(base.hostname) || base.username || base.password || base.pathname !== '/' || base.search || base.hash) {
  throw new Error('Only a plain local HTTP preview is allowed');
}
const directory = new URL('../../content/site/pages/', import.meta.url);
const pages = [];
for (const file of await readdir(directory)) {
  if (!file.endsWith('.json')) continue;
  const page = JSON.parse(await readFile(new URL(file, directory), 'utf8'));
  if (page.template === 'SinglePost1802') pages.push({ route: page.route, locale: 'en' });
  if (page.template === 'SinglePost2384') pages.push({ route: page.route, locale: 'ar' });
}
assert.equal(pages.filter(page => page.locale === 'en').length, 11, 'The observed English article inventory changed');
assert.equal(pages.filter(page => page.locale === 'ar').length, 11, 'The observed Arabic article inventory changed');
const browser = await chromium.launch();
try {
  for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 },
      ...(width === 390 ? { userAgent: devices['iPhone 13'].userAgent, hasTouch: true } : {}), serviceWorkers: 'block' });
    await context.routeWebSocket('**/*', socket => socket.close());
    await context.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== base.origin || request.method() !== 'GET' || url.pathname.startsWith('/api/')) return route.abort();
      return route.continue();
    });
    const page = await context.newPage();
    for (const { route, locale } of pages) {
      const response = await page.goto(new URL(route, base).href, { waitUntil: 'load' });
      assert.equal(response.status(), 200, route);
      // Allow the existing animated preloader and sticky header to settle.
      await page.waitForTimeout(3000);
      const label = locale === 'en' ? 'Back to Articles' : 'العودة إلى المدونات';
      const destination = locale === 'en' ? '/articles/' : '/ar/%D8%A7%D9%84%D9%85%D8%AF%D9%88%D9%86%D8%A7%D8%AA/';
      const link = page.getByRole('link', { name: label, exact: true });
      assert.equal(await link.count(), 1, route);
      assert.equal(await link.getAttribute('href'), destination, route);
      // A normal click detects invisible overlays; a forced click would not.
      await link.click({ timeout: 15000 });
      await page.waitForURL(new URL(destination, base).href);
      const index = await page.request.get(new URL(destination, base).href);
      assert.equal(index.status(), 200, route);
      if (locale === 'en') assert.equal(await page.getByText('Explore Our Latest Insights', { exact: true }).count(), 1, route);
      console.log(JSON.stringify({ width, route, locale, status: response.status(), destination: index.status() }));
    }
    await context.close();
  }
} finally {
  await browser.close();
}
