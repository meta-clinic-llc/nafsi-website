import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import HomeArticleCard from '../../components/core/HomeArticleCard.mjs';
import {convertHomeArticleOrder,restoreHomeArticleOrder} from '../source/home-article-order.mjs';
const routes=JSON.parse(await readFile('content/site/routes.json','utf8'));
const expected={en:{desktop:['3190','881','883','885','873','874'],mobile:['3190','885','873','874','875','876']}, ar:{desktop:['3195','2361','2365','2367','2347','2349'],mobile:['3195','2353','2355','2357','2359','2361']}};
for(const locale of ['en','ar']) test(`${locale} snapshots have unique valid local links`,async()=>{
 const content=JSON.parse(await readFile(`content/home-article-live-${locale}.json`,'utf8'));
 for(const device of ['desktop','mobile']){
  const cards=content[device]; assert.equal(cards.length,6);
  const ids=cards.map(c=>c.wrapper.className.match(/\be-loop-item-(\d+)\b/)?.[1]);
  assert.deepEqual(ids,expected[locale][device]); assert.equal(new Set(ids).size,6);
  for(const card of cards){
   assert.ok(Object.hasOwn(routes,decodeURIComponent(card.href)), card.href);
   const html=renderToStaticMarkup(createElement(HomeArticleCard,{article:card}));
   assert.ok(html.includes('href="'+card.href+'"'));
   assert.ok(card.title && Object.hasOwn(card.image,'alt') && card.sources.length===2);
  }
 }
 const path=`components/content/${locale==='en'?'ContentP11':'ContentP1910'}.jsx`;
 const source=await readFile(path,'utf8'); assert.equal(convertHomeArticleOrder(restoreHomeArticleOrder(source,locale),locale),source);
 assert.throws(()=>restoreHomeArticleOrder(source.replace('liveHomeArticles[mobile ? "mobile" : "desktop"][0]','broken'),locale),/marker/);
});
test('unsupported locale fails',()=>assert.throws(()=>convertHomeArticleOrder('', 'fr'),/marker|Unsupported/));
