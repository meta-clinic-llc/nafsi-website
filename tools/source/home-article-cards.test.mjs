import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pageModel} from './page-model.mjs';
import {homeArticleCards} from './home-article-cards.mjs';
const index=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
for(const [path,locale] of [['/','en'],['/ar/الرئيسية/','ar']]) test(`extracts six ${locale} homepage article cards and validates the generated DOM`,async()=>{
 const html=await readFile(`source/wordpress/${index[path].desktop.file}`,'utf8');
 const {body}=pageModel(html); const result=homeArticleCards(body,locale);
 assert.equal(result.copy.length,6); assert.ok(result.copy.every(card=>card.title&&card.href&&card.image.src&&card.sources.length===2));
 assert.equal(new Set(result.copy.map(card=>card.href)).size,6);
});
test('fails closed on unexpected locale or missing cards',()=>{
 assert.throws(()=>homeArticleCards({childNodes:[]},'fr'),/Unsupported/);
 assert.throws(()=>homeArticleCards({childNodes:[]},'en'),/Unexpected/);
});
