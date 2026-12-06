import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {archiveOrder, uncategorizedExcerptEndings} from '../source/arabic-archive-order.mjs';

test('Arabic archive outputs follow the captured WordPress card orders and retain internal links', async () => {
 const order = JSON.parse(await readFile(new URL('../../content/arabic-archive-orders.json', import.meta.url)));
 const routes = JSON.parse(await readFile(new URL('../../content/site/routes.json', import.meta.url)));
 for (const [name, expected] of [['R26c1187f', order.blogs], ['R2190330f', order.uncategorizedDesktop]]) {
  const source = await readFile(new URL(`../../components/content/Content${name}.jsx`, import.meta.url),'utf8');
  const ids=[...source.matchAll(/<article className=\{"post-(\d+)\b/g)].map(m=>m[1]);
  assert.deepEqual(ids,expected);
  assert.equal(new Set(ids).size,10);
  const articleLinks=[...source.matchAll(/<h2 className=\{"entry-title ast-blog-single-element"\}[\s\S]*?<a href=\{("[^"]+")\}/g)].map(m=>JSON.parse(m[1]));
  assert.equal(articleLinks.length,10);
  for (const href of articleLinks) assert.ok(routes[decodeURIComponent(href)], `Unknown target: ${href}`);
 }
 const uncategorized=await readFile(new URL('../../components/content/ContentR2190330f.jsx',import.meta.url),'utf8');
 assert.ok(uncategorized.includes('<ArabicArchiveResponsive mobile={mobile} cards={{'));
 assert.equal(new Set(order.uncategorizedMobile).size,10);
 assert.deepEqual([...order.uncategorizedMobile].sort(),[...order.uncategorizedDesktop].sort());
});

test('rejects absent or invalid archive cards and mobile ordering', () => {
 assert.throws(()=>archiveOrder('empty','empty',Array(10).fill('1')),/card count/);
 const source=Array.from({length:10},(_,i)=>`              <article className={"post-${i} x"}>\n              </article>`).join('\n');
 assert.throws(()=>archiveOrder(source,source,Array.from({length:10},(_,i)=>String(i)),Array(10).fill('0')),/mobile/);
});

test('uncategorized excerpt endings change only within the observed cards', async () => {
 const current=await readFile(new URL('../../components/content/ContentR2190330f.jsx',import.meta.url),'utf8');
 const captured=current.replace('الإمارات،" + (mobile ? " […]" : "")}', 'الإمارات،"}').replace('مميزات الحزمة"}', 'مميزات الحزمة […]"}');
 assert.notEqual(captured,current);
 assert.equal(uncategorizedExcerptEndings(captured),current);
 assert.throws(()=>uncategorizedExcerptEndings(captured.replace('مميزات الحزمة […]"}', 'different"}')),/Unexpected excerpt/);
 const blog=await readFile(new URL('../../components/content/ContentR26c1187f.jsx',import.meta.url),'utf8');
 assert.match(blog,/الإمارات،"\}/);
 assert.match(blog,/مميزات الحزمة"\}/);
});
