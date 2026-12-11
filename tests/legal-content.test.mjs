import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseFragment, serialize} from 'parse5';
import {pageModel, attr} from '../tools/source/page-model.mjs';
import {legalContent} from '../tools/source/legal-content.mjs';
import {validateLegalWidget} from '../lib/legal-block-schema.mjs';
import {reactProps} from '../lib/html-attrs.mjs';
import LegalWidget from '../components/core/LegalWidget.mjs';

const index = JSON.parse(readFileSync('source/wordpress/index.json'));
const pages = [['/privacy-policy/', 'ContentP1863'], ['/terms-conditions/', 'ContentP1873']];
function tree(route) {return pageModel(readFileSync(`source/wordpress/${index[route].desktop.file}`, 'utf8')).body;}
function find(node, id) {if (attr(node, 'data-id') === id) return node; for (const c of node.childNodes || []) {const found = find(c,id); if (found) return found;}}
function original(node,key) {
  if (node.nodeName === '#text') return /^[ \t\n\r\f]+$/.test(node.value) ? ' ' : node.value;
  return createElement(node.tagName, {...reactProps(Object.fromEntries(node.attrs.map(a => [a.name,a.value]))), key}, ...(node.childNodes || []).map(original));
}
for (const [route, name] of pages) test(`${route} has equivalent React markup and content`, () => {
  const root = tree(route);
  const {widgets} = legalContent(root,name);
  for (const widget of widgets) {
    const before = renderToStaticMarkup(original(find(root,widget.id)));
    const after = renderToStaticMarkup(createElement(LegalWidget,{widget}));
    assert.equal(serialize(parseFragment(after)), serialize(parseFragment(before)));
  }
});

test('rejects unknown legal markup and unsafe attributes', () => {
  const root = tree('/terms-conditions/');
  const widget = find(root, '8623cf2');
  const originalName = widget.childNodes.find(n => n.tagName === 'p').tagName;
  widget.childNodes.find(n => n.tagName === 'p').tagName = 'script';
  assert.throws(() => legalContent(root,'ContentP1873'), /legal element/);
  widget.childNodes.find(n => n.tagName === 'script').tagName = originalName;
  const copy = legalContent(root,'ContentP1873').widgets[1];
  copy.blocks.find(n => n.tag).attrs.onclick = 'alert(1)';
  assert.throws(() => validateLegalWidget(copy), /Unsupported legal attribute/);
});

test('rejects a missing or modified source widget', () => {
  const root = tree('/privacy-policy/');
  find(root, 'cfa3ee1').attrs.push({name: 'onclick', value: 'alert(1)'});
  assert.throws(() => legalContent(root,'ContentP1863'), /Unexpected legal widget/);
});
