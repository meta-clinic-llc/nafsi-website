import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium, devices } from 'playwright';
import resources from '../../content/shared/emergency-resources.json' with { type: 'json' };
import contact from '../../content/shared/footer-contact.json' with { type: 'json' };

const origin = process.env.NAFSI_LOCAL_URL;
// Captured WordPress card bounds, in CSS pixels after the fonts have loaded.
const bounds = [
  // viewport, card width, card heights (EN/AR), form offsets (EN/AR)
  [320, 288, 289.8, 309.59, 198.78, 187.39],
  [360, 328, 289.8, 309.59, 198.78, 187.4],
  [375, 343, 270, 270.8, 142.39, 187.39],
  [390, 358, 251, 270.8, 142.39, 152.39],
  [768, 248, 417.97, 461.86, 602, 425],
  [820, 268.8, 417.97, 391.97, 530, 425],
  [1024, 350.39, 342.88, 365.97, 425, 353],
  [1025, 350.8, 342.88, 365.97, 425, 353],
  [1152, 401.59, 319.78, 342.88, 425, 353],
  [1200, 420.8, 319.78, 342.88, 425, 353],
  [1280, 452.8, 319.78, 316.88, 425, 353],
  [1366, 487.19, 293.78, 293.78, 353, 353],
  [1440, 516.8, 293.78, 293.78, 281, 353],
  [1920, 606.39, 293.78, 293.78, 281, 281],
];

async function checkSpacing(page, locale, width, expectedOffset) {
  const positions = await page.locator('footer.nf-footer').evaluate(footer => {
    const rect = selector => footer.querySelector(selector).getBoundingClientRect();
    const gap = (a, b) => Math.round((rect(b).top - rect(a).bottom) * 100) / 100;
    const mobile = innerWidth < 768;
    const boxes = [...footer.querySelectorAll('.nf-footer-bottom > *')].map(el => el.getBoundingClientRect())
      .sort((a, b) => mobile ? a.top - b.top : a.left - b.left);
    return {
      bottomGaps: boxes.slice(1).map((box, i) => mobile ? box.top - boxes[i].bottom : box.left - boxes[i].right),
      form: rect('form').top - footer.getBoundingClientRect().top,
      left: [
        gap('.nf-footer-intro h2', '.nf-footer-label'),
        gap('.nf-footer-label', 'form'),
        gap('form', '.nf-footer-follow'),
        gap('.nf-footer-follow', '.nf-social'),
        gap('.nf-footer-main', '.nf-footer-bottom'),
      ],
      card: [
        gap('.nf-footer-card h2', '.nf-footer-card div:first-of-type'),
        gap('.nf-footer-card div:first-of-type', '.nf-footer-card div:last-of-type'),
        gap('.nf-footer-card div:last-of-type', '.nf-footer-action'),
      ],
      signupInset: rect('.nf-newsletter button').left - rect('form').left,
      formClear: rect('form').top >= rect('.nf-footer-card').bottom || rect('form').bottom <= rect('.nf-footer-card').top ||
        rect('form').left >= rect('.nf-footer-card').right || rect('form').right <= rect('.nf-footer-card').left,
    };
  });
  const detail = locale + ' ' + width;
  assert.ok(Math.abs(positions.form - expectedOffset) < .5, detail + ' newsletter offset ' + positions.form);
  assert.deepEqual(positions.left, [20, 20, 20, 20, 20], detail);
  assert.deepEqual(positions.card, Array(3).fill(width < 768 ? 15 : 20), detail);
  assert.ok(positions.formClear, detail + ' newsletter overlaps the card');
  if (locale === 'ar') {
    assert.ok(Math.abs(positions.signupInset - (width <= 768 ? 6 : 16)) < .5, detail + ' signup button inset');
  }
  assert.equal(positions.bottomGaps.length, 3, detail);
  assert.ok(positions.bottomGaps.every(g => g >= (width < 768 ? 19 : 20) - .1),
    detail + ' insufficient separation in the last row ' + positions.bottomGaps);
}

test('social icons match Chrome and Apple WebKit at each footer alignment', { skip: !origin, timeout: 60_000 }, async () => {
  const base = new URL(origin);
  assert.ok(['localhost', '127.0.0.1'].includes(base.hostname));
  const browser = await chromium.launch({ channel: 'chromium' });
  try {
    // Same viewport, different browser identities. The original uses 15px in
    // responsive Chrome and 30px in the iPhone preset at 390 CSS pixels.
    for (const [device, mobileGap, rtlGap] of [
      ['Desktop Chrome', 15, 15], ['Pixel 7', 15, 15], ['iPhone 13', 30, 30], ['Desktop Safari', 30, 30],
    ]) {
      const page = await browser.newPage({
        userAgent: devices[device].userAgent, serviceWorkers: 'block', reducedMotion: 'reduce',
      });
      await page.route('**/*', route => {
        const request = route.request();
        return request.method() === 'GET' && new URL(request.url()).origin === base.origin
          ? route.continue() : route.abort();
      });
      for (const [locale, path] of [['en', '/privacy-policy/'], ['ar', '/ar/المدونات/']]) {
        await page.goto(new URL(path, base).href);
        for (const width of [320, 390, 767, 768, 1024, 1440]) {
          await page.setViewportSize({ width, height: 844 });
          const { row, circles, marks } = await page.locator('footer .nf-social').evaluate(node => {
            const rect = el => {
              const { x, y, width, height } = el.getBoundingClientRect();
              return { x, y, width, height };
            };
            return {
              row: rect(node),
              circles: [...node.querySelectorAll('a')].map(rect),
              marks: [...node.querySelectorAll('svg')].map(rect),
            };
          });
          const detail = [device, locale, width].join(' ');
          const rtl = locale === 'ar';
          const gap = width < 768 ? mobileGap : rtl ? rtlGap : 15;
          const span = 4 * 44 + 3 * gap;
          const start = width < 768 ? (width - span) / 2 : rtl ? row.x + row.width - span : row.x;
          assert.equal(circles.length, 4, detail);
          assert.equal(marks.length, 4, detail);
          circles.forEach((circle, i) => {
            const x = start + (rtl ? 3 - i : i) * (44 + gap);
            assert.ok(Math.abs(circle.x - x) < .1, detail + ' icon ' + i + ' at ' + circle.x + ', expected ' + x);
            assert.deepEqual([circle.y, circle.width, circle.height], [row.y, 44, 44], detail);
            assert.deepEqual(marks[i], { x: circle.x + 10, y: circle.y + 10, width: 24, height: 24 }, detail);
          });
        }
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test('resource card is visible beside the newsletter or below it on mobile', { skip: !origin, timeout: 90_000 }, async () => {
  assert.ok(['localhost', '127.0.0.1'].includes(new URL(origin).hostname));
  const browser = await chromium.launch({ channel: 'chromium' });
  const differences = [];
  try {
    for (const [locale, path] of [['en', '/privacy-policy/'], ['ar', '/ar/المدونات/']]) {
      const ar = locale === 'ar';
      const page = await browser.newPage({ reducedMotion: 'reduce', serviceWorkers: 'block' });
      await page.route('**/*', route => {
        const request = route.request();
        return request.method() === 'GET' && new URL(request.url()).origin === new URL(origin).origin
          ? route.continue() : route.abort();
      });
      await page.goto(new URL(path, origin).href);
      const card = page.getByRole('complementary', { name: resources[locale].heading, exact: true });
      const action = card.getByRole('link', { name: resources[locale].buttonText, exact: true });
      assert.equal(await card.count(), 1);
      if (resources[locale].approvalStatus === 'pending') {
        assert.equal(await action.getAttribute('href'), 'https://u.ae/' + locale + '/Media/Emergencies');
        assert.equal(await card.locator('a[href^="tel:"]').getAttribute('href'), contact[locale].phoneHref);
        assert.ok(!(await card.innerText()).includes(resources[locale].supportTitle.trim()));
      }
      const footer = page.locator('footer.nf-footer');
      const email = footer.getByRole('textbox', { name: ar ? 'البريد الإلكتروني' : 'Email address', exact: true });
      assert.equal(await email.count(), 1);
      assert.equal(await email.getAttribute('placeholder'), 'your@Email.com |');
      assert.ok(!(await footer.innerText()).includes('Email address'));
      for (const name of ['Instagram', 'Facebook', 'Linkedin', 'Youtube']) {
        assert.equal(await footer.getByRole('link', { name, exact: true }).textContent(), name);
      }
      for (const [width, cardWidth, enHeight, arHeight, enForm, arForm] of bounds) {
        await page.setViewportSize({ width, height: 844 });
        await page.evaluate(async () => { await document.fonts.ready; });
        await action.scrollIntoViewIfNeeded();
        await action.click({ trial: true });
        await checkSpacing(page, locale, width, ar ? arForm : enForm);
        const box = await card.boundingBox();
        const intro = await page.locator('footer .nf-footer-intro').boundingBox();
        assert.ok(box && intro);
        if (width < 768) {
          assert.ok(box.y >= intro.y + intro.height && Math.abs(box.x - intro.x) < 1);
        } else {
          assert.ok(Math.abs(box.y - intro.y) < 1);
          const gap = ar ? intro.x - box.x - box.width : box.x - intro.x - intro.width;
          assert.ok(Math.abs(gap - 20) < .5);
        }
        const height = ar ? arHeight : enHeight;
        if (Math.abs(box.width - cardWidth) > 0.5 || Math.abs(box.height - height) > 0.5)
          differences.push({ locale, width, actual: [box.width, box.height], expected: [cardWidth, height] });
      }
      // A 1456px desktop viewport at 110% zoom has roughly 1324 CSS pixels.
      if (!ar) {
        for (const [width, offset] of [[1456, 281], [1324, 425]]) {
          await page.setViewportSize({ width, height: 900 });
          await checkSpacing(page, locale, width, offset);
        }
      }
      await page.close();
    }
    assert.deepEqual(differences, []);
  } finally {
    await browser.close();
  }
});
