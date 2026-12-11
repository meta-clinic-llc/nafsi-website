import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import Module from 'node:module';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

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

test('unapproved crisis instructions are withheld in both languages', async () => {
  const component = compile(await readFile(base, 'utf8'));
  const copy = JSON.parse(await readFile('content/shared/emergency-resources.json', 'utf8'));
  for (const locale of ['en', 'ar']) {
    assert.equal(copy[locale].approvalStatus, 'pending');
    assert.equal(copy[locale].crisisText, '');
    assert.equal(renderToStaticMarkup(createElement(component, { locale })), '');
  }
  assert.throws(() => renderToStaticMarkup(createElement(component, { locale: 'fr' })), /Unknown emergency/);
});
