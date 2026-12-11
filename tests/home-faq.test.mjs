import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pageModel, attr} from '../tools/source/page-model.mjs';
import {homeFaq} from '../tools/source/home-faq.mjs';
const index=JSON.parse(await readFile(new URL('../source/wordpress/index.json',import.meta.url),'utf8'));
async function model(route) {const entry=index[route];return pageModel(await readFile(new URL(`../source/wordpress/${entry.desktop.file}`,import.meta.url),'utf8'));}
for (const [locale,route] of [['en','/'],['ar','/ar/الرئيسية/']]) test(`FAQ ${locale}: extracts all six source questions and validates original DOM`,async()=>{const m=await model(route); const {copy}=homeFaq(m.body,locale); assert.equal(copy.length,6); assert.ok(copy.every(item=>item.question && item.answer && item.outer && item.inner && item.widget));});
test('FAQ extraction rejects structural changes instead of silently dropping them',async()=>{const m=await model('/'); let found; const scan=n=>{if(attr(n,'data-id')==='a067447')found=n;for(const child of n.childNodes||[])scan(child)};scan(m.body);found.attrs.push({name:'data-test-added',value:'lost'});assert.throws(()=>homeFaq(m.body,'en'),/differs from source DOM/);});
