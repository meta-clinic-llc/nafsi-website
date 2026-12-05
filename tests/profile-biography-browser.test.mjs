import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { chromium } from 'playwright';
import TherapistBiography from '../components/therapists/TherapistBiography.mjs';
import { prepareProfileRatings } from '../lib/profile-ratings.mjs';

const id = '0123456789abcdef01234567';
const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browserPath = process.env.NAFSI_CHROME_PATH || (existsSync(macChrome) ? macChrome : undefined);
const ratingScript = await readFile(new URL('../public/nafsi-profile-ratings.js', import.meta.url), 'utf8');
const pages = {};
for (const name of await readdir(new URL('../content/site/pages/', import.meta.url))) {
  const page = JSON.parse(await readFile(new URL(`../content/site/pages/${name}`, import.meta.url)));
  if (page.data?.biographySections && !pages[page.locale] && JSON.stringify(page.data.biographySections).includes('6724cd2')) pages[page.locale] = page;
}

test('converted biographies display only API-backed ratings, and survive API failure in both languages', async () => {
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/public/therapists') {
      if (url.searchParams.get('case') === 'invalid') return res.writeHead(500).end('error');
      const row = { id, reviewCount: url.searchParams.get('case') === 'zero' ? 0 : 3, averageRating: 4.7 };
      return res.writeHead(200, {'content-type':'application/json'}).end(JSON.stringify({data:[row],meta:{totalPages:1}}));
    }
    if (url.pathname !== '/') return res.writeHead(404).end();
    const locale = url.searchParams.get('locale');
    const sample = prepareProfileRatings(pages[locale]);
    const biography = renderToStaticMarkup(createElement(TherapistBiography, { sections: sample.data.biographySections }));
    // Assert SSR never leaks captured ratings while the API is loading.
    assert(!biography.includes('291 reviews'));
    assert(!biography.includes('291 تقييم'));
    assert(!biography.includes('Frame-1410105927-1.svg'));
    const script = ratingScript.replace("'/api/public/therapists?page='", `'/api/public/therapists?case=${url.searchParams.get('case')}&page='`);
    res.writeHead(200, {'content-type':'text/html; charset=utf-8'}).end(`<!doctype html><html lang="${locale}"><body><div data-id="64c7b47"><p class="elementor-icon-box-description"></p></div>${biography}<script>${script}</script></body></html>`);
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const browser = await chromium.launch({ executablePath: browserPath, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    for (const locale of ['en','ar']) {
      for (const scenario of ['positive','zero','invalid']) {
        await page.goto(`http://127.0.0.1:${server.address().port}/?id=${id}&locale=${locale}&case=${scenario}`);
        await page.waitForSelector('[data-id="0e7f002"][data-nafsi-rating]');
        const actual = await page.evaluate(() => ({
          count: document.querySelector('[data-id="6724cd2"]').textContent,
          description: document.querySelector('.elementor-image-box-description').textContent,
          stars: document.querySelector('.elementor-image-box-img').children.length,
          badge: document.querySelector('[data-id="64c7b47"]').hasAttribute('data-nafsi-rating'),
        }));
        if (scenario === 'positive') {
          assert.equal(actual.count, '3'); assert.equal(actual.stars, 1); assert.equal(actual.badge, true);
          assert.equal(actual.description, locale === 'ar' ? 'بناءً على 3 تقييم' : 'Based on 3 reviews');
        } else {
          assert.equal(actual.count, ''); assert.equal(actual.stars, 0); assert.equal(actual.badge, false);
          assert.equal(actual.description, scenario === 'zero' ? (locale === 'ar' ? 'لا توجد تقييمات بعد' : 'No reviews yet') : (locale === 'ar' ? 'التقييمات غير متاحة مؤقتاً' : 'Reviews are temporarily unavailable'));
        }
      }
    }
  } finally { await browser.close(); server.close(); }
});
