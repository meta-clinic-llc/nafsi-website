// Against a local preview only. Public requests and the API are blocked.
// With a failed image the reserved area deliberately remains in place.
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';

const base = new URL(process.env.NAFSI_SITE_BASE || 'http://127.0.0.1:43133');
if (!['127.0.0.1', 'localhost'].includes(base.hostname) || base.protocol !== 'http:' || base.pathname !== '/') throw new Error('Local HTTP preview required');
const articles = [
  { path: '/are-online-therapy-sessions-effective/', title: '.elementor-element-3839ad7' },
  { path: '/ar/هل-جلسات-العلاج-النفسي-عبر-الإنترنت-فع/', title: '.elementor-element-23c8476' },
];
const browser = await chromium.launch();
try {
  // A different article and a legal page must not receive this scoped rule.
  for (const path of ['/10-daily-habits-to-improve-your-mental-health/', '/privacy-policy/']) {
    const response = await fetch(new URL(path, base));
    assert.equal(response.status, 200);
    assert.ok(!(await response.text()).includes('aspect-ratio: 1024 / 804'), `Unexpected reservation on ${path}`);
  }
  for (const article of articles) for (const width of [320, 390, 768, 1440]) for (const fail of [false, true]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, userAgent: width < 768 ? devices['iPhone 13'].userAgent : devices['Desktop Chrome'].userAgent, serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.route('**/*', async route => {
      const request = route.request(); const url = new URL(request.url());
      if (url.origin !== base.origin || url.pathname.startsWith('/api/') || url.pathname.includes('admin-ajax')) return route.abort();
      if (request.resourceType() === 'image') {
        await new Promise(resolve => setTimeout(resolve, 1500));
        if (fail) return route.abort();
      }
      return route.continue();
    });
    try {
      const response = await page.goto(new URL(article.path, base).href, { waitUntil: 'domcontentloaded', timeout: 30000 });
      assert.equal(response.status(), 200);
      await page.waitForTimeout(300);
      const read = () => page.evaluate(selector => {
        const image = document.querySelector('.elementor-element-d904a1d img');
        const container = image.parentElement.parentElement.getBoundingClientRect();
        const title = document.querySelector(selector).getBoundingClientRect();
        return { loaded: image.complete && image.naturalWidth > 0, container: { width: container.width, height: container.height }, titleY: title.y };
      }, article.title);
      const before = await read();
      assert.equal(before.loaded, false, 'image must be pending before comparison');
      await page.waitForFunction(expectedFail => {
        const image = document.querySelector('.elementor-element-d904a1d img');
        return image?.complete && (expectedFail ? !image.naturalWidth : image.naturalWidth > 0);
      }, fail, { timeout: 15000 });
      const after = await read();
      assert.ok(Math.abs(before.container.height - after.container.height) < 1, 'reserved height must remain stable');
      assert.ok(Math.abs(before.titleY - after.titleY) < 1, 'title must stay in place');
      assert.ok(after.container.height > 0, 'space remains reserved even when loading fails');
      assert.ok(Math.abs(after.container.height - after.container.width * 804 / 1024) < 1, 'uses the saved image ratio');
      console.log(`${article.path} ${width}px image ${fail ? 'failed' : 'loaded'}: stable`);
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
