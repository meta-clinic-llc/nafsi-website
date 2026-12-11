import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import Module from 'node:module';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { migrateArticleBackLink, restoreArticleBackLink } from '../source/article-back-link.mjs';
import { restoreNativeArticleBody } from './restore-native-article-body.mjs';

const require = createRequire(import.meta.url);
const babel = require('next/dist/compiled/babel/core');
const preset = require('next/dist/compiled/babel/preset-react');
const commonjs = require('next/dist/compiled/babel/plugin-transform-modules-commonjs');
const componentUrl = new URL('../../components/core/ArticleBackLink.jsx', import.meta.url);
const baseline = JSON.parse(await readFile(new URL('../source/article-back-link-baseline.json', import.meta.url), 'utf8'));
const digests = JSON.parse(await readFile(new URL('./article-back-link-digests.json', import.meta.url), 'utf8'));
const imported = 'import ArticleBackLink from "../core/ArticleBackLink.jsx";\n';
function compile(source) {
  const filename = fileURLToPath(componentUrl);
  const compiled = babel.transformSync(source, { filename, babelrc: false, configFile: false,
    presets: [[preset, { runtime: 'automatic' }]], plugins: [commonjs] }).code;
  const module = new Module(filename, require.cache[require.resolve('react')]);
  module.filename = filename; module.paths = Module._nodeModulePaths(filename);
  module._compile(compiled, filename);
  return module.exports.default;
}

test('article back link preserves rendered DOM, paths and regenerated templates in both languages', async () => {
  const component = compile(await readFile(componentUrl, 'utf8'));
  for (const [name, locale] of [['SinglePost1802', 'en'], ['SinglePost2384', 'ar']]) {
    const current = restoreNativeArticleBody(await readFile(new URL(`../../components/templates/${name}.jsx`, import.meta.url), 'utf8'), name);
    assert.equal(current.split(imported).length, 2);
    const withoutImport = current.replace(imported, '');
    const previous = restoreArticleBackLink(withoutImport, name);
    assert.equal(createHash('sha256').update(previous).digest('hex'), digests[name]);
    assert.equal(migrateArticleBackLink(previous, name), withoutImport);
    const legacy = compile(`export default function Previous() { return (${baseline[locale]}); }`);
    assert.equal(renderToStaticMarkup(createElement(component, { locale })), renderToStaticMarkup(createElement(legacy)), locale);
    assert.throws(() => migrateArticleBackLink(previous.replace('elementor-element-0cfbc3d', 'changed'), name), /Unexpected/);
  }
  assert.throws(() => renderToStaticMarkup(createElement(component, { locale: 'fr' })), /Unsupported/);
});
