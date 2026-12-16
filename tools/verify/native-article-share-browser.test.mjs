import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import articles from '../../content/native/home-articles.json' with { type: 'json' };
import back from '../../content/shared/article-back-link.json' with { type: 'json' };

const base = process.env.NAFSI_LOCAL_URL || process.env.BASE_URL;
for (const locale of ['en', 'ar']) {
  const ar = locale === 'ar';
  test(locale + ' article shares via React, handles clipboard errors and returns to its own archive', { skip: !base, timeout: 45000 }, async () => {
    assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname));
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', e => errors.push(String(e)));
      await page.route('**/*', route => {
        const r = route.request();
        if (r.resourceType() === 'script' && !new URL(r.url()).pathname.startsWith('/_next/')) errors.push(r.url());
        return r.method() === 'GET' && new URL(r.url()).origin === new URL(base).origin ? route.continue() : route.abort();
      });
      await page.addInitScript(() => {
        window.__copies = [];
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => {
          if (window.__failClipboard) throw Error('clipboard denied');
          window.__copies.push(value);
        } } });
      });
      const article = new URL(articles[locale].desktop[1].href, base);
      await page.goto(article.href, { waitUntil: 'load' });
      await page.waitForFunction(() => document.querySelector('.nf-home-carousel-recommended .swiper')?.swiper?.initialized);
      const share = page.locator('.nf-share');
      const original = ar ? 'مشاركة' : 'share';
      const label = share.getByRole('status');
      assert.equal(await label.textContent(), original);
      await share.click();
      await share.getByText(ar ? 'تم النسخ!' : 'Copied!', {exact: true}).waitFor();
      await share.click();
      assert.deepEqual(await page.evaluate(() => window.__copies), [article.href, article.href]);
      await share.getByText(original, { exact: true }).waitFor({ timeout: 4000 });
      await page.evaluate(() => { window.__failClipboard = true; });
      await share.click();
      await share.getByText(ar ? 'تعذّر النسخ' : 'Unable to copy', { exact: true }).waitFor();
      assert.equal(await page.evaluate(() => window.__copies.length), 2);
      await page.evaluate(() => {
        window.__failClipboard = false;
        const node = document.createElement('button');
        node.id = 'share-button';
        node.textContent = 'Other';
        document.body.appendChild(node);
      });
      await page.locator('#share-button').click();
      assert.equal(await page.evaluate(() => window.__copies.length), 2);
      const track = page.locator('.nf-home-carousel-recommended:visible .swiper');
      const start = await track.evaluate(e => e.swiper.realIndex);
      await track.press(ar ? 'ArrowLeft' : 'ArrowRight');
      assert.equal(await track.evaluate(e => e.swiper.realIndex), start + 1);
      await track.press(ar ? 'ArrowRight' : 'ArrowLeft');
      assert.equal(await track.evaluate(e => e.swiper.realIndex), start);
      for (const [width, count] of [[768, 2], [1023, 2], [1024, 3], [1025, 3], [1200, 3]]) {
        await page.setViewportSize({ width, height: 900 });
        await page.waitForFunction(expected => {
          const slider = document.querySelector('.nf-content-desktop .nf-home-carousel-recommended .swiper');
          return slider?.swiper?.params.slidesPerView === expected && slider.swiper.width === slider.clientWidth;
        }, count, { timeout: 3000 });
        const panel = await page.locator('.nf-recommendations-panel').boundingBox();
        const hero = await page.locator('.nf-article-hero').boundingBox();
        for (const box of [panel, hero]) {
          assert.equal(box.x, 64, locale + ' left inset at ' + width);
          assert.equal(box.width, width - 128, locale + ' article width at ' + width);
        }
      }
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator('.nf-article-back').click();
      await page.waitForURL(new URL(back[locale].href, base).href);
      assert.equal(await page.locator('h1').count(), 1);
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  });
}
