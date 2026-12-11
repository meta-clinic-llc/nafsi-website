import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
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
const base = new URL('../../components/core/FooterContact.jsx', import.meta.url);
function compile(source) {
  const filename = fileURLToPath(base);
  const compiled = babel.transformSync(source, { filename, babelrc: false, configFile: false,
    presets: [[preset, { runtime: 'automatic' }]], plugins: [commonjs] }).code;
  const module = new Module(filename, require.cache[require.resolve('react')]);
  module.filename = filename; module.paths = Module._nodeModulePaths(filename);
  module._compile(compiled, filename);
  return module.exports.default;
}

test('all footer variants preserve markup with the approved Nafsi contact number', async () => {
  const component = compile(await readFile(base, 'utf8'));
  const dir = new URL('../../components/site/', import.meta.url);
  const files = (await readdir(dir)).filter(f => /^Footer(?:317|2310)(?:V\d+)?\.jsx$/.test(f));
  assert.equal(files.length, 20);
  for (const file of files) {
    const locale = file.startsWith('Footer317') ? 'en' : 'ar';
    const normalized = await readFile(new URL(file, dir), 'utf8');
    const source = restoreFooterCopy(file.slice(0,-4), normalized);
    const start = source.indexOf('            <div className={"elementor-element elementor-element-b8db114');
    const end = source.indexOf('\n            </div>', start) + '\n            </div>'.length;
    assert.ok(start >= 0 && end > start, file);
    const original = compile(`export default function Original() { return (${source.slice(start, end)}); }`);
    const expected = renderToStaticMarkup(createElement(original)).replace(/href="tel:[^"]*"/g, 'href="tel:+97143930096"').replaceAll('800 4673', '+971 4 393 0096');
    assert.equal(renderToStaticMarkup(createElement(component, { locale })), expected, file);
  }
  assert.throws(() => renderToStaticMarkup(createElement(component, { locale: 'fr' })), /Unknown footer locale/);
});
