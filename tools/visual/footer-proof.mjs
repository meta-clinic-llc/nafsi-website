// Generate a local, inert typesetting proof. This is a review artifact outside
// the Next app and never changes the phone, links or approval state in the site.
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import source from '../source/emergency-baseline.json' with { type: 'json' };
import contact from '../source/footer-contact-baseline.json' with { type: 'json' };

async function inlineCSS(page) {
  const rules = await page.evaluate(() => Array.from(document.styleSheets, sheet =>
    Array.from(sheet.cssRules, rule => rule.cssText).join('\n')).join('\n'));
  const files = new Map();
  for (const [match, url] of rules.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    const name = new URL(url, 'http://127.0.0.1').pathname;
    if (files.has(match)) continue;
    const font = /^\/vendor\/[\da-f]+\.woff2$/.test(name);
    const icon = name === '/media/uploads/2026/08/Vector-Stroke-2.png';
    if (!font && !icon) continue;
    const file = join('public', name.replace(/^\/media\/uploads\//, '/wp-content/uploads/'));
    const encoded = (await readFile(file)).toString('base64');
    files.set(match, 'url(data:' + (font ? 'font/woff2' : 'image/png') + ';base64,' + encoded + ')');
  }
  assert.ok(files.size >= 3);
  return rules.replace(/url\(["']?([^"')]+)["']?\)/g, value => files.get(value) || 'none');
}

export async function footerProof({ browser, port, locales, widths }) {
  const origin = 'http://127.0.0.1:' + port;
  const out = join('verification', 'footer-review', String(port));
  await mkdir(out, { recursive: true });
  const results = [];
  for (const lang of locales) {
    const rtl = lang === 'ar';
    const page = await browser.newPage({ serviceWorkers: 'block', reducedMotion: 'reduce' });
    await page.route('**/*', route => {
      const r = route.request();
      return new URL(r.url()).origin === origin && r.method() === 'GET' ? route.continue() : route.abort();
    });
    await page.goto(origin + (rtl ? '/ar/' : '/'));
    const styles = await inlineCSS(page);
    const copy = source[lang];
    const phone = contact[lang].match(/href=\{"tel:([ \d]+)"\}/)?.[1].trim();
    assert.ok(phone);
    // Use a detached copy for the proof so the running app cannot expose a draft.
    const proof = await page.locator('footer.nf-footer').evaluate((footer, { copy, phone }) => {
      const snapshot = footer.cloneNode(true);
      const card = snapshot.querySelector('.nf-footer-card');
      const fields = ['supportTitle', 'supportText', 'crisisTitle', 'crisisText'];
      const rows = card.querySelectorAll('h3,p');
      if (rows.length !== fields.length) throw new Error('Unexpected resource layout');
      rows.forEach((el, i) => { el.textContent = copy[fields[i]].trim(); });
      snapshot.querySelector('.nf-footer-bottom a[href^="tel:"]').textContent = phone;
      for (const el of snapshot.querySelectorAll('[href],form,input,button')) {
        for (const attr of ['href','target','method','action','name','autocomplete']) el.removeAttribute(attr);
        if (el.tagName === 'INPUT') el.readOnly = true;
        if (el.tagName === 'BUTTON') el.type = 'button';
      }
      snapshot.setAttribute('inert', '');
      return snapshot.outerHTML;
    }, { copy, phone });
    await page.close();
    assert.doesNotMatch(proof, /<(script|iframe|object|embed)\b|\s(?:href|action)=/i);
    const html = `<!doctype html><html lang="${lang}" dir="${rtl ? 'rtl' : 'ltr'}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="format-detection" content="telephone=no">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<title>${rtl ? 'نفسي | مراجعة تصميم الفوتر' : 'Nafsi | Footer design review'}</title><style>${styles}
body{background:#222}
.proof{position:sticky;top:0;z-index:2;background:#fff2d8;color:#492708;text-align:center;padding:12px 20px;font:600 15px/1.75 Cairo,sans-serif}
.nf-footer-bottom>a:nth-child(2){margin-inline:0}
.nf-contact-phone-label{position:static;width:auto;height:auto;clip-path:none}
</style></head><body>
<div class="proof">${rtl
  ? 'معاينة تصميم محلية بنص الموقع الأصلي · بيانات الأزمات بانتظار مراجعة الفريق السريري. الروابط والاتصال معطّلان.'
  : 'Design review only. Crisis contact details are unverified and awaiting clinical review. All links and calls are disabled.'}</div>
<div class="nf-site">${proof}</div></body></html>`;
    const file = 'footer-proof-' + lang + '.html';
    await writeFile(join(out, file), html);
    const review = await browser.newPage({ serviceWorkers: 'block', javaScriptEnabled: false });
    const requests = [];
    await review.route('**/*', route => { requests.push(route.request().resourceType()); return route.abort(); });
    await review.setContent(html);
    await review.evaluate(async () => { await document.fonts.ready; });
    const footer = review.locator('footer');
    assert.equal(await footer.locator('a[href], [action], script').count(), 0);
    const text = await footer.textContent();
    for (const name of ['heading', 'supportTitle', 'supportText', 'crisisTitle', 'crisisText', 'buttonText']) {
      assert.ok(text.includes(copy[name].trim()), 'Source field missing in draft ' + name);
    }
    for (const width of widths) {
      await review.setViewportSize({ width, height: 1000 });
      const geometry = await footer.evaluate(async el => {
        // Measure final typography after crossing the mobile breakpoint.
        await document.fonts.ready;
        document.getAnimations().forEach(animation => animation.finish());
        const f = el.getBoundingClientRect();
        const positions = [...el.querySelectorAll('.nf-footer-intro h2, form, .nf-social, .nf-footer-card, .nf-footer-card h2, .nf-footer-card h3, .nf-footer-card p, .nf-footer-action, .nf-footer-bottom')];
        return { height:f.height, overflow:document.documentElement.scrollWidth - innerWidth,
          bottom:[...el.querySelector('.nf-footer-bottom').children].map(n=>{const b=n.getBoundingClientRect();return [b.x,b.y-f.y,b.width,b.height]}),
          boxes:positions.map(n => { const b = n.getBoundingClientRect(); return [b.x,b.y-f.y,b.width,b.height]; }) };
      });
      assert.equal(geometry.overflow, 0);
      results.push({ lang, width, ...geometry });
    }
    assert.deepEqual(requests, []);
    await review.close();
    console.log(lang, file, widths.length, 'widths checked, links disabled, no network requests');
  }
  await writeFile(join(out, 'bounds.json'), JSON.stringify(results, null, 2));
}
