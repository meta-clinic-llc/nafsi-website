import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import Module from 'node:module';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {parseFragment} from 'parse5';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {snapshotComponent} from '../source/parity-snapshot.mjs';
import {seoHeadings} from '../source/seo-headings.mjs';
import approvedPageSeo from '../../content/shared/page-seo.json' with { type: 'json' };

const require = createRequire(import.meta.url);
const babel = require('next/dist/compiled/babel/core');
const preset = require('next/dist/compiled/babel/preset-react');
const commonjs = require('next/dist/compiled/babel/plugin-transform-modules-commonjs');
export const observation = JSON.parse(readFileSync(new URL('../../source/parity-2026-12-10.json', import.meta.url)));
function loadComponent(filename) {
  const module = new Module(filename);
  module.filename = filename;
  module.paths = Module._nodeModulePaths(filename);
  const localRequire = createRequire(filename);
  module.require = identifier => identifier.endsWith('.jsx') ? loadComponent(localRequire.resolve(identifier)) : localRequire(identifier);
  module._compile(babel.transformSync(readFileSync(filename, 'utf8'), {filename, babelrc:false, configFile:false, presets:[[preset,{runtime:'automatic'}]], plugins:[commonjs]}).code, filename);
  return module.exports;
}
function tokens(node) {
  if (node.nodeName === '#comment') return null;
  if (node.nodeName === '#text') return node.value.replace(/\s+/g, ' ').trim() || null;
  const attributes = (node.attrs || []).map(attribute => {
    let value = attribute.value;
    if (attribute.name === 'class') value = value.split(/\s+/).filter(Boolean).sort().join(' ');
    if (attribute.name === 'style') value = value.split(';').map(item => item.trim().replace(/\s*:\s*/, ':')).filter(Boolean).join(';');
    if (attribute.name === 'itemscope') value = '';
    return [attribute.name, value];
  }).sort(([left],[right]) => left.localeCompare(right));
  return [node.tagName || node.nodeName, attributes, (node.childNodes || []).map(tokens).filter(Boolean)];
}
export function assertCurrentPage(componentName) {
  const record = observation.pages.find(page => page.component === componentName);
  assert.ok(record, componentName);
  const filename = fileURLToPath(new URL(`../../components/content/${componentName}.jsx`, import.meta.url));
  assert.equal(readFileSync(filename,'utf8'), seoHeadings(snapshotComponent(record), componentName), 'Regeneration must preserve the observation and intentional SEO headings');
  const component = loadComponent(filename).default;
  for (const device of ['desktop','mobile']) {
    const actual = renderToStaticMarkup(createElement(component, {mobile:device==='mobile'}));
    const expected = parseFragment(record[device]);
    if (componentName === 'ContentP2391') {
      function correctHeading(node) {
        const widget = node.parentNode?.attrs?.find(attribute => attribute.name === 'data-id')?.value;
        if (node.tagName === 'h1' && widget === '89d03dd') node.tagName = 'h3';
        if (node.tagName === 'h2' && widget === '41976f4') {
          node.tagName = 'h1';
          node.childNodes = [{nodeName:'#text', value:approvedPageSeo['/ar/المدونات/'].h1}];
        }
        for (const child of node.childNodes || []) correctHeading(child);
      }
      correctHeading(expected);
    }
    assert.deepEqual(tokens(parseFragment(actual)), tokens(expected), `${record.path} ${device}`);
  }
}
export function assertCurrentCards(name, device, cards) {
  const expected = observation.cardCollections[name][device];
  assert.deepEqual(cards.map(card => card.wrapper.className.match(/e-loop-item-(\d+)/)[1]), expected.ids);
  assert.equal(createHash('sha256').update(JSON.stringify(cards)).digest('hex'), expected.sha256);
}
