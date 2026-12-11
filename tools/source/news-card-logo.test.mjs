import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pageModel,attr} from './page-model.mjs';
import {innerHTML} from './jsx.mjs';
import {newsCardLogo,migrateNewsCards} from './news-card-logo.mjs';
test('preserves publisher logos and whitespace from all saved English and Arabic news card variants',async()=>{
 const index=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
 const seen=new Set(), languages=new Set();let count=0;
 for(const [path,entry] of Object.entries(index)){
  if(!path.startsWith('/news/')&&!path.startsWith('/ar/news/'))continue;
  const html=await readFile(`source/wordpress/${entry.desktop.file}`,'utf8');const {body}=pageModel(html);
  function scan(node,news=false){
   const id=attr(node,'data-elementor-id');if(attr(node,'data-elementor-type')==='loop-item')news=['961','2371'].includes(id);
   if(news&&attr(node,'data-id')==='22d47d2'){const html=innerHTML(node);newsCardLogo(html);seen.add(html);languages.add(path.startsWith('/ar/')?'ar':'en');count++;}
   for(const child of node.childNodes??[])scan(child,news);
  }scan(body);
 }
 assert.ok(count>=84,`found ${count} news cards`);assert.equal(seen.size,5);assert.deepEqual([...languages].sort(),['ar','en']);
});
test('rejects a changed publisher-logo structure and missing templates',()=>{
 assert.throws(()=>newsCardLogo('<script>alert(1)</script>'),/Unexpected/);
 assert.throws(()=>newsCardLogo('<div>unknown</div>'),/Unexpected/);
 assert.throws(()=>migrateNewsCards(new Map()),/Missing news card template/);
});
