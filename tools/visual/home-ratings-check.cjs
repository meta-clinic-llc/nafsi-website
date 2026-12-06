const {chromium, devices} = require('/Users/khederbadran/Documents/Codex/2026-12-01/x20/work/nafsi-native/node_modules/playwright');
const assert = require('assert').strict;
const a='6ade6dcace2302c21fb79967', b='6a686d90df2787af76ec31a9', c='665aeddc023d0b1a2f5bbcfd';
(async()=>{
 const browser = await chromium.launch({headless:true});
 for (const isArabic of [false,true]) for (const mobile of [false,true]) {
  const context = await browser.newContext({viewport: mobile?{width:390,height:844}:{width:1365,height:768}, userAgent:mobile?devices['iPhone 13'].userAgent:'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36'});
  let calls=0;
  await context.route('**/*', async route => {
   const u=new URL(route.request().url());
   if (u.pathname === '/api/public/home-ratings') {
    calls++;
    const requested = u.searchParams.get('ids').split(','); assert.equal(requested.length,8); assert(requested.includes(a));
    return route.fulfill({json:{ratings:[{id:a, reviewCount:2, averageRating:4.76},{id:b,reviewCount:0,averageRating:4.8},{id:c,reviewCount:1,averageRating:5}]}});
   }
   if (u.hostname === '127.0.0.1') return route.continue();
   return route.abort();
  });
  const page=await context.newPage();
  await page.goto('http://127.0.0.1:43110/'+(isArabic?'ar/%d8%a7%d9%84%d8%b1%d8%a6%d9%8a%d8%b3%d9%8a%d8%a9/':''), {waitUntil:'domcontentloaded'});
  const before=await page.locator('a.therapist-card-link').first().boundingBox();
  await page.waitForFunction((a)=>document.querySelector(`a[href*="${a}"] .therapist-rating-badge`)?.hasAttribute('data-nafsi-live-rating'),a);
  assert.equal(await page.locator(`a[href*="${a}"] .therapist-rating-badge span`).first().textContent(),'4.8/5');
  assert.equal(await page.locator(`a[href*="${b}"] .therapist-rating-badge`).first().evaluate(el=>getComputedStyle(el).visibility),'hidden');
  assert.equal(await page.locator(`a[href*="${c}"] .therapist-rating-badge`).first().evaluate(el=>getComputedStyle(el).visibility),'visible');
  const after=await page.locator('a.therapist-card-link').first().boundingBox();
  assert.deepEqual(after,before); assert.equal(calls,1);
  await page.evaluate((a)=>{const orig=document.querySelector(`a[href*="${a}"]`).closest('.swiper-slide'); const copy=orig.cloneNode(true); copy.querySelector('.therapist-rating-badge').removeAttribute('data-nafsi-live-rating'); copy.querySelector('.therapist-rating-badge span').textContent='old'; orig.parentElement.appendChild(copy)},a);
  await page.waitForFunction((a)=>[...document.querySelectorAll(`a[href*="${a}"] .therapist-rating-badge span`)].some(s=>s.textContent==='4.8/5'),a);
  assert.equal(await page.locator(`a[href*="${a}"] .therapist-rating-badge span`).last().textContent(),'4.8/5');
  console.log(`PASS ${isArabic?'ar':'en'} ${mobile?'mobile':'desktop'} single mocked fetch, score/no reviews, clone, dimensions`);
  await context.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
