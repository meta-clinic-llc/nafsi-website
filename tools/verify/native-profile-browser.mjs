import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, devices } from 'playwright';
import profiles from '../../content/therapist-slugs.json' with { type: 'json' };
import { therapistHref } from '../../lib/therapist-urls.mjs';

const base = process.env.NAFSI_LOCAL_URL;
if (!base || !['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) throw Error('NAFSI_LOCAL_URL must be local');
const output = process.argv[2];
await mkdir(join(output, 'native-profile-coverage'), { recursive: true });
const report = { base, checkedAt: new Date().toISOString(), checks: [], errors: [], scope: 'Native profile browser coverage only; these captures are not original-site pixel comparisons.' };
const browser = await chromium.launch();
try {
  for (const mobile of [false, true]) {
    const context = await browser.newContext({ viewport: { width: mobile ? 390 : 1440, height: mobile ? 844 : 900 }, userAgent: devices[mobile ? 'iPhone 13' : 'Desktop Chrome'].userAgent, reducedMotion: 'reduce' });
    await context.route('**/*', route => new URL(route.request().url()).origin === base && route.request().method() === 'GET' ? route.continue() : route.abort());
    const page = await context.newPage();
    let errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const profile of profiles) for (const locale of ['en', 'ar']) {
      const path = therapistHref(profile.id, locale);
      const screenshot = `${locale}-${mobile ? 'mobile' : 'desktop'}-${profile.slug}.png`;
      errors = [];
      try {
        const response = await page.goto(base + path, { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts.ready);
        await page.locator('.nf-profile-portrait').evaluate(image => image.decode());
        const bookingArt = await page.locator('.nf-booking-mock[role="img"]').evaluate(mock => {
          const stage = mock.querySelector('.nf-bm-stage[aria-hidden="true"]');
          if (!stage || !mock.getAttribute('aria-label')?.trim() || stage.querySelector('a, button, input, [tabindex]')) return false;
          return ['times', 'calendar'].every(type => {
            const panel = stage.querySelector('svg.nf-bm-' + type);
            if (!panel) return false;
            const active = [...panel.querySelectorAll('use')].filter(el => getComputedStyle(el).display !== 'none');
            if (active.length !== 1) return false;
            const bounds = active[0].getBoundingClientRect();
            return bounds.width > panel.clientWidth * .6 && bounds.height > panel.clientHeight * .5;
          });
        });
        const record = await page.evaluate(() => ({
          h1Count: document.querySelectorAll('h1').length,
          overflow: document.documentElement.scrollWidth > innerWidth,
          legacyWidgets: document.querySelectorAll('[data-elementor-type], [data-widget_type]').length,
          name: document.querySelector('h1')?.textContent,
          biography: Boolean(document.querySelector('.nf-profile-about')?.textContent.length > 30),
          optimizedPortrait: /^\/_next\/image\/?$/.test(new URL(document.querySelector('.nf-profile-portrait').currentSrc).pathname),
          forbiddenText: /Text HOME|291 reviews|October 2026|Martin Kramar|08:00 AM 09:00 AM/.test(document.body.innerText),
        }));
        Object.assign(record, { path, locale, mobile, bookingArt, status: response.status(), pageErrors: [...errors], screenshot });
        if (record.status !== 200 || record.h1Count !== 1 || record.overflow || record.legacyWidgets || !record.biography || !record.optimizedPortrait || !bookingArt || record.forbiddenText || errors.length) report.errors.push({ path, mobile, record });
        await page.screenshot({ path: join(output, 'native-profile-coverage', screenshot), animations: 'disabled' });
        if (mobile) {
          const action = page.locator('.nf-booking-bar');
          await action.waitFor({ state: 'visible', timeout: 3000 });
          await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
          await action.waitFor({ state: 'hidden', timeout: 3000 });
          const bottomGap = await page.locator('.nf-footer').evaluate(footer => innerHeight - footer.getBoundingClientRect().bottom);
          if (Math.abs(bottomGap) > 1) throw Error('Footer offset ' + bottomGap);
          await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
          await action.waitFor({ state: 'visible', timeout: 3000 });
        } else {
          try {
            for (const [width, height, top] of [[768, 1024, 140], [960, 768, 140], [1024, 768, 140], [1024, 600, 64]]) {
              await page.setViewportSize({ width, height });
              const cardFits = await page.locator('.nf-profile-card').evaluate((card, expectedTop) => {
                const bounds = card.getBoundingClientRect();
                const button = card.querySelector('.nf-whatsapp').getBoundingClientRect();
                const grid = card.parentElement;
                const style = getComputedStyle(grid);
                const space = grid.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - parseFloat(style.columnGap);
                return Math.abs(bounds.width - space * 0.3 * 0.95) < 1
                  && parseFloat(getComputedStyle(card).top) === expectedTop
                  && card.scrollWidth <= card.clientWidth + 1 && card.scrollHeight <= card.clientHeight + 1
                  && button.height > 0 && button.top >= 0 && button.bottom <= Math.min(bounds.bottom, innerHeight);
              }, top);
              if (!cardFits) throw Error(`Profile card or booking button out of bounds at ${width}×${height}`);
            }
          } finally {
            await page.setViewportSize({ width: 1440, height: 900 });
          }
        }
        report.checks.push(record);
      } catch (error) { report.errors.push({ path, mobile, error: error.message }); }
    }
    await context.close();
  }
} finally { await browser.close(); }
await writeFile(join(output, 'native-profile-coverage.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ checks: report.checks.length, errors: report.errors }));
process.exitCode = report.errors.length ? 1 : 0;
