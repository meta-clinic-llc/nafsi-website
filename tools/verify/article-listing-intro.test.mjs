import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import Module from 'node:module';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { migrateArticleListingIntro, restoreArticleListingIntro } from '../source/article-listing-intro.mjs';
import { seoHeadings } from '../source/seo-headings.mjs';
import approvedPageSeo from '../../content/shared/page-seo.json' with { type: 'json' };
import intro from '../../content/shared/article-listing-intro.json' with { type: 'json' };

const require = createRequire(import.meta.url);
const babel = require('next/dist/compiled/babel/core');
const preset = require('next/dist/compiled/babel/preset-react');
const commonjs = require('next/dist/compiled/babel/plugin-transform-modules-commonjs');
const componentUrl = new URL('../../components/core/ArticleListingIntro.jsx', import.meta.url);
const baselines = {
  ContentP1813: ['en', '2622d2f98ecbe9b4329d3089a1b2bfe63a338f20c1e2e05d65cb14155ce985dc'],
  ContentP2391: ['ar', '1916e52b6ce702118a48f2d4b046fa0ec4ea2c08f4c729da1772596bdac19ef4'],
};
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

test('article lists preserve their layout with approved H1s and subordinate card headings', async () => {
  const component = compile(await readFile(componentUrl, 'utf8'));
  for (const [name, [locale, digest]] of Object.entries(baselines)) {
    const current = await readFile(new URL(`../../components/content/${name}.jsx`, import.meta.url), 'utf8');
    const previous = restoreArticleListingIntro(current.replaceAll(' headingTag={"h3"}', ''), name);
    if (locale === 'en') assert.equal(createHash('sha256').update(previous).digest('hex'), digest);
    assert.equal(seoHeadings(migrateArticleListingIntro(previous, name), name), current);
    const start = previous.indexOf('                      <div className={"elementor-element elementor-element-41976f4');
    const end = previous.indexOf('                      <div className={"elementor-element elementor-element-78cca24', start);
    assert.ok(start >= 0 && end > start);
    const legacy = compile(`export default function Previous() { return (<>${previous.slice(start, end).trimStart()}</>); }`);
    const expected = renderToStaticMarkup(createElement(legacy)).replace('<h2 ', '<h1 ').replace('</h2>', '</h1>').replace(intro[locale].heading, approvedPageSeo[locale === 'ar' ? '/ar/المدونات/' : '/articles/'].h1);
    assert.equal(renderToStaticMarkup(createElement(component, { locale })), expected, locale);
    assert.throws(() => migrateArticleListingIntro(previous.replaceAll('elementor-element-41976f4', 'changed'), name), /Unexpected/);
    assert.throws(() => migrateArticleListingIntro(previous.replace('elementor-element-41976f4', 'changed'), name), /Unexpected/);
  }
});
