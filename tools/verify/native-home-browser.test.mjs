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

async function checkHeaderGlass(page) {
  const style = await page.locator('.nf-header').evaluate(header => {
    const band = getComputedStyle(header, '::before');
    return [band.position, band.top, band.height, band.backdropFilter, band.maskImage, band.pointerEvents, band.display];
  });
  assert.deepEqual(style.slice(0, 4), ['fixed', '0px', '137px', 'blur(25px)']);
  assert.match(style[4], /55%.*(?:rgba\(0, 0, 0, 0\)|transparent)/);
  assert.equal(style[5], 'none');
  assert.notEqual(style[6], 'none');
}

async function checkIllustrations(page, mobile) {
  const panel = page.locator(mobile ? '.nf-works-mobile' : '.nf-works-graphic');
  if (!mobile) await page.locator('.nf-works-step button').nth(3).focus();
  await panel.locator('.nf-works-mood-faces').scrollIntoViewIfNeeded();
  const images = await panel.locator('.nf-works-mood-faces img, .nf-works-call img, .nf-works-mood-streak img')
    .evaluateAll(async elements => Promise.all(elements.map(async image => {
      image.loading = 'eager';
      await image.decode();
      return image.currentSrc.startsWith('data:image/png;base64,') ? 'inline' : new URL(image.currentSrc).pathname;
    })));
  assert.equal(images.filter(s => s === 'inline').length, 2);
  const faces = images.filter(s => s !== 'inline');
  assert.equal(faces.length, 5);
  assert.equal(new Set(faces).size, 3);
  assert.ok(faces.every(s => /^\/native\/mood-(delighted|neutral|smile)\.webp$/.test(s)));
}

test('article menus use the correct backdrop and the Arabic logo stays aligned during hover', { skip: !origin, timeout: 60_000 }, async () => {
  const base = new URL(origin);
  assert.ok(['localhost', '127.0.0.1'].includes(base.hostname));
  const browser = await chromium.launch();
  try {
    for (const path of ['/articles/', '/ar/المدونات/']) {
      const ar = path.startsWith('/ar/');
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
      await page.route('**/*', route => route.request().method() === 'GET' && new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
      await page.goto(new URL(path, base).href);
      await page.evaluate(() => document.fonts.ready);
      const toggle = page.locator('.nf-menu-toggle');
      const dialog = page.locator('.nf-mobile-dialog');
      for (const y of [0, 330]) {
        await scrollTo(page, y);
        assert.equal((await toggle.boundingBox()).width, 44);
        await toggle.click();
        await dialog.waitFor({ state: 'visible' });
        const backdrop = await dialog.evaluate(el => getComputedStyle(el, '::backdrop').backgroundColor);
        assert.equal(backdrop, ar ? 'rgba(0, 0, 0, 0.8)' : 'rgba(0, 0, 0, 0)');
        const panel = dialog.locator('.nf-mobile-menu');
        assert.equal((await panel.boundingBox()).height, 498);
        assert.equal(await panel.evaluate(el => getComputedStyle(el).backgroundImage.includes('0.88')), ar);
        await dialog.locator('.nf-mobile-menu-close').click();
        await dialog.waitFor({ state: 'hidden' });
        assert.equal(await page.evaluate(() => scrollY), y);
      }
      await page.setViewportSize({ width: 1440, height: 900 });
      await scrollTo(page, 0);
      const logo = page.locator('.nf-logo');
      const mark = logo.locator('svg');
      const rest = ar ? 1326 : 64;
      assert.equal((await mark.boundingBox()).x, rest);
      await mark.hover();
      await page.waitForFunction(x => document.querySelector('.nf-logo[data-word=in] svg')?.getBoundingClientRect().x === x, ar ? 1216 : rest);
      assert.equal((await logo.locator('.nf-logo-word').boundingBox()).x, ar ? 1246 : 94);
      await page.mouse.move(720, 300);
      await page.waitForFunction(x => document.querySelector('.nf-logo[data-word=out] svg')?.getBoundingClientRect().x === x, rest);
      await page.close();
    }
  } finally { await browser.close(); }
});

test('tablet controls stay outside the directory and close the menu on desktop', { skip: !origin, timeout: 60_000 }, async () => {
  const base = new URL(origin);
  assert.ok(['localhost', '127.0.0.1'].includes(base.hostname));
  const browser = await chromium.launch();
  try {
    for (const path of ['/therapists/', '/ar/المعالجون/']) {
      const page = await browser.newPage({ viewport: { width: 768, height: 1024 }, reducedMotion: 'reduce' });
      await page.route('**/*', route => route.request().method() === 'GET' && new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
      await page.goto(new URL(path, base).href);
      const toggle = page.locator('.nf-menu-toggle');
      const dialog = page.locator('#nf-mobile-navigation');
      for (const width of [768, 820, 1024]) {
        await page.setViewportSize({ width, height: 850 });
        await scrollTo(page, 0);
        assert.equal((await page.locator('main').boundingBox()).y, 0);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
        await page.waitForSelector('.nf-header[data-at-top=true]', { state: 'attached' });
        await page.evaluate(() => document.fonts.ready);
        const clipped = await page.locator('.nf-dc-meta > span').evaluateAll(items => items.filter(item => {
          const meta = item.parentElement.getBoundingClientRect();
          const box = item.getBoundingClientRect();
          return box.right > meta.right + .5 || box.left < meta.left - .5;
        }).map(item => item.innerText));
        assert.deepEqual(clipped, [], path + ' language columns at ' + width);
        if (path.startsWith('/ar/') && width === 1024) {
          const labels = page.locator('.nf-dc-meta > span:last-child');
          assert.ok(await labels.count());
          assert.ok(await labels.evaluateAll(items => items.every(el =>
            getComputedStyle(el).whiteSpace === 'normal' && getComputedStyle(el).flexShrink === '1'
          )), 'Arabic language lists may wrap within their card');
        }
        const bar = page.locator('.nf-header-inner');
        await page.evaluate(() => document.activeElement?.blur());
        assert.equal(await bar.evaluate(el => getComputedStyle(el).opacity), '0');
        assert.equal(await toggle.evaluate(el => getComputedStyle(el).pointerEvents), 'none');
        await toggle.focus();
        assert.equal(await bar.evaluate(el => getComputedStyle(el).opacity), '1');
        await page.evaluate(() => document.activeElement.blur());
        await scrollTo(page, 36);
        await page.waitForSelector('.nf-header[data-at-top=false]', { state: 'attached' });
        assert.equal(await bar.evaluate(el => getComputedStyle(el).opacity), '1');
        for (const locator of [toggle, page.locator('.nf-header .nf-logo')]) {
          const box = await locator.boundingBox();
          assert.ok(box && (box.x >= width - 64 || box.x + box.width <= 64));
          await locator.click({ trial: true });
        }
        await page.locator('.nf-filter-open').click({ trial: true });
        await toggle.click();
        await dialog.waitFor();
        assert.ok(await dialog.locator('nav a:visible').count() >= 5);
        await dialog.locator('.nf-mobile-menu-close').click();
        await dialog.waitFor({ state: 'hidden' });
        await toggle.click();
        await dialog.waitFor();
        await page.setViewportSize({ width: 1025, height: 850 });
        await dialog.waitFor({ state: 'hidden' });
        assert.equal(await toggle.isVisible(), false);
        assert.equal(await page.locator('.nf-navigation a:first-child').isVisible(), true);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test('homepage preserves the mobile review row, tablet FAQ and sticky phone spacing', { skip: !origin, timeout: 60_000 }, async () => {
  const base = new URL(origin);
  assert.ok(['localhost', '127.0.0.1'].includes(base.hostname));
  const browser = await chromium.launch({ channel: 'chromium' });
  try {
    for (const path of ['/', '/ar/']) {
      const page = await browser.newPage({ reducedMotion: 'reduce', serviceWorkers: 'block' });
      await page.route('**/*', route => route.request().method() === 'GET' && new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
      await page.goto(new URL(path, base).href);
      for (const width of [320, 390, 768, 820, 960, 983, 984, 1024, 1025, 1151, 1200, 1280, 1366, 1440, 1512, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        await scrollTo(page, 0);
        await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        });
        if (width >= 768 && width <= 1366) {
          const hero = await page.evaluate(() => {
            const heading = document.querySelector('.nf-hero-headline');
            const bounds = heading.getBoundingClientRect();
            // Measure the painted value, excluding the clipped screen reader text inside dd.
            const counters = document.querySelectorAll('.nf-hero-summary .nf-home-counters :is(dt, .nf-counter-value)');
            const nav = document.querySelector('.nf-header .nf-navigation').getBoundingClientRect();
            return {
              font: getComputedStyle(heading).fontSize,
              inset: Math.min(bounds.x, innerWidth - bounds.right),
              countersFit: [...counters].every(node => {
                const range = document.createRange();
                range.selectNodeContents(node);
                const row = node.closest('dl').getBoundingClientRect();
                return [...range.getClientRects()].every(rect => rect.left >= Math.max(0, row.left - .5) && rect.right <= Math.min(innerWidth, row.right + .5));
              }),
              navWidth: nav.width,
            };
          });
          assert.equal(hero.font, path === '/' ? '76px' : '78px');
          assert.equal(hero.inset, 64);
          assert.ok(hero.countersFit, path + ' counters visible at ' + width);
          if (width <= 1024 && path === '/ar/') {
            for (const selector of ['.nf-logo', '.nf-menu-toggle', '.nf-language', '.nf-get-app']) {
              await page.locator('.nf-header-inner ' + selector).click({ trial: true, timeout: 3000 });
            }
          }
          if (width >= 1025) assert.equal(hero.navWidth, path === '/' ? 770 : 800);
          else assert.equal(await page.locator('.nf-header-inner').evaluate(el => getComputedStyle(el).opacity), path === '/' ? '0' : '1');
        }
        if (width < 768) {
          const proof = page.locator('.nf-download-proof-mobile');
          const rating = await proof.locator('.nf-download-rating').boundingBox();
          const faces = await proof.locator('.nf-download-avatars').boundingBox();
          assert.equal(rating.y >= faces.y + faces.height - .5, width === 320);
        } else if (width <= 1024 && path === '/') {
          const layout = await page.locator('.nf-faq-intro h2').evaluate(element => {
            const range = document.createRange();
            range.selectNodeContents(element);
            const right = Math.max(...[...range.getClientRects()].map(rect => rect.right));
            return { right, left: document.querySelector('.nf-faq-questions details').getBoundingClientRect().left,
              height: element.getBoundingClientRect().height };
          });
          assert.ok(layout.right < layout.left);
          assert.equal(layout.height, width <= 820 ? 325 : 195, "FAQ height at " + width);
        } else if (width >= 1440) {
          await scrollTo(page, 3360);
          const phone = await page.locator('.nf-works-frame[data-active=true] .nf-works-phone').boundingBox();
          const title = await page.locator('.nf-download-copy h2').first().boundingBox();
          const gap = title.y - phone.y - phone.height;
          const expected = { 1440: 118, 1512: 85, 1920: 15 }[width];
          assert.ok(Math.abs(gap - expected) < 1, path + ' ' + width + ' phone clearance ' + gap);
        }
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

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
          const menuBrand = page.locator('.nf-mobile-menu-home img');
          const brandSource = await menuBrand.getAttribute('src');
          if (mobile) {
            await menuBrand.evaluate(img => img.decode());
            assert.equal(await menuBrand.evaluate(img => getComputedStyle(img).filter), 'brightness(0) invert(1)');
          }
          await checkHeaderGlass(page);
          await scrollTo(page, 300);
          assert.equal(Math.round((await page.locator('.nf-home-hero').boundingBox()).y), 0);
          await scrollTo(page, screen.height + 250);
          await page.waitForSelector('.nf-header[data-on-hero=false]');
          if (mobile) {
            assert.equal(await menuBrand.getAttribute('src'), brandSource);
            assert.ok(await menuBrand.evaluate(img => img.complete && img.naturalWidth === 102 && getComputedStyle(img).filter === 'none'));
          }
          await checkHeaderGlass(page);
          await checkIllustrations(page, mobile);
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
            for (const width of [768, 820, 1024]) {
              await page.setViewportSize({ width, height: 844 });
              assert.equal(await toggle.isVisible(), true);
              assert.equal(await page.locator('.nf-navigation .nf-language').isVisible(), ar);
              assert.equal(await page.locator('.nf-navigation a:first-child').isVisible(), false);
              await toggle.click();
              await dialog.waitFor();
              assert.equal(await dialog.locator('nav a:visible').count(), 6);
              await page.setViewportSize({ width: 1025, height: 844 });
              await dialog.waitFor({ state: 'hidden' });
              assert.equal(await page.locator('.nf-navigation a:first-child').isVisible(), true);
              assert.equal(await toggle.isVisible(), false);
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
