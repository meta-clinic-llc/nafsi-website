import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pageModel} from '../source/page-model.mjs';
import {homeArticleCards} from '../source/home-article-cards.mjs';
import {assertCurrentCards} from './current-parity.mjs';
test('article list preserves observed ids and valid internal destinations',async()=>{
 const fixture=JSON.parse(await readFile('content/articles-live-en.json','utf8'));
 const routes=JSON.parse(await readFile('content/site/routes.json','utf8'));
 for(const view of ['desktop','mobile']){
  const cards=fixture[view];const ids=cards.map(c=>c.wrapper.className.match(/\be-loop-item-(\d+)\b/)?.[1]);
  assertCurrentCards('articles-live-en',view,cards);assert.equal(new Set(ids).size,9);
  for(const c of cards){assert.ok(Object.hasOwn(routes,c.href),c.href);assert.ok(c.title && c.sources.length===2 && Object.hasOwn(c.image,'alt'));}
 }
 const idx=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
 const model=pageModel(await readFile(`source/wordpress/${idx['/articles/'].desktop.file}`,'utf8'));
 assert.equal(homeArticleCards(model.body,'en',9).copy.length,9);
 const generated=await readFile('components/content/ContentP1813.jsx','utf8');
 for(let i=0;i<9;i++)assert.equal(generated.split(`listingArticleCards[mobile ? "mobile" : "desktop"][${i}]`).length,2);
 assert.match(generated,/function ContentP1813\(\{ mobile \}\)/);
});
