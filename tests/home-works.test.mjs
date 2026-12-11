import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseFragment, serialize} from 'parse5';
import {pageModel, attr} from '../tools/source/page-model.mjs';
import {homeWorks} from '../tools/source/home-works.mjs';
import {worksIds, validateWorksCopy} from '../lib/home-works.mjs';
import {reactProps} from '../lib/html-attrs.mjs';
import HomeWorksStep from '../components/core/HomeWorksStep.mjs';

const index = JSON.parse(readFileSync('source/wordpress/index.json'));
const data = JSON.parse(readFileSync('content/site/home-works.json'));
function tree(route) {return pageModel(readFileSync(`source/wordpress/${index[route].desktop.file}`, 'utf8')).body;}
function find(node, id) {if (attr(node, 'data-id') === id) return node; for (const c of node.childNodes || []) {const found = find(c,id); if (found) return found;}}
function original(node,key) {
  if (node.nodeName === '#text') return /^[ \t\n\r\f]+$/.test(node.value) ? ' ' : node.value;
  return createElement(node.tagName, {...reactProps(Object.fromEntries(node.attrs.map(a => [a.name,a.value]))), key}, ...(node.childNodes || []).map(original));
}
for (const [route,locale] of [['/','en'],['/ar/الرئيسية/','ar']]) test(`${locale} responsive steps preserve rendered DOM`, () => {
  const root = tree(route);
  homeWorks(root,locale);
  for (const [variant, ids] of worksIds.entries()) for (const [step,id] of ids.entries()) {
    const before = renderToStaticMarkup(original(find(root,id)));
    const after = renderToStaticMarkup(createElement(HomeWorksStep,{copy:data[locale],variant,step}));
    assert.equal(serialize(parseFragment(after)), serialize(parseFragment(before)));
  }
});

test('rejects mismatched responsive copy', () => {
  const root = tree('/');
  const widget = find(root,worksIds[1][0]);
  function change(node) {if(node.nodeName === '#text' && node.value.includes('Browse and Filter')) node.value += ' changed'; for(const child of node.childNodes || []) change(child);}
  change(widget);
  assert.throws(() => homeWorks(root,'en'), /variants differ/);
});

test('rejects malformed source and unsafe data', () => {
  const root = tree('/');
  const widget = find(root,worksIds[0][0]);
  widget.attrs.push({name:'onclick',value:'bad()'});
  assert.throws(() => homeWorks(root,'en'), /Unexpected homepage step/);
  assert.throws(() => validateWorksCopy([{title:'x',description:'y',onclick:'bad'}]), /Invalid homepage/);
});
