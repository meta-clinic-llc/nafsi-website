import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { replaceAuthorArchive } from '../source/author-archive.mjs';
import { attr } from '../source/page-model.mjs';

const fixture = JSON.parse(await readFile('source/wordpress/author-nareman-cards.json', 'utf8'));
const routes = JSON.parse(await readFile('content/site/routes.json', 'utf8'));
const tags = new Set(['#text','article','div','a','picture','source','img','span','h2','header','p']);
const descendants = (node, predicate, results = []) => { if (predicate(node)) results.push(node); for (const child of node.childNodes ?? []) descendants(child, predicate, results); return results; };
const elem = (tagName, attrs = [], childNodes = []) => ({nodeName:tagName, tagName, attrs, childNodes});
const makeRow = () => elem('section', [], [elem('main', [{name:'id',value:'main'}], [elem('div',[{name:'class',value:'ast-row'}], Array.from({length:10}, (_,i) => elem('article',[{name:'id',value:`post-${i}`}])) )])]);

test('recorded cards retain the observed order and only valid local destinations', () => {
  const cards = fixture.cards;
  assert.deepEqual(cards.map(n => attr(n,'id')), ['post-3190','post-873','post-874','post-875','post-876','post-877','post-878','post-879','post-881','post-883']);
  for (const card of cards) {
    for (const node of descendants(card, () => true)) { assert.ok(tags.has(node.nodeName)); for (const a of node.attrs ?? []) assert.ok(!/^on/i.test(a.name)); }
    const links = descendants(card, n => n.tagName === 'a' && attr(n,'rel') === 'bookmark');
    assert.equal(links.length,1);
    assert.ok(Object.hasOwn(routes,attr(links[0],'href')), attr(links[0],'href'));
  }
});
test('replacement keeps archive layout and rejects malformed cards', () => {
  const root = makeRow(); replaceAuthorArchive(root,fixture.cards);
  assert.deepEqual(descendants(root,n=>n.tagName==='article').map(n=>attr(n,'id')),fixture.cards.map(n=>attr(n,'id')));
  assert.throws(()=>replaceAuthorArchive(makeRow(),fixture.cards.slice(1)), /Unexpected/);
  const duplicate = structuredClone(fixture.cards); duplicate[1] = duplicate[0];
  assert.throws(()=>replaceAuthorArchive(makeRow(),duplicate), /Invalid/);
});
