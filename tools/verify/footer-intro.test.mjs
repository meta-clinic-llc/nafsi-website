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
const componentUrl = new URL('../../components/core/FooterIntro.jsx', import.meta.url);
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

test('footer intro reproduces the original HTML in both languages', async () => {
  const component = compile(await readFile(componentUrl, 'utf8'));
  for (const [locale, file] of [['en', 'Footer317'], ['ar', 'Footer2310']]) {
    const normalized = await readFile(new URL(`../../components/site/${file}.jsx`, import.meta.url), 'utf8');
    const original = restoreFooterCopy(file, normalized);
    const start = original.indexOf('              <div className={"elementor-element elementor-element-b337588');
    const end = original.indexOf('              <div className={"elementor-element elementor-element-97beebc', start);
    assert.ok(start >= 0 && end > start);
    const previous = compile(`export default function Previous() { return (<>${original.slice(start, end).trimStart()}</>); }`);
    assert.equal(renderToStaticMarkup(createElement(component, { locale })), renderToStaticMarkup(createElement(previous)), locale);
  }
});
