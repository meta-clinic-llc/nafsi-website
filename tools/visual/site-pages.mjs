// Test the same public routes on both sides using an offline WordPress context and a local Next build.
// node tools/visual/home-sections.mjs --suite=site --widths=1280,390 --port=3354
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { sitemapEntries } from '../../lib/site-sitemap.mjs';
import { getNativePage } from '../../lib/native-content.mjs';
import { legacyProfilePaths, therapistDirectories } from '../../lib/therapist-urls.mjs';
import listings from '../../content/native/listings.json' with { type: 'json' };

async function routes(locales) {
  const pages = [];
  const seen = new Map();
  for (const {url} of await sitemapEntries()) {
    const path = decodeURIComponent(new URL(url).pathname);
    if (path === '/' || path === '/ar/') continue;
    const page = await getNativePage(path);
    const { locale, profileId } = page;
    if (!locales.includes(locale)) continue;
    const key = profileId ? legacyProfilePaths[locale] + '?id=' + profileId : path;
    const family = profileId ? 'profile' : path === therapistDirectories[locale] ? 'directory'
      : page.data?.newsContent ? 'news' : page.data?.bodyBlocks ? 'article'
      : listings[path] ? path.includes('/page/2/') ? 'page2' : /^(\/articles\/|\/ar\/المدونات\/)$/.test(path) ? 'blog' : 'archive'
      : 'legal';
    const group = locale + '-' + family;
    const number = (seen.get(group) || 0) + 1;
    seen.set(group, number);
    pages.push({ path, key, family, locale, number, id: group + '-' + number });
  }
  return pages.sort((a,b)=>a.number - b.number || a.id.localeCompare(b.id));
}

async function stableView(page, wp, sample) {
  await page.evaluate(async () => {
    document.querySelectorAll('img').forEach(i => { if (i.clientWidth) i.loading = 'eager'; });
    await document.fonts.ready;
    const images = [...document.images].filter(i => i.clientWidth && i.getBoundingClientRect().top < innerHeight * 2);
    await Promise.allSettled(images.map(i => i.decode()));
  });
  if (sample) {
    // Show elements whose entrances use IntersectionObserver.
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += Math.floor(innerHeight * .8)) {
        scrollTo({ top: y, behavior: 'instant' });
        await new Promise(requestAnimationFrame);
        // English directory portraits start as transparent pixels. Give the
        // intersection observer a paint before the next row enters view.
        if (document.querySelector('.therapist-card-image[data-src]')) {
          await new Promise(requestAnimationFrame);
        }
      }
      scrollTo({ top: 0, behavior: 'instant' });
      await document.fonts.ready;
    });
  }
  await page.waitForTimeout(wp ? 1050 : sample ? 600 : 250);
  await page.evaluate(async () => {
    for (const el of document.querySelectorAll('.swiper, .swiper-container')) {
      const s = el.swiper;
      if (!s) continue;
      s.autoplay?.stop?.();
      if (s.params.loop) s.slideToLoop?.(0,0,false);
      else s.slideTo?.(0,0,false);
    }
    for (const a of document.getAnimations()) {
      if (a.effect?.getTiming().iterations === Infinity) { a.pause(); a.currentTime = 0; }
      else if (a.playState === 'running') a.finish();
    }
    await document.fonts.ready;
  });
  if (sample) {
    await page.evaluate(async () => {
      const portraits = document.querySelectorAll('.therapist-image img, .nf-dc-photo img');
      await Promise.all([...portraits].filter(img => img.clientWidth).map(async img => {
        await img.decode();
        if (img.hasAttribute('data-src') || img.naturalWidth <= 1) {
          throw new Error('Directory portrait still showing a placeholder: ' + img.alt);
        }
      }));
    });
  }
  await page.waitForTimeout(100);
}

export async function comparePages({browser,args,out,name,modes,port,locales,widths,mobileUA,heightAt,reference,inspect,diff}) {
  const available = await routes(locales);
  const pages = available.filter(p => (!args.samples || p.number <= Number(args.samples))
    && (!args.families || args.families.split(',').includes(p.family))
    && (!args.ids || args.ids.split(',').includes(p.id)));
  const summary = [];
  const base = join(out, 'site');
  const report = join(base, name + '-results.json');
  await mkdir(base, {recursive:true});
  for (const item of pages) for (const width of widths) {
    const {key, path, locale, id, number} = item;
    const height = heightAt(width), mobile = width < 768;
    const sample = args.full === 'yes' || (args.full !== 'no' && number === 1);
    const dir = join(base, id + '-' + width);
    await mkdir(dir, {recursive:true});
    const record = {...item, width, height};
    for (const mode of ['wp',name]) {
      const wp = mode === 'wp';
      const file = join(dir, mode);
      const slot = wp ? 'reference' : 'local';
      if (!modes.includes(mode) || (args.resume === 'yes' && existsSync(file + '.json'))) {
        if (existsSync(file + '.json')) record[slot] = JSON.parse(await readFile(file + '.json','utf8'));
        continue;
      }
      const origin = wp ? 'https://nafsihealth.com' : 'http://127.0.0.1:' + port;
      const context = await browser.newContext({ viewport:{width,height}, isMobile:mobile, hasTouch:mobile,
        reducedMotion:'no-preference', deviceScaleFactor:1, serviceWorkers:'block', ...(mobile ? {userAgent:mobileUA} : {}) });
      const errors = [], failed = [], legacy = [];
      try {
        await context.routeWebSocket('**/*', ws => ws.close());
        const source = wp ? await reference(context,locale,mobile,failed,key,id) : {source:origin};
        if (!wp) await context.route('**/*', route => {
          const request = route.request();
          const url = new URL(request.url());
          if (/\/(?:wp-content|wp-includes|wp-admin)\/|jquery|elementor/i.test(decodeURIComponent(url.href))) legacy.push(url.pathname);
          if (url.origin === origin && request.method() === 'GET') return route.continue();
          failed.push({kind:request.resourceType(),url:url.href});
          return route.abort();
        });
        const page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message.slice(0,150)));
        page.on('response', r => {if (r.status() >= 400) failed.push({kind:r.status(),url:r.url()});});
        const response = await page.goto(origin + (wp ? key : path), { waitUntil:'load',timeout:30000 });
        if(!response?.ok()) throw Error('HTTP ' + response?.status());
        if (!wp && args.styles) for(const css of args.styles.split(',')) await page.addStyleTag({path:css});
        await stableView(page,wp,sample);
        const details = await page.evaluate(() => {
          const visible = e => e.clientWidth && e.clientHeight && getComputedStyle(e).visibility !== 'hidden';
          const info = e => {
            const b = e.getBoundingClientRect();
            return [e.tagName, e.innerText?.slice(0,50), ...[b.left,b.top,b.width,b.height].map(Math.round)];
          };
          return {
            title: document.title,
            height: document.documentElement.scrollHeight, overflow:document.documentElement.scrollWidth-innerWidth,
            native: !!document.querySelector('[data-nafsi-renderer="next-app-router-native"]'),
            h1: document.querySelectorAll('h1').length,
            landmarks:[...document.querySelectorAll('h1,h2,header,footer')].filter(visible).slice(0,10).map(info),
            missingImages:[...document.images].filter(e=>visible(e)&&e.complete&&!e.naturalWidth).map(e=>e.currentSrc||e.src).slice(0,10),
            fonts:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family)
          };
        });
        await page.screenshot({path:file+'-top.png'});
        if (sample) {
          await page.screenshot({path:file+'-full.png',fullPage:true});
          await writeFile(file+'-measurements.json', JSON.stringify(await inspect(page)));
        }
        const entry = {...source,...details,status:response.status(),errors,failed,legacy};
        record[slot] = entry;
        await writeFile(file+'.json',JSON.stringify(entry,null,2));
      } catch (e) { record[slot] = {exception:e.message.slice(0,300)}; }
      finally { await context.close(); }
    }
    if (record.local && record.reference) record.top = await diff(dir,'top');
    const r = record.local;
    record.issues = r && (!r.native || r.status !== 200 || r.h1 !== 1 || r.overflow || r.legacy?.length ||
      r.errors?.length || r.failed?.length || r.missingImages?.length) ? 1 : 0;
    console.log(id, width, 'delta', record.top?.pct, 'dy', r?.height - record.reference?.height,
      'issues',record.issues, r?.exception || '',record.reference?.exception || '');
    summary.push(record);
    await writeFile(report, JSON.stringify(summary,null,2));
  }
  const issues = summary.filter(r=>r.issues).length;
  console.log('checked',summary.length,'issues',issues);
  if (issues) process.exitCode = 1;
}
