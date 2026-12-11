import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire, Module } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseFragment } from 'parse5';
import approvedPageSeo from '../../content/shared/page-seo.json' with { type: 'json' };
import { applySiteSeo } from '../../lib/site-seo.mjs';
import { loadPage, resolve } from '../../lib/pages.mjs';

const require = createRequire(import.meta.url);
const babel = require('next/dist/compiled/babel/core');
const preset = require('next/dist/compiled/babel/preset-react');
const commonjs = require('next/dist/compiled/babel/plugin-transform-modules-commonjs');
const compiledComponents = new Map();
function loadComponent(filename) {
  if (compiledComponents.has(filename)) return compiledComponents.get(filename);
  const module = new Module(filename);
  module.filename = filename;
  module.paths = Module._nodeModulePaths(filename);
  const localRequire = createRequire(filename);
  module.require = identifier => identifier.startsWith('.') && /\.jsx?$/.test(identifier) ? loadComponent(localRequire.resolve(identifier)) : localRequire(identifier);
  module._compile(babel.transformSync(readFileSync(filename, 'utf8'), { filename, babelrc: false, configFile: false, presets: [[preset, { runtime: 'automatic' }]], plugins: [commonjs] }).code, filename);
  compiledComponents.set(filename, module.exports);
  return module.exports;
}
const textOf = node => node.value ?? (node.childNodes || []).map(textOf).join('');
const allNodes = node => [node, ...(node.childNodes || []).flatMap(allNodes)];
const normalize = text => text.replace(/\s+/g, ' ').trim();

for (const [route, approved] of Object.entries(approvedPageSeo)) {
  test(`approved titles, descriptions and headings: ${route}`, async () => {
    const found = resolve(route, new URLSearchParams());
    assert.equal(found.status, 200);
    const page = await loadPage(found.key);
    const snapshot = JSON.parse(readFileSync(`content/site/pages/${found.key}.json`, 'utf8'));
    const title = approved.title || snapshot.head.find(item => item.tag === 'title').html;
    const description = approved.description || snapshot.head.find(item => item.attrs?.name === 'description').attrs.content;
    const titles = page.head.filter(item => item.tag === 'title');
    assert.equal(titles.length, 1);
    assert.equal(titles[0].html, title);
    for (const [attribute, name, expected] of [['name', 'description', description], ['property', 'og:title', title], ['name', 'twitter:title', title], ['property', 'og:description', description], ['name', 'twitter:description', description]]) {
      const matching = page.head.filter(item => item.tag === 'meta' && item.attrs?.[attribute] === name);
      assert.equal(matching.length, 1, name);
      assert.equal(matching[0].attrs.content, expected, name);
    }
    const canonical = new URL(route, 'https://nafsihealth.com').href;
    const schemas = page.head.filter(item => item.attrs?.type === 'application/ld+json').flatMap(item => JSON.parse(item.html)['@graph'] || []);
    const webPages = schemas.filter(node => ['WebPage', 'MedicalWebPage', 'CollectionPage'].includes(node['@type']) && decodeURI(new URL(node.url).href) === decodeURI(canonical));
    assert.ok(webPages.length);
    for (const node of webPages) {
      assert.equal(node.name, title);
      assert.equal(node.description, description);
    }
    assert.deepEqual(page.data, snapshot.data);
    const name = page.content || page.template;
    const directory = page.content ? 'content' : 'templates';
    const component = loadComponent(fileURLToPath(new URL(`../../components/${directory}/${name}.jsx`, import.meta.url))).default;
    for (const mobile of [false, true]) {
      const html = renderToStaticMarkup(createElement(component, { mobile, p: { ...page.facts, ...page.data } }));
      const nodes = allNodes(parseFragment(html));
      const headings = nodes.filter(node => node.tagName === 'h1').map(node => normalize(textOf(node)));
      assert.deepEqual(headings, [approved.h1 || normalize(page.data.postTitleText)], `mobile=${mobile}`);
      if (approved.cardHeading) {
        const cards = nodes.filter(node => node.attrs?.some(attribute => attribute.name === 'data-widget_type' && attribute.value === 'theme-post-title.default'));
        assert.ok(cards.length >= 6);
        for (const card of cards) assert.deepEqual(allNodes(card).filter(node => /^h[1-6]$/.test(node.tagName)).map(node => node.tagName), ['h3']);
      }
    }
  });
}

test('approved metadata wins over regenerated WordPress values without mutating the snapshot', () => {
  for (const [route, approved] of Object.entries(approvedPageSeo)) {
    if (!approved.title) continue;
    const found = resolve(route, new URLSearchParams());
    const snapshot = JSON.parse(readFileSync(`content/site/pages/${found.key}.json`, 'utf8'));
    const original = structuredClone(snapshot);
    const page = applySiteSeo(snapshot);
    assert.equal(page.head.find(item => item.tag === 'title').html, approved.title);
    assert.equal(page.head.find(item => item.attrs?.name === 'description').attrs.content, approved.description);
    assert.deepEqual(snapshot, original);
    assert.deepEqual(applySiteSeo(page), page);
  }
});
