// Run against a local build: NAFSI_PREVIEW_URL=http://127.0.0.1:43113 node tools/verify/mobile-header-browser.mjs
// The browser blocks all external URLs, API calls, and non-GET requests.
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';

const base = new URL(process.env.NAFSI_PREVIEW_URL || 'http://127.0.0.1:43113');
if (base.protocol !== 'http:' || !['127.0.0.1', 'localhost', '::1'].includes(base.hostname) || base.username || base.password || base.pathname !== '/' || base.search || base.hash) {
  throw new Error('Only a plain local HTTP preview is allowed');
}
const cases = [
  ['/10-daily-habits-to-improve-your-mental-health/', false],
  ['/articles/', false],
  ['/news/the-art-of-saying-no/', false],
  ['/privacy-policy/', false],
  ['/therapist-profile/?id=6ade6dcace2302c21fb79967', false],
  ['/10-daily-habits-to-improve-your-mental-health/', true],
  ['/articles/', true],
];
const browser = await chromium.launch();
try {
  for (const [route, scrolled] of cases) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 },
      userAgent: devices['iPhone 13'].userAgent, hasTouch: true, serviceWorkers: 'block' });
    await context.routeWebSocket('**/*', socket => socket.close());
    await context.route('**/*', interceptor => {
      const request = interceptor.request();
      const url = new URL(request.url());
      if (url.origin !== base.origin || request.method() !== 'GET' || url.pathname.startsWith('/api/')) return interceptor.abort();
      return interceptor.continue();
    });
    const page = await context.newPage();
    async function open() {
      const response = await page.goto(new URL(route, base).href, { waitUntil: 'load' });
      assert.equal(response.status(), 200, route);
      await page.waitForTimeout(3000);
      if (scrolled) {
        await page.evaluate(() => window.scrollTo(0, 1200));
        await page.waitForTimeout(1000);
      }
    }
    await open();
    const logo = page.locator('.elementor-1790 .elementor-element-3a3c227 a:visible').first();
    assert.equal(await logo.getAttribute('href'), '/');
    // Use an actual click, not a forced click, to catch transparent overlays.
    await logo.click({ timeout: 10000 });
    await page.waitForURL(base.href);
    await open();
    await page.locator('.elementor-1790 .elementor-element-71a85ca a:visible').first().click({ timeout: 10000 });
    const popup = page.locator('.dialog-widget:visible');
    await popup.waitFor({ state: 'visible' });
    await popup.getByRole('link', { name: 'Home', exact: true }).click({ timeout: 10000 });
    await page.waitForURL(base.href);
    console.log(JSON.stringify({ route, scrolled, logo: 'navigated home', menu: 'opened and navigated home' }));
    await context.close();
  }
} finally {
  await browser.close();
}
