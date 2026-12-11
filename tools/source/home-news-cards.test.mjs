import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pageModel} from './page-model.mjs';
import {homeNewsCards} from './home-news-cards.mjs';
const index=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
for(const [path,locale] of [['/','en'],['/ar/الرئيسية/','ar']]) test(`extracts six ${locale} homepage news cards with exact source DOM`,async()=>{
 const html=await readFile(`source/wordpress/${index[path].desktop.file}`,'utf8');
 const {body}=pageModel(html);const result=homeNewsCards(body,locale);
 assert.equal(result.copy.length,6);assert.ok(result.copy.every(card=>card.title&&card.href&&card.cover.image.src));
 assert.equal(new Set(result.copy.map(card=>card.href)).size,6);
 assert.ok(result.copy.some(card=>card.logo));assert.ok(result.copy.some(card=>!card.logo));
});
test('rejects unexpected news locale or missing cards',()=>{
 assert.throws(()=>homeNewsCards({childNodes:[]},'fr'),/Unsupported/);
 assert.throws(()=>homeNewsCards({childNodes:[]},'en'),/Unexpected/);
});
