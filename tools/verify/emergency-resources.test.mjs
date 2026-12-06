import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import Module from 'node:module';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { restoreFooterCopy } from '../source/footer-copy.mjs';

const require = createRequire(import.meta.url);
const babel = require('next/dist/compiled/babel/core');
const preset = require('next/dist/compiled/babel/preset-react');
const commonjs = require('next/dist/compiled/babel/plugin-transform-modules-commonjs');
const base = new URL('../../components/core/EmergencyResources.jsx', import.meta.url);
function compile(source) {
  const filename = fileURLToPath(base);
  const compiled = babel.transformSync(source, { filename, babelrc: false, configFile: false,
    presets: [[preset, { runtime: 'automatic' }]], plugins: [commonjs] }).code;
  const module = new Module(filename, moduleForRequire);
  module.filename = filename;
  module.paths = Module._nodeModulePaths(filename);
  module._compile(compiled, filename);
  return module.exports.default;
}
const moduleForRequire = require.cache[require.resolve('react')];

test('shared component renders the exact original emergency box for both languages', async () => {
  const component = compile(await readFile(base, 'utf8'));
  for (const [locale, file] of [['en', 'Footer317'], ['ar', 'Footer2310']]) {
    const normalized = await readFile(new URL(`../../components/site/${file}.jsx`, import.meta.url), 'utf8');
    const source = restoreFooterCopy(file, normalized);
    const start = source.indexOf('            <div className={"elementor-element elementor-element-ed400aa');
    const end = source.indexOf('\n            </div>', start) + '\n            </div>'.length;
    assert.ok(start >= 0 && end > start);
    const original = compile(`export default function Original() { return (${source.slice(start, end)}); }`);
    assert.equal(renderToStaticMarkup(createElement(component, { locale })), renderToStaticMarkup(createElement(original)), locale);
  }
});
