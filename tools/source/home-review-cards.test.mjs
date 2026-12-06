import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {pageModel} from './page-model.mjs';import {homeReviewCards} from './home-review-cards.mjs';
const index=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
for(const [path,locale] of [['/','en'],['/ar/الرئيسية/','ar']])test(`extracts all ${locale} homepage reviews and checks their DOM`,async()=>{
 const raw=await readFile(`source/wordpress/${index[path].desktop.file}`,'utf8');const {body}=pageModel(raw);const cards=homeReviewCards(body,locale).copy;
 assert.equal(cards.length,11);assert.ok(cards.every(c=>c.title&&c.stars.src&&c.body.parts?.length&&c.author.parts?.length));
 assert.ok(cards.some(c=>c.body.parts.includes(null)),'preserves line breaks');
});
test('rejects invalid locale and missing reviews',()=>{assert.throws(()=>homeReviewCards({childNodes:[]},'fr'),/Unsupported/);assert.throws(()=>homeReviewCards({childNodes:[]},'en'),/Unexpected/)});
