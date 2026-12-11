import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseFragment, serialize} from 'parse5';
import {pageModel, attr} from '../tools/source/page-model.mjs';
import {homeCounters} from '../tools/source/home-counters.mjs';
import {counterIds, validateCounterCopy} from '../lib/home-counters.mjs';
import {reactProps} from '../lib/html-attrs.mjs';
import HomeCounter from '../components/core/HomeCounter.mjs';

const index = JSON.parse(readFileSync('source/wordpress/index.json'));
const data = JSON.parse(readFileSync('content/site/home-counters.json'));
function tree(route) {return pageModel(readFileSync(`source/wordpress/${index[route].desktop.file}`, 'utf8')).body;}
function find(node, id) {if (attr(node, 'data-id') === id) return node; for (const c of node.childNodes || []) {const found = find(c,id); if (found) return found;}}
function original(node,key) {
  if (node.nodeName === '#text') return /^[ \t\n\r\f]+$/.test(node.value) ? ' ' : node.value;
  return createElement(node.tagName, {...reactProps(Object.fromEntries(node.attrs.map(a => [a.name,a.value]))), key}, ...(node.childNodes || []).map(original));
}
for (const [route,locale] of [['/','en'],['/ar/الرئيسية/','ar']]) test(`${locale} counters preserve layouts and render actual values before scripts`, () => {
  const root = tree(route);
  assert.deepEqual(homeCounters(root,locale).copy,data[locale]);
  for (const [variant, ids] of counterIds.entries()) for (const [index,id] of ids.entries()) {
    const value = data[locale][index].value;
    const before = renderToStaticMarkup(original(find(root,id)))
      .replace('data-from-value="0"', `data-from-value="${value}"`)
      .replace(/(class="elementor-counter-number"[^>]*>)0(<\/span>)/, `$1${Number(value).toLocaleString('en-US')}$2`);
    const after = renderToStaticMarkup(createElement(HomeCounter,{copy:data[locale],variant,index}));
    assert.equal(serialize(parseFragment(after)), serialize(parseFragment(before)));
  }
});
test('rejects mismatched responsive copy', () => {
  const root = tree('/');
  const widget = find(root,counterIds[1][0]);
  function change(node) {if(node.nodeName === '#text' && node.value === 'Nafsi Users') node.value += ' changed'; for(const child of node.childNodes || []) change(child);}
  change(widget);
  assert.throws(() => homeCounters(root,'en'), /variants differ/);
});
test('rejects changed markup and invalid counter data', () => {
  const root = tree('/');
  find(root,counterIds[0][0]).attrs.push({name:'onclick',value:'bad()'});
  assert.throws(() => homeCounters(root,'en'), /Unexpected homepage counter/);
  assert.throws(() => validateCounterCopy([{title:'x',value:'4',suffix:'y'}]), /Invalid homepage/);
  assert.throws(() => HomeCounter({copy:data.en,variant:0,index:3}), /Invalid homepage/);
});
