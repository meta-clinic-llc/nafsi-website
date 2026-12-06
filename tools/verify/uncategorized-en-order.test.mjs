import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pageModel,attr} from '../source/page-model.mjs';
import {toJSX} from '../source/jsx.mjs';
import {uncategorizedOrder} from '../source/uncategorized-en-order.mjs';
function find(n,fn){if(fn(n))return n;for(const c of n.childNodes??[]){const v=find(c,fn);if(v)return v}}
test('ordered archive preserves recorded card markup, both sets of ids and mobile excerpts',async()=>{
 const order=JSON.parse(await readFile('content/uncategorized-en-orders.json','utf8'));
 assert.deepEqual(order.desktop,['873','874','875','876','877','878','879','881','883','885']);
 assert.deepEqual(order.mobile,['874','875','876','877','878','879','881','883','885','873']);
 const idx=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
 const {body}=pageModel(await readFile(`source/wordpress/${idx['/category/uncategorized/'].desktop.file}`,'utf8'));
 const root=find(body,n=>attr(n,'id')==='content');assert.ok(root);
 const input=`// /category/uncategorized/\nexport default function ContentRc0db3a13() {\n  return (\n${toJSX(root,{indent:2})}\n  );\n}\n`;
 const output=uncategorizedOrder(input,order);
 assert.equal(output,await readFile('components/content/ContentRc0db3a13.jsx','utf8'));
 assert.match(output,/mobileVariants=\{\{/);
 assert.match(output,/platform\. Why \[…\]/);assert.match(output,/A recent"\}/);
 assert.throws(()=>uncategorizedOrder(input,{...order,mobile:[...order.mobile.slice(0,9),order.mobile[0]]}),/Invalid/);
 assert.throws(()=>uncategorizedOrder(input.replace('platform. Why"}','platform. changed"}'),order),/Changed/);
});
