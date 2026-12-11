import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pageModel,attr} from '../tools/source/page-model.mjs';
import {innerHTML} from '../tools/source/jsx.mjs';
import {newsContent} from '../tools/source/news-content.mjs';
test('all 14 news bodies are derived from their saved source, including absent bodies',async()=>{
 const index=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
 const fixtures=JSON.parse(await readFile('tests/fixtures/news-original.json','utf8'));
 assert.equal(Object.keys(fixtures).length,14);

 for(const [file,fixture] of Object.entries(fixtures)){
  const page=JSON.parse(await readFile(`content/site/pages/${file}`,'utf8'));
  assert.ok(index[page.route],`missing saved source ${page.route}`);
  const html=await readFile(`source/wordpress/${index[page.route].desktop.file}`,'utf8');
  const {body}=pageModel(html);const id=fixture.locale==='ar'?'1d588dc':'71b79ea';const found=[];
  function scan(node){if(attr(node,'data-id')===id)found.push(node);for(const c of node.childNodes??[])scan(c)}scan(body);
  assert.equal(found.length,1,`${file} source content container`);
  const source=innerHTML(found[0]);assert.equal(source,fixture.html,`${file} saved fixture drift`);
  const content=newsContent(source,fixture.locale);assert.deepEqual(content,page.data.newsContent,`${file} generated content drift`);
  const sourceHasBody=found[0].childNodes.some(n=>attr(n,'data-widget_type')==='theme-post-content.default');
  assert.equal(content.bodyBlocks!==null,sourceHasBody,`${file} body presence differs from source`);
 }
});
