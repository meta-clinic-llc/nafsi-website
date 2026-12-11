// Run against a built local preview, never a public server:
// NAFSI_SITE_BASE=http://127.0.0.1:43110 node tools/visual/article-cls-check.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(path.join(process.env.NAFSI_PROJECT_ROOT || process.cwd(), 'package.json'));
const { chromium } = require('playwright');
const base = new URL(process.env.NAFSI_SITE_BASE || 'http://127.0.0.1:43115');
if (!['127.0.0.1', 'localhost'].includes(base.hostname) || base.protocol !== 'http:' || base.pathname !== '/') throw new Error('This test only permits a local HTTP preview.');
const pages = [
  {route:'/nafsi-health-partners-with-ascs-maliha-to-advance-school-mental-health-student-wellbeing-in-the-uae/', title:'.elementor-element-3839ad7'},
  {route:'/ar/شراكة-نفسي-هيلث-مع-ascs-مليحة-لتعزيز-الصحة/', title:'.elementor-element-23c8476'}
];
const browser = await chromium.launch({headless:true});
try {
  for (const article of pages) for (const width of [390, 1440]) {
    const mobile = width === 390;
    const context = await browser.newContext({viewport:{width,height:mobile?844:900},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,userAgent:mobile?'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'});
    const page=await context.newPage(); const blocked=[]; const failed=[];
    page.on('requestfailed', r => { if (new URL(r.url()).origin === base.origin) failed.push(r.url()); });
    await page.route('**/*', async r => {
      const req=r.request(), u=new URL(req.url());
      if(u.origin!==base.origin){blocked.push(u.hostname);return r.abort();}
      if(req.resourceType()==='image') await new Promise(s=>setTimeout(s,1800));
      return r.continue();
    });
    await page.goto(new URL(article.route,base).href,{waitUntil:'domcontentloaded',timeout:30000});
    await page.waitForTimeout(300);
    const read=()=>page.evaluate((title)=>{const box=s=>{const e=document.querySelector(s);if(!e)throw new Error(`Missing ${s}`);return e.getBoundingClientRect().toJSON()};const img=document.querySelector('.elementor-element-d904a1d img');return {container:box('.elementor-element-d904a1d'),image:box('.elementor-element-d904a1d img'),title:box(title),loaded:img.complete&&img.naturalWidth>0};},article.title);
    const before=await read();assert.equal(before.loaded,false,'Delayed image must still be loading at first measurement');
    await page.waitForFunction(()=>{const i=document.querySelector('.elementor-element-d904a1d img');return i?.complete&&i.naturalWidth>0;},null,{timeout:10000});
    const after=await read();
    assert.equal(blocked.length,0,`Unexpected external requests: ${blocked.join(', ')}`);
    assert.equal(failed.length,0,`Local request failures: ${failed.length}`);
    assert.ok(Math.abs(before.container.height-after.container.height)<0.5,`Image container shifted ${after.container.height-before.container.height}px`);
    assert.ok(Math.abs(before.title.y-after.title.y)<0.5,`Article title shifted ${after.title.y-before.title.y}px`);
    assert.ok(Math.abs(before.image.width-before.container.width)<0.5, 'Unexpected hero image geometry');
    console.log(`${article.route} width=${width}: stable image container ${before.container.height}px`);
    await context.close();
  }
} finally { await browser.close(); }
