import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium, devices } from 'playwright';

const origin = process.env.NAFSI_LOCAL_URL;
const waitForSwiper = (page, selector) => page.waitForFunction(
  selector => Boolean(document.querySelector(selector)?.swiper?.initialized), selector
);
const scrollTo = (page, y) => page.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), y);

async function swipe(page, track, rtl) {
  const input = await page.context().newCDPSession(page);
  try {
    const box = await track.boundingBox();
    const x = box.x + box.width * (rtl ? .25 : .75);
    const y = box.y + box.height / 2;
    await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (const portion of [0.12, 0.25, 0.42, 0.60]) {
      await input.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x + box.width * portion * (rtl ? 1 : -1), y }],
      });
    }
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } finally {
    await input.detach();
  }
}

const therapistSelector = '.nf-home-carousel-therapists .swiper';
const articleSelector = '.nf-home-carousel-articles:visible .swiper';

test('native homepages keep the responsive geometry, gestures, and navigation after hydration', { skip: !origin, timeout: 120_000 }, async () => {
  assert.ok(['localhost', '127.0.0.1'].includes(new URL(origin).hostname));
  const browser = await chromium.launch();
  try {
    for (const ar of [false, true]) {
      for (const mobile of [false, true]) {
        const page = await browser.newPage({
          ...(mobile ? devices['iPhone 13'] : devices['Desktop Chrome']),
          viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
          reducedMotion: 'reduce',
        });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('console', message => {
          if (message.type() === 'error' && /hydration|minified react error #41[89]/i.test(message.text())) errors.push(message.text());
        });
        const location = new URL(ar ? '/ar/' : '/', origin);
        await page.route('**/*', route => route.request().method() === 'GET' && new URL(route.request().url()).origin === location.origin ? route.continue() : route.abort());
        try {
          const response = await page.goto(location.href);
          assert.equal(response.status(), 200);
          await waitForSwiper(page, therapistSelector);
          const therapist = page.locator(therapistSelector);
          const article = page.locator(articleSelector);
          assert.equal(await page.locator('h1').count(), 1);
          assert.equal(await page.locator('.nf-hero-video').count(), 0);
          assert.equal(await therapist.evaluate(el => el.swiper.params.slidesPerView), mobile ? 1 : 3.2);
          assert.equal(await therapist.evaluate(el => el.swiper.autoplay.running), false);
          assert.equal(await therapist.locator('.nf-therapist-card').first().evaluate(el => el.offsetHeight), mobile ? 230 : 284);
          const articleBox = await article.boundingBox();
          assert.equal(Math.round(articleBox.width), mobile ? 358 : 1312);
          assert.equal(await article.evaluate(el => el.swiper.params.slidesPerView), mobile ? 1 : 4);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth), true);

          const screen = page.viewportSize();
          await scrollTo(page, 300);
          assert.equal(Math.round((await page.locator('.nf-home-hero').boundingBox()).y), 0);
          await scrollTo(page, screen.height + 250);
          await page.waitForSelector('.nf-header[data-on-hero=false]');
          await scrollTo(page, 0);
          await page.waitForSelector('.nf-header[data-on-hero=true]');

          await therapist.scrollIntoViewIfNeeded();
          const nextIndex = await therapist.evaluate(el => (el.swiper.realIndex + 1) % el.swiper.slides.filter(slide => !slide.classList.contains('swiper-slide-duplicate')).length);
          if (mobile) {
            await swipe(page, therapist, ar);
            await page.waitForFunction(({ selector, index }) => document.querySelector(selector).swiper.realIndex === index, { selector: therapistSelector, index: nextIndex });
            assert.equal(await page.locator('.nf-works-mobile article:visible').count(), 4);
            const toggle = page.locator('.nf-menu-toggle');
            const currentScroll = await page.evaluate(() => scrollY);
            await toggle.click();
            const dialog = page.locator('.nf-mobile-dialog[open]');
            await dialog.waitFor();
            assert.equal(await dialog.locator('nav a').count(), 6);
            assert.equal(await dialog.locator('.nf-get-app').getAttribute('href'), 'https://onelink.to/z798kn');
            await page.keyboard.press('Escape');
            await dialog.waitFor({ state: 'hidden' });
            await page.waitForFunction(() => {
              const trigger = document.querySelector('.nf-menu-toggle');
              return trigger.getAttribute('aria-expanded') === 'false' && document.activeElement === trigger;
            });
            assert.equal(await page.evaluate(() => scrollY), currentScroll);
            await toggle.click();
            await dialog.locator('.nf-mobile-menu-close').click();
            await dialog.waitFor({ state: 'hidden' });
            if (ar) {
              await page.setViewportSize({ width: 820, height: 844 });
              assert.equal(await page.locator('.nf-navigation').isVisible(), false);
              await toggle.click();
              await dialog.waitFor();
              await page.setViewportSize({ width: 1024, height: 844 });
              await dialog.waitFor({ state: 'hidden' });
              assert.equal(await page.locator('.nf-navigation').isVisible(), true);
            }
          } else {
            await therapist.press(ar ? 'ArrowLeft' : 'ArrowRight');
            assert.equal(await therapist.evaluate(el => el.swiper.realIndex), nextIndex);
            const step = page.locator('.nf-works-step').nth(1);
            await step.hover();
            await page.waitForSelector('.nf-works-frame[data-active=true] [data-step="2"]');
            assert.equal(await page.locator('.nf-works-graphic').evaluate(el => getComputedStyle(el).position), 'sticky');
          }
          assert.deepEqual(errors, []);
        } finally {
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
});
