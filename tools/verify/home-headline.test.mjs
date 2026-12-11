import { restoreHomeMoodGifs } from "../source/home-mood-gif.mjs";
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { parse, parseFragment } from 'parse5';
import HomeHeroHeadline from '../../components/core/HomeHeroHeadline.mjs';
import approvedPageSeo from '../../content/shared/page-seo.json' with { type: 'json' };
import { convertHomeHeadline, restoreHomeHeadline } from '../source/home-headline.mjs';
import { pageModel, attr } from '../source/page-model.mjs';
import { toJSX } from '../source/jsx.mjs';
import { homeArticleCards } from '../source/home-article-cards.mjs';
import { homeNewsCards } from '../source/home-news-cards.mjs';
import { homeReviewCards } from '../source/home-review-cards.mjs';
import { homeBusiness } from '../source/home-business.mjs';
import { homeSectionCopy } from '../source/home-section-copy.mjs';
import { homeCareCopy } from '../source/home-care-copy.mjs';
import { careFields } from '../../components/core/HomeCareCopy.mjs';
import { homeTherapists } from '../source/home-therapists.mjs';
import { convertHomeArticleOrder, restoreHomeArticleOrder } from '../source/home-article-order.mjs';

function allById(node, id) {
 const found=[];
 function walk(n){if(n.attrs?.some(a=>a.name==='id'&&a.value===id))found.push(n);for(const c of n.childNodes??[])walk(c)}
 walk(node); return found;
}
function canonical(node){if(node.nodeName==='#text')return {text:node.value};return {tag:node.tagName,attrs:Object.fromEntries((node.attrs??[]).map(a=>[a.name,a.value]).sort(([a],[b])=>a.localeCompare(b))),children:(node.childNodes??[]).map(canonical)}}

test('four responsive headlines preserve the saved DOM with approved heading copy',async()=>{
 const index=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
 for(const [locale,path] of [['en','/'],['ar','/ar/الرئيسية/']]){
  const saved=parse(await readFile(`source/wordpress/${index[path].desktop.file}`,'utf8'));
  for(const mobile of [false,true]){
   const fragment=parseFragment(renderToStaticMarkup(createElement(HomeHeroHeadline,{locale,mobile})));
   const actual=fragment.childNodes[0];
   const id=locale==='en'?'blurText':mobile?'blurText-ar2':'blurText-ar';
   const matches=allById(saved,id);
   const expected = canonical(matches[locale==='en'&&mobile?1:0]);
   expected.children = [{text: approvedPageSeo[locale === 'ar' ? '/ar/' : '/'].h1}];
   assert.deepEqual(canonical(actual),expected,`${locale}, mobile=${mobile}`);
  }
 }
});

// Restore only the intentionally extracted article cards from the saved source.
// Exact markers and import counts make unexpected additions/removals fail closed;
// the extractor independently verifies each data-driven card's complete DOM.
async function restoreArticleCards(source, locale) {
 const index=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
 const path=locale==='en'?'/':'/ar/الرئيسية/';
 const raw=await readFile(`source/wordpress/${index[path].desktop.file}`,'utf8');
 const {body}=pageModel(raw);
 const id=locale==='en'?'1027':'2362';
 const savedData=JSON.parse(await readFile('content/site/home-article-cards.json','utf8'));
 assert.deepEqual(homeArticleCards(body,locale).copy,savedData[locale],`unexpected ${locale} article card data`);
 const cards=[];
 function scan(node){
  if(attr(node,'data-elementor-type')==='loop-item' && attr(node,'data-elementor-id')===id) cards.push(node);
  for(const child of node.childNodes??[])scan(child);
 }
 scan(body);
 assert.equal(cards.length,6,`unexpected ${locale} article card count`);
 for(const [i,card] of cards.entries()){
  const marker=`                          <HomeArticleCard article={homeArticleCardsContent["${locale}"][${i}]} />`;
  assert.equal(source.split(marker).length,2,`unexpected ${locale} article card marker ${i}`);
  source=source.replace(marker,toJSX(card,{indent:13}));
 }
 for(const line of ['import HomeArticleCard from "../core/HomeArticleCard.mjs";\n','import homeArticleCardsContent from "../../content/site/home-article-cards.json";\n']){
  assert.equal(source.split(line).length,2,'article card import missing or duplicated');
  source=source.replace(line,'');
 }
 return source;
}

// Restore only the six intentionally extracted news cards, after checking that
// both the data and the React component still reproduce the saved source DOM.
async function restoreNewsCards(source,locale){
 const index=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
 const path=locale==='en'?'/':'/ar/الرئيسية/';
 const raw=await readFile(`source/wordpress/${index[path].desktop.file}`,'utf8');
 const {body}=pageModel(raw), id=locale==='en'?'961':'2371';
 const savedData=JSON.parse(await readFile('content/site/home-news-cards.json','utf8'));
 assert.deepEqual(homeNewsCards(body,locale).copy,savedData[locale],`unexpected ${locale} news card data`);
 const cards=[];
 function scan(node){if(attr(node,'data-elementor-type')==='loop-item'&&attr(node,'data-elementor-id')===id)cards.push(node);for(const child of node.childNodes??[])scan(child)}
 scan(body);assert.equal(cards.length,6,`unexpected ${locale} news card count`);
 for(const [i,card] of cards.entries()){
  const marker=`                        <HomeNewsCard news={homeNewsCardsContent["${locale}"][${i}]} />`;
  assert.equal(source.split(marker).length,2,`unexpected ${locale} news card marker ${i}`);
  source=source.replace(marker,toJSX(card,{indent:12}));
 }
 for(const line of ['import HomeNewsCard from "../core/HomeNewsCard.mjs";\n','import homeNewsCardsContent from "../../content/site/home-news-cards.json";\n']){
  assert.equal(source.split(line).length,2,'news card import missing or duplicated');source=source.replace(line,'');
 }
 return source;
}

// Restore only the homepage review cards after validating the data and DOM.
async function restoreReviewCards(source,locale){
 const index=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
 const path=locale==='en'?'/':'/ar/الرئيسية/';
 const raw=await readFile(`source/wordpress/${index[path].desktop.file}`,'utf8');
 const {body}=pageModel(raw);
 const savedData=JSON.parse(await readFile('content/site/home-review-cards.json','utf8'));
 assert.deepEqual(homeReviewCards(body,locale).copy,savedData[locale],`unexpected ${locale} review card data`);
 const cards=[];
 function scan(node){if((attr(node,'class')||'').split(/\s+/).includes('review'))cards.push(node);for(const child of node.childNodes??[])scan(child)}scan(body);
 assert.equal(cards.length,11,`unexpected ${locale} review card count`);
 for(const [i,card] of cards.entries()){
  const marker=`                          <HomeReviewCard review={homeReviewCardsContent["${locale}"][${i}]} />`;
  assert.equal(source.split(marker).length,2,`unexpected ${locale} review card marker ${i}`);
  source=source.replace(marker,toJSX(card,{indent:13}));
 }
 for(const line of ['import HomeReviewCard from "../core/HomeReviewCard.mjs";\n','import homeReviewCardsContent from "../../content/site/home-review-cards.json";\n']){
  assert.equal(source.split(line).length,2,'review card import missing or duplicated');source=source.replace(line,'');
 }
 return source;
}

// Restore business copy and CTA link markers only after their data is verified.
async function restoreBusiness(source,locale){
 const index=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
 const path=locale==='en'?'/':'/ar/الرئيسية/';
 const {body}=pageModel(await readFile(`source/wordpress/${index[path].desktop.file}`,'utf8'));
 const data=JSON.parse(await readFile('content/site/home-business.json','utf8'))[locale];
 assert.deepEqual(homeBusiness(body,locale).copy,data,`unexpected ${locale} business data`);
 const nodes=new Map();function scan(n){const id=attr(n,'data-id');if(id&&Object.hasOwn(data.widgets,id))nodes.set(id,n);for(const c of n.childNodes??[])scan(c)}scan(body);
 for(const [id,node] of nodes){
  const token=`<HomeBusinessText widget={homeBusinessContent["${locale}"].widgets["${id}"]} />`;
  const line=source.split('\n').filter(x=>x.trim()===token);assert.equal(line.length,1,`unexpected business widget ${id}`);
  const indentation=line[0].length-token.length;assert.equal(indentation%2,0);source=source.replace(line[0],toJSX(node,{indent:indentation/2}));
 }
 assert.equal(nodes.size,Object.keys(data.widgets).length);
 for(const [id,href] of Object.entries(data.links)){
  const token=`href={homeBusinessContent["${locale}"].links["${id}"]}`;
  assert.equal(source.split(token).length,2,`unexpected business CTA ${id}`);source=source.replace(token,`href={${JSON.stringify(href)}}`);
 }
 for(const line of ['import HomeBusinessText from "../core/HomeBusinessText.mjs";\n','import homeBusinessContent from "../../content/site/home-business.json";\n']){
  assert.equal(source.split(line).length,2,'business import missing or duplicated');source=source.replace(line,'');
 }
 return source;
}

// Restore only extracted copy in the news, articles and FAQ sections.
async function restoreSectionCopy(source,locale){
 const index=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
 const path=locale==='en'?'/':'/ar/الرئيسية/';
 const {body}=pageModel(await readFile(`source/wordpress/${index[path].desktop.file}`,'utf8'));
 const data=JSON.parse(await readFile('content/site/home-section-copy.json','utf8'))[locale];
 assert.deepEqual(homeSectionCopy(body,locale).copy,data,`unexpected ${locale} section copy`);
 const nodes=new Map();function scan(n){const id=attr(n,'data-id');if(id&&Object.hasOwn(data,id)){assert.ok(!nodes.has(id),`duplicate section id ${id}`);nodes.set(id,n)}for(const c of n.childNodes??[])scan(c)}scan(body);
 assert.equal(nodes.size,Object.keys(data).length);
 for(const [id,node] of nodes){
  const token=`<HomeSectionCopy widget={homeSectionCopyContent["${locale}"]["${id}"]} />`;
  const lines=source.split('\n').filter(x=>x.trim()===token);assert.equal(lines.length,1,`unexpected section widget ${id}`);
  const indent=lines[0].length-token.length;assert.equal(indent%2,0);source=source.replace(lines[0],toJSX(node,{indent:indent/2}));
 }
 for(const line of ['import HomeSectionCopy from "../core/HomeSectionCopy.mjs";\n','import homeSectionCopyContent from "../../content/site/home-section-copy.json";\n']){
  assert.equal(source.split(line).length,2,'section copy import missing or duplicated');source=source.replace(line,'');
 }
 return source;
}

// Restore only extracted therapist fields; ratings and links remain untouched.
async function restoreHomeTherapists(source,locale){
 const index=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
 const path=locale==='en'?'/':'/ar/الرئيسية/';
 const {body}=pageModel(await readFile(`source/wordpress/${index[path].desktop.file}`,'utf8'));
 const data=JSON.parse(await readFile('content/site/home-therapists.json','utf8'))[locale],result=homeTherapists(body,locale);
 assert.deepEqual(result.copy,data,`unexpected ${locale} therapist data`);assert.equal(result.fields.size,48);
 for(const [node,{index,key}] of result.fields){
  const expr=`homeTherapistsContent["${locale}"][${index}].${key}`;
  const token=key==='portrait'?`<HomeTherapistPortrait attrs={${expr}} />`:`<HomeTherapistText field={${expr}} />`;
  const lines=source.split('\n').filter(x=>x.trim()===token);assert.equal(lines.length,1,`unexpected therapist field ${index} ${key}`);
  const indent=lines[0].length-token.length;assert.equal(indent%2,0);source=source.replace(lines[0],toJSX(node,{indent:indent/2}));
 }
 for(const line of ['import { HomeTherapistText, HomeTherapistPortrait } from "../core/HomeTherapistFields.mjs";\n','import homeTherapistsContent from "../../content/site/home-therapists.json";\n']){
  assert.equal(source.split(line).length,2,'therapist import missing or duplicated');source=source.replace(line,'');
 }
 return source;
}

async function restoreCareCopy(source, locale) {
 const index = JSON.parse(await readFile('source/wordpress/index.json', 'utf8'));
 const path = locale === 'en' ? '/' : '/ar/الرئيسية/';
 const { body } = pageModel(await readFile(`source/wordpress/${index[path].desktop.file}`, 'utf8'));
 const data = JSON.parse(await readFile('content/site/home-care-copy.json', 'utf8'))[locale];
 assert.deepEqual(homeCareCopy(body, locale).copy, data);
 for (const [field, definition] of Object.entries(careFields)) {
  const id = typeof definition.id === 'string' ? definition.id : definition.id[locale];
  const nodes = [];
  function visit(node) {
   if (attr(node, 'data-id') === id) nodes.push(node);
   for (const child of node.childNodes ?? []) visit(child);
  }
  visit(body);
  assert.equal(nodes.length, 1);
  const token = `<HomeCareCopy locale={"${locale}"} field={"${field}"} copy={homeCareContent["${locale}"]} />`;
  const lines = source.split('\n').filter(line => line.trim() === token);
  assert.equal(lines.length, 1, `unexpected care widget ${field}`);
  const indent = lines[0].length - token.length;
  assert.equal(indent % 2, 0);
  source = source.replace(lines[0], toJSX(nodes[0], { indent: indent / 2 }));
 }
 for (const imported of ['import HomeCareCopy from "../core/HomeCareCopy.mjs";\n', 'import homeCareContent from "../../content/site/home-care-copy.json";\n']) {
  assert.equal(source.split(imported).length, 2);
  source = source.replace(imported, '');
 }
 return source;
}

test('conversion preserves the rest of each page byte for byte',async()=>{
 const hashes=JSON.parse(await readFile(new URL('./home-headline-digests.json',import.meta.url)));
 for(const [file,locale] of [['ContentP11.jsx','en'],['ContentP1910.jsx','ar']]){
  const updated=(await readFile(new URL('../../components/content/'+file,import.meta.url),'utf8')).replace(/ primary=\{!?mobile\}/g, '');
  const output=updated.replace(/href=\{"\/(?:therapists|ar\/المعالجون)\/[^"]+\/"\} data-nafsi-profile-id=\{"([a-f0-9]{24})"\}/g, (_, id) => `href={"${locale === 'ar' ? '/ar/المعالج/' : '/therapist-profile/'}?id=${id}"}`);
  const withoutOrder=restoreHomeArticleOrder(output,locale);
  const original=restoreHomeHeadline(withoutOrder,locale);
  // The Arabic homepage deliberately repairs eight profile links; undo only
  // those independently tested changes when comparing the historical digest.
  const restoredCards = await restoreHomeTherapists(await restoreSectionCopy(await restoreBusiness(await restoreReviewCards(await restoreNewsCards(await restoreArticleCards(original,locale),locale),locale),locale),locale),locale);
  const undeduplicated = restoreHomeMoodGifs(await restoreCareCopy(restoredCards, locale), file.slice(0, -4));
  const baseline = locale === 'ar' ? undeduplicated.replace(/href=\{"\/ar\/المعالج\/\?id=([0-9a-f]{24})"\} className=\{"therapist-card-link"\}/g, 'href={"/المعالج/?id=$1"} className={"therapist-card-link"}') : undeduplicated;
  assert.equal(createHash('sha256').update(baseline).digest('hex'),hashes[file]);
  assert.equal(convertHomeHeadline(original,locale),withoutOrder);
  assert.equal(convertHomeArticleOrder(withoutOrder,locale),output);
  assert.throws(()=>convertHomeHeadline(original.replace('blur-text-reveal','changed-selector'),locale),/Changed/);
 }
});

test('card restoration rejects a missing or duplicated marker',async()=>{
 const original=restoreHomeArticleOrder(await readFile('components/content/ContentP11.jsx','utf8'),'en');
 const marker='                          <HomeArticleCard article={homeArticleCardsContent["en"][0]} />';
 await assert.rejects(restoreArticleCards(original.replace(marker,''),'en'),/article card marker/);
 await assert.rejects(restoreArticleCards(original.replace(marker,`${marker}\n${marker}`),'en'),/article card marker/);
});

test('news card restoration rejects a missing or duplicated marker',async()=>{
 const original=await readFile('components/content/ContentP11.jsx','utf8');
 const marker='                        <HomeNewsCard news={homeNewsCardsContent["en"][0]} />';
 await assert.rejects(restoreNewsCards(original.replace(marker,''),'en'),/news card marker/);
 await assert.rejects(restoreNewsCards(original.replace(marker,`${marker}\n${marker}`),'en'),/news card marker/);
});

test('review restoration rejects a missing or duplicated marker',async()=>{
 const original=await readFile('components/content/ContentP11.jsx','utf8');
 const marker='                          <HomeReviewCard review={homeReviewCardsContent["en"][0]} />';
 await assert.rejects(restoreReviewCards(original.replace(marker,''),'en'),/review card marker/);
 await assert.rejects(restoreReviewCards(original.replace(marker,`${marker}\n${marker}`),'en'),/review card marker/);
});

test('business restoration rejects missing or duplicated text markers',async()=>{
 const original=await readFile('components/content/ContentP11.jsx','utf8');
 const token='<HomeBusinessText widget={homeBusinessContent["en"].widgets["ea95af3"]} />';
 await assert.rejects(restoreBusiness(original.replace(token,''),'en'),/business widget/);
 await assert.rejects(restoreBusiness(original.replace(token,`${token}\n${token}`),'en'),/business widget/);
});

test('section copy restoration rejects missing or duplicated markers',async()=>{
 const original=await readFile('components/content/ContentP11.jsx','utf8');
 const token='<HomeSectionCopy widget={homeSectionCopyContent["en"]["d3c9751"]} />';
 await assert.rejects(restoreSectionCopy(original.replace(token,''),'en'),/section widget/);
 await assert.rejects(restoreSectionCopy(original.replace(token,`${token}\n${token}`),'en'),/section widget/);
});

test('therapist restoration rejects missing or duplicated field markers',async()=>{
 const original=await readFile('components/content/ContentP11.jsx','utf8');
 const token='<HomeTherapistText field={homeTherapistsContent["en"][0].name} />';
 await assert.rejects(restoreHomeTherapists(original.replace(token,''),'en'),/therapist field/);
 await assert.rejects(restoreHomeTherapists(original.replace(token,`${token}\n${token}`),'en'),/therapist field/);
});

test('unsupported locales are rejected'    ,()=>assert.throws(()=>renderToStaticMarkup(createElement(HomeHeroHeadline,{locale:'fr'})),/Unsupported/));
