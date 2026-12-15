// Read-only comparison of Nafsi's WordPress reference documents and a local Next production build.
// node tools/visual/home-sections.mjs --port=3300 --widths=390,1280 --locales=en,ar --source=both
// The reference is rendered offline, in an isolated context. No requests are sent to WordPress.
import { chromium, devices } from 'playwright';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, join, sep } from 'node:path';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
const args = Object.fromEntries(process.argv.slice(2).map(s=>s.replace(/^--/,'').split('=')));
const root = process.cwd();
const out = resolve(args.out || 'verification/home');
const port = Number(args.port || 3107);
const hostname = args.hostname || '127.0.0.1';
if (!['localhost', '127.0.0.1', 'nafsi.localhost'].includes(hostname)) throw Error('Local preview hostname required');
const widths = (args.widths || '390,1280,1440').split(',').map(Number);
const locales = (args.locales || 'en,ar').split(',');
const name = args.name || 'next';
const modes = args.source === 'reference' ? ['wp'] : args.source === 'local' ? [name] : ['wp',name];
const vendor = JSON.parse(await readFile('content/vendor.json','utf8'));
const index = JSON.parse(await readFile('source/wordpress/index.json','utf8'));
const cache = args.cache;
if(!Number.isInteger(port) || !/^[a-z0-9-]+$/i.test(name) || name==='wp' || !locales.every(l=>['ar','en'].includes(l))) throw Error('Invalid options');
const mobileUA = devices['iPhone 13'].userAgent;
const heightAt = w => ({320:658,360:800,375:812,390:844,393:852,412:915,430:932,768:1024,820:1180,1024:768,1280:720,1366:768,1440:900,1536:864,1920:1080})[w] || (w < 768 ? 880 : 900);
const rootPublic=resolve(root,'public')+sep;
const paths = {ar:'/ar/الرئيسية/', en:'/'};
const json=async (p,v)=>writeFile(p, JSON.stringify(v,null,2));
async function reference(context, locale, mobile, failed, key = paths[locale], id = locale + '-home-1') {
  const device = mobile ? 'mobile':'desktop';
  const file = index[key][device]?.file || index[key].desktop.file;
  const saved = key === paths[locale] ? locale+'-'+(mobile?'small':'wide')+'.html'
    : !mobile && /^\/(articles|therapists)\/$/.test(key) ? key.slice(1,-1)+'.html' : null;
  // A phone capture can have different markup and article order, even on the same URL.
  const capture = args.docs && join(args.docs, `wp-${id}-${device}.html`);
  const latest = capture && existsSync(capture) ? capture : saved && args.docs && join(args.docs, saved);
  const fresh = latest && existsSync(latest) && /<\/html>\s*(?:<!--[\s\S]*?-->\s*)*$/i.test((await readFile(latest,'utf8')).slice(-3000));
  const htmlPath= fresh ? latest : join('source/wordpress',file);
  const html=await readFile(htmlPath,'utf8');
  await context.route('**/*',async route=>{
    const req=route.request(), url=new URL(req.url());
    if(req.method()!=='GET'||/googletag|analytics|facebook|doubleclick|hotjar|clarity\.ms|googleadservices/.test(url.host)) return route.abort();
    if (req.resourceType()==='document') {
      if(url.hostname!=='nafsihealth.com'||decodeURIComponent(url.pathname+url.search)!==key) return route.abort();
      return route.fulfill({body:html,contentType:'text/html; charset=utf-8'});
    }
    const cached=cache && join(cache,createHash('sha256').update(url.href).digest('hex'));
    const local=url.hostname==='fonts.googleapis.com' && url.pathname.startsWith('/vendor/') ? url.pathname : /^(www\.)?nafsihealth\.com$/.test(url.hostname) ? decodeURIComponent(url.pathname) : vendor[url.href] || vendor[url.href.split('?')[0]];
    let asset,contentType;
    if(cached && existsSync(cached+'.json') && existsSync(cached)) {
      asset=cached;
      contentType=JSON.parse(await readFile(cached+'.json','utf8')).type;
    } else if (local && /^\/(wp-content|wp-includes|vendor)\//.test(local)) {
      const path=resolve(rootPublic,'.'+local);
      if (path.startsWith(rootPublic) && existsSync(path) && (await stat(path)).isFile()) asset=path;
    }
    if (!asset) {
      failed.push({kind:req.resourceType(),url:url.href.slice(0,300)});
      return route.abort();
    }
    const headers={'access-control-allow-origin':'*'};
    if(req.resourceType()==='media' && req.headers().range) {
      const range=/bytes=(\d+)-(\d*)/.exec(req.headers().range);
      if(range) {
        const buf=await readFile(asset),start=Number(range[1]),end=Math.min(Number(range[2]||buf.length-1),buf.length-1);
        return route.fulfill({status:206,body:buf.subarray(start,end+1),contentType:contentType||'video/mp4',headers:{...headers,'accept-ranges':'bytes','content-range':'bytes '+start+'-'+end+'/'+buf.length}});
      }
    }
    return route.fulfill({path:asset,contentType,headers});
  });
  return {source:htmlPath,sha256:createHash('sha256').update(html).digest('hex')};
}
async function inspect(page){
  return page.evaluate(()=>{
    const round=v=>Math.round(v*100)/100;
    const rect=e=>{const b=e.getBoundingClientRect();return [b.x,b.y+scrollY,b.width,b.height].map(round)};
    const shown=e=>e.getBoundingClientRect().height>0 && e.getBoundingClientRect().width>0 && getComputedStyle(e).visibility!=='hidden';
    const label=e=>e.id || e.dataset?.id || String(e.className||'').split(' ').slice(0,2).join(' ')||e.tagName;
    const elements=[...document.querySelectorAll('body *')].filter(e=>!['SCRIPT','STYLE','LINK','NOSCRIPT','TEMPLATE','PATH','path','g','use','circle','rect','line','defs','source','stop','linearGradient'].includes(e.tagName) && shown(e));
    const data=elements.map(e=>{
      const c=getComputedStyle(e);
      const text=(e.innerText||e.alt||'').replace(/\s+/g,' ').trim().slice(0,100);
      const d={tag:e.tagName.toLowerCase(),id:label(e),p:label(e.parentElement),b:rect(e),text,css:[c.fontFamily.split(',')[0],c.fontSize,c.lineHeight,c.fontWeight,c.color,c.textAlign,c.backgroundColor,c.margin,c.padding,c.gap,c.borderRadius,c.position,c.display,c.opacity,c.transform]};
      if(e.tagName==='IMG')d.file=[(e.currentSrc||e.src).replace(location.origin,''),e.naturalWidth,e.naturalHeight];
      if(e.tagName==='VIDEO')d.video=[e.currentSrc,e.readyState,e.duration,e.currentTime,e.paused,e.videoWidth,e.videoHeight];
      return d;
    });
    return {width:innerWidth,height:innerHeight,scrollY,doc:document.documentElement.scrollHeight,overflow:document.documentElement.scrollWidth-innerWidth,title:document.title,fonts:[...document.fonts].filter(f=>f.status==='loaded').map(f=>[f.family,f.weight]),data};
  });
}
async function settle(page,mode){
  await page.evaluate(async()=>{
    await document.fonts.ready;
    for(const image of document.images)if(image.getBoundingClientRect().width>0)image.loading='eager';
    for (const s of document.querySelectorAll('.swiper, .swiper-container'))s.swiper?.autoplay?.stop();
  });
  const doc=await page.evaluate(()=>document.documentElement.scrollHeight);
  for(let y=0;y<doc;y+=550){
    await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);
    await page.waitForTimeout(45);
  }
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
  await page.waitForTimeout(mode==='wp'?2350:2100);
  await page.evaluate(async()=>{
    for (const s of document.querySelectorAll('.swiper,.swiper-container')){
      const swiper=s.swiper;
      if(!swiper)continue;
      swiper.autoplay?.stop?.();
      if(swiper.params.loop)swiper.slideToLoop?.(0,0,false);
      else swiper.slideTo?.(0,0,false);
    }
    for(const a of document.getAnimations()){
      if(a.effect?.getTiming().iterations===Infinity){a.pause();a.currentTime=0;}
    }
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll('video')].filter(v=>v.readyState>=1).map(v=>new Promise(resolve=>{
      v.pause();
      v.addEventListener('seeked',resolve,{once:true});
      v.currentTime=0.25;
      setTimeout(resolve,2000);
    })));
  });
  await page.waitForTimeout(240);
}
async function diff(dir,shot){
  const paths=['wp',name].map(id=>join(dir,id+'-'+shot+'.png'));
  if(!paths.every(existsSync))return;
  const [a,b]=await Promise.all(paths.map(async p=>PNG.sync.read(await readFile(p))));
  if(a.width!==b.width||a.height!==b.height)return;
  const delta=new PNG({width:a.width,height:a.height});
  const pixels=pixelmatch(a.data,b.data,delta.data,a.width,a.height,{threshold:0.1});
  await writeFile(join(dir,name+'-diff-'+shot+'.png'),PNG.sync.write(delta));
  return {pixels,pct:Math.round(100000*pixels/(a.width*a.height))/1000};
}
const browser=await chromium.launch({channel:args.engine || 'chromium',args:['--autoplay-policy=no-user-gesture-required']});
try{
  if(args.suite==='footer') {
    const { footerProof } = await import('./footer-proof.mjs');
    await footerProof({ browser, port, locales, widths });
  } else if(args.suite==='site') {
    const { comparePages } = await import('./site-pages.mjs');
    await comparePages({ browser, args, out, name, modes, port, locales, widths, mobileUA, heightAt, reference, inspect, diff });
  } else for(const locale of locales) for(const width of widths) {
    const mobile=width<768, height=Number(args.height)||heightAt(width);
    const dir=join(out,locale+'-'+width+'x'+height);
    await mkdir(dir,{recursive:true});
    for(const mode of modes){
      const wp=mode==='wp';
      const origin=wp?'https://nafsihealth.com':'http://'+hostname+':'+port;
      const context=await browser.newContext({viewport:{width,height},reducedMotion:'no-preference',isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,serviceWorkers:'block',...(mobile?{userAgent:mobileUA}:{})});
      await context.routeWebSocket('**/*',ws=>ws.close());
      const failed=[],errors=[];
      const source=wp?await reference(context,locale,mobile,failed):{source:origin};
      if(!wp)await context.route('**/*',route=>{
        const r=route.request();
        if(new URL(r.url()).origin===origin&&r.method()==='GET')return route.continue();
        failed.push({kind:r.resourceType(),url:r.url()});
        return route.abort();
      });
      const page=await context.newPage();
      const logs=[];
      page.on('console',m=>{if(['warning','error'].includes(m.type()))logs.push(m.text().slice(0,300))});
      page.on('requestfailed',r=>{if(r.resourceType()==='script') logs.push(r.url()+' '+r.failure()?.errorText)});
      page.on('pageerror',e=>errors.push(e.message.slice(0,230)));
      page.on('response',r=>{if(r.status()>=400)failed.push({kind:r.status(),url:r.url()})});
      const result=await page.goto(origin+(wp?paths[locale]:locale==='ar'?'/ar/':'/'),{waitUntil:'load',timeout:60000});
      if(!result?.ok())throw Error('Status '+result?.status()+' for '+page.url());
      if (!wp && args.styles) for(const path of args.styles.split(',')) await page.addStyleTag({path});
      if (!wp) await page.waitForFunction(() =>
        document.querySelector('.nf-home-carousel-therapists .swiper')?.swiper?.initialized &&
        document.querySelector('.nf-hero-video')?.readyState >= 2, null, {timeout:20000});
      await settle(page,mode);
      const details=await inspect(page);
      const diagnostics=await page.evaluate(()=>({
        swiper:!!document.querySelector('.swiper')?.swiper,
        ready:document.readyState,
        scripts:[...document.scripts].map(s=>s.src).filter(Boolean).slice(0,40),
        video:document.querySelector('video')?.outerHTML.slice(0,300),
        motion:matchMedia('(prefers-reduced-motion: reduce)').matches,
        heroCovered:document.querySelector('.nf-home-hero')?.dataset.covered
      }));
      const file=join(dir,mode);
      await page.screenshot({path:file+'-hero.png'});
      if(args.full!=='no')await page.screenshot({path:file+'-full.png',fullPage:true});
      for(const at of (args.scroll||'').split(',').filter(Boolean)){
        await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),Number(at));
        await page.waitForTimeout(1000);
        await page.screenshot({path:file+'-scroll'+at+'.png'});
        if (args.measure === 'yes') {
          const view = await inspect(page);
          view.data = view.data.filter(({b:[x,y,w,h]})=>
            x < width && x+w > 0 && y < view.scrollY+height && y+h > view.scrollY);
          await json(file+'-scroll'+at+'.json',view);
        }
      }
      const hero=wp?null:await diff(dir,'hero');
      await json(file+'.json',{...source,...details,failed,errors,hero,logs,diagnostics});
      console.log(mode,locale,width,height,details.doc,'overflow',details.overflow,'errors',errors.length,'failed',failed.length,'video',details.data.find(e=>e.video)?.video.slice(1,4),'hero delta',hero?.pct);
      await context.close();
    }
  }
}finally{await browser.close();}

