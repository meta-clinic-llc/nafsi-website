import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import Module from 'node:module';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { migrateArticleSectionHeadings, restoreArticleSectionHeadings } from '../source/article-section-headings.mjs';
import { restoreArticleBackLink } from '../source/article-back-link.mjs';
import { restoreNativeArticleBody } from './restore-native-article-body.mjs';

const require = createRequire(import.meta.url);
const babel = require('next/dist/compiled/babel/core');
const preset = require('next/dist/compiled/babel/preset-react');
const commonjs = require('next/dist/compiled/babel/plugin-transform-modules-commonjs');
const componentUrl = new URL('../../components/core/ArticleSectionHeading.jsx', import.meta.url);
const digests = JSON.parse(await readFile(new URL('./article-section-headings-digests.json', import.meta.url), 'utf8'));
const baseline = JSON.parse(await readFile(new URL('../source/article-section-headings-baseline.json', import.meta.url), 'utf8'));
const imported = 'import ArticleSectionHeading from "../core/ArticleSectionHeading.jsx";\n';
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

test('shared article section headings preserve original output and template in both languages', async () => {
  const component = compile(await readFile(componentUrl, 'utf8'));
  for (const [name, locale] of [['SinglePost1802', 'en'], ['SinglePost2384', 'ar']]) {
    const current = restoreNativeArticleBody(await readFile(new URL(`../../components/templates/${name}.jsx`, import.meta.url), 'utf8'), name);
    assert.equal(current.split(imported).length, 2);
    const withoutImport = restoreArticleBackLink(current.replace('import ArticleBackLink from "../core/ArticleBackLink.jsx";\n', ''), name).replace(imported, '');
    const previous = restoreArticleSectionHeadings(withoutImport, name);
    assert.equal(createHash('sha256').update(previous).digest('hex'), digests[name]);
    assert.equal(migrateArticleSectionHeadings(previous, name), withoutImport);
    for (const field of ['recommended', 'more']) {
      const legacy = compile(`export default function Previous() { return (${baseline[locale][field]}); }`);
      assert.equal(renderToStaticMarkup(createElement(component, { locale, field })), renderToStaticMarkup(createElement(legacy)), `${locale}/${field}`);
    }
    assert.throws(() => migrateArticleSectionHeadings(previous.replace('elementor-element-015db65', 'changed'), name), /Unexpected/);
  }
  assert.throws(() => renderToStaticMarkup(createElement(component, { locale: 'fr', field: 'more' })), /Unsupported/);
});
