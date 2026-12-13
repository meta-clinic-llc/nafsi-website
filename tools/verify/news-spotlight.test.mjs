import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import Module from 'node:module';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { migrateNewsSpotlight, restoreNewsSpotlight } from '../source/news-spotlight.mjs';
import { restoreNewsShareAnchor } from '../source/news-share-anchor.mjs';

const require = createRequire(import.meta.url);
const babel = require('next/dist/compiled/babel/core');
const preset = require('next/dist/compiled/babel/preset-react');
const commonjs = require('next/dist/compiled/babel/plugin-transform-modules-commonjs');
const componentUrl = new URL('../../components/core/NewsSpotlightIntro.jsx', import.meta.url);
const baselines = JSON.parse(await readFile(new URL('./news-spotlight-digests.json', import.meta.url), 'utf8'));
const imported = 'import NewsSpotlightIntro from "../core/NewsSpotlightIntro.jsx";\n';
function compile(source) {
  const filename = fileURLToPath(componentUrl);
  const compiled = babel.transformSync(source, { filename, babelrc: false, configFile: false,
    presets: [[preset, { runtime: 'automatic' }]], plugins: [commonjs] }).code;
  const module = new Module(filename, require.cache[require.resolve('react')]);
  module.filename = filename;
  module.paths = Module._nodeModulePaths(filename);
  module._compile(compiled, filename);
  return module.exports.default;
}

test('editable news spotlight preserves original HTML and template for both locales', async () => {
  const component = compile(await readFile(componentUrl, 'utf8'));
  for (const [name, locale, startId, endId] of [
    ['SinglePost3164', 'en', '83a0745', 'fec15a0'],
    ['SinglePost3172', 'ar', 'f59b708', '3eeaaac'],
  ]) {
    const current = await readFile(new URL(`../../components/templates/${name}.jsx`, import.meta.url), 'utf8');
    assert.equal(current.split(imported).length, 2);
    const withoutImport = restoreNewsShareAnchor(current.replace(imported, '').replace('import NewsShareAnchor from "../core/NewsShareAnchor.jsx";\n', ''), name);
    const previous = restoreNewsSpotlight(withoutImport, name);
    assert.equal(createHash('sha256').update(previous).digest('hex'), baselines[name], name);
    assert.equal(migrateNewsSpotlight(previous, name), withoutImport);
    const start = previous.indexOf(`                  <div className={"elementor-element elementor-element-${startId}`);
    const end = previous.indexOf(`                  <div className={"elementor-element elementor-element-${endId}`, start);
    assert.ok(start >= 0 && end > start);
    const legacy = compile(`export default function Previous() { return (<>${previous.slice(start, end).trimStart()}</>); }`);
    assert.equal(renderToStaticMarkup(createElement(component, { locale })), renderToStaticMarkup(createElement(legacy)), locale);
    assert.throws(() => migrateNewsSpotlight(previous.replace(startId, 'changed'), name), /Unexpected/);
  }
  assert.throws(() => renderToStaticMarkup(createElement(component, { locale: 'fr' })), /Unsupported/);
});
