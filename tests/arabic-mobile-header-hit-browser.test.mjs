import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { arabicMobileHeaderHitTargetCss } from '../lib/arabic-mobile-header-fix.mjs';

// Run against an explicitly supplied, already built local server. No API calls,
// third-party traffic, newsletter submissions, or remote navigation are made.
const base = process.env.NAFSI_HEADER_TEST_URL;
const pages = [
  '/ar/%D8%A7%D9%84%D8%B1%D8%A6%D9%8A%D8%B3%D9%8A%D8%A9/',
  '/ar/%D8%A7%D9%84%D9%85%D8%AF%D9%88%D9%86%D8%A7%D8%AA/',
];

test('Arabic mobile logo and menu are clickable without changing the header image', { skip: !base, timeout: 180_000 }, async () => {
  assert.ok(['127.0.0.1', 'localhost', '::1'].includes(new URL(base).hostname), 'Only a local preview may be tested');
  const browser = await chromium.launch({ headless: true });
  try {
    for (const path of pages) for (const width of [320, 390, 767]) for (const scroll of [0, 600]) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, userAgent: devices['iPhone 13'].userAgent, serviceWorkers: 'block' });
      try {
        await page.route('**/*', route => {
          const url = new URL(route.request().url());
          if (!['127.0.0.1', 'localhost', '::1'].includes(url.hostname) || url.pathname.startsWith('/api/') || route.request().method() !== 'GET') return route.abort();
          return route.continue();
        });
        await page.goto(new URL(path, base).href, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(1000);
        if (scroll) { await page.evaluate(y => window.scrollTo(0, y), scroll); await page.waitForTimeout(600); }
        const header = page.locator('header').first();
        const logo = page.locator('header a[aria-label="نفسي هيلث، الصفحة الرئيسية"]:visible').first();
        const menu = page.locator('header a[aria-label="فتح القائمة"]:visible').first();
        const style = page.locator('style[data-nafsi-arabic-header-fix]');
        assert.equal(await style.count(), 1, `missing Arabic fix on ${path}`);
        assert.equal(await style.textContent(), arabicMobileHeaderHitTargetCss);
        const before = PNG.sync.read(await header.screenshot({ animations: 'disabled' }));
        await style.evaluate(node => { node.media = 'not all'; });
        const withoutFix = PNG.sync.read(await header.screenshot({ animations: 'disabled' }));
        await style.evaluate(node => { node.media = ''; });
        assert.equal(before.width, withoutFix.width); assert.equal(before.height, withoutFix.height);
        assert.equal(pixelmatch(before.data, withoutFix.data, null, before.width, before.height, { threshold: 0.1 }), 0, `${path} ${width} scroll ${scroll}`);
        assert.equal(await logo.evaluate(element => { const box = element.getBoundingClientRect(); const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2); return hit === element || element.contains(hit); }), true, `${path} ${width} scroll ${scroll}`);
        await menu.click({ timeout: 5000 });
        assert.equal(await page.locator('.elementor-popup-modal:visible').count(), 1);
        await page.locator('.elementor-popup-modal:visible .dialog-close-button').click({ timeout: 5000 });
        await page.waitForTimeout(500);
        assert.equal(await page.locator('.elementor-popup-modal:visible').count(), 0);
        await logo.click({ timeout: 5000 });
        assert.equal(decodeURIComponent(new URL(page.url()).pathname), '/ar/الرئيسية/');
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
});
