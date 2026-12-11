import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import Module from 'node:module';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { newsShareScript } from '../source/news-share-script.mjs';
import { chromium } from 'playwright';

const require = createRequire(import.meta.url);
const babel = require('next/dist/compiled/babel/core');
const preset = require('next/dist/compiled/babel/preset-react');
const commonjs = require('next/dist/compiled/babel/plugin-transform-modules-commonjs');
const filename = fileURLToPath(new URL('../../components/core/NewsShareAnchor.jsx', import.meta.url));
const source = await readFile(filename, 'utf8');
const compiled = babel.transformSync(source, { filename, babelrc: false, configFile: false, presets: [[preset, {runtime:'automatic'}]], plugins: [commonjs] }).code;
const compiledModule = new Module(filename, require.cache[require.resolve('react')]);
compiledModule.filename = filename;
compiledModule.paths = Module._nodeModulePaths(filename);
compiledModule._compile(compiled, filename);
const Anchor = compiledModule.exports.default;

test('news sharing copies the current URL and restores each label', async () => {
  const browser = await chromium.launch({headless: true});
  try {
    for (const [locale, original] of [['en','share'], ['ar','مشاركة']]) {
      for (const width of [390, 1440]) {
        const page = await browser.newPage({viewport:{width,height:800}});
        await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {value:{writeText: async text => {window.copiedUrl = text;}}}));
        const anchor = renderToStaticMarkup(createElement(Anchor, {locale, href:'#'}));
        await page.route('https://fixture.invalid/**', route => route.fulfill({status:200, contentType:'text/html', body:`<!doctype html><html><head><meta charset="utf-8"><script>${newsShareScript}</script></head><body>${anchor}</body></html>`}));
        await page.goto('https://fixture.invalid/test-article?lang=' + locale);
        await page.locator('#share-button').click();
        await page.getByText('Copied!').waitFor();
        assert.equal(await page.evaluate(() => window.copiedUrl), `https://fixture.invalid/test-article?lang=${locale}`);
        await page.waitForFunction(expected => document.querySelector('.elementor-button-text').innerText.trim() === expected, original, {timeout:4000});
        await page.close();
      }
    }
  } finally { await browser.close(); }
});
