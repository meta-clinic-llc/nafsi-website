import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { seoHeadings } from '../source/seo-headings.mjs';
import HomeHeroHeadline from '../../components/core/HomeHeroHeadline.mjs';
import HomeArticleCard from '../../components/core/HomeArticleCard.mjs';
import HomeNewsCard from '../../components/core/HomeNewsCard.mjs';
import LegalWidget from '../../components/core/LegalWidget.mjs';

test('heading corrections are idempotent and survive source regeneration', async () => {
  for (const name of ['ContentP11', 'ContentP1910', 'ContentP1353', 'ContentP2144', 'ContentP1863', 'ContentP1873', 'ContentP1813', 'ContentP2391', 'Card961', 'Card2371']) {
    const directory = name.startsWith('Card') ? 'templates/cards' : 'content';
    const source = await readFile('components/' + directory + '/' + name + '.jsx', 'utf8');
    assert.equal(seoHeadings(source, name), source, name);
  }
  const directory = '<h2 className={"elementor-heading-title elementor-size-default"}>Therapists</h2><h2>FAQ</h2>';
  assert.equal(seoHeadings(directory, 'ContentP1353'), '<h1 className={"elementor-heading-title elementor-size-default"}>{"Find a therapist in the UAE"}</h1><h2>FAQ</h2>');
});

test('exactly one responsive home headline is primary without changing its content', () => {
  for (const locale of ['en', 'ar']) for (const device of [false, true]) {
    const html = [false, true].map(mobile => renderToStaticMarkup(createElement(HomeHeroHeadline, { locale, mobile, primary: mobile === device }))).join('');
    assert.equal([...html.matchAll(/<h1 /g)].length, 1);
    assert.equal([...html.matchAll(/<h2 /g)].length, 1);
  }
});

test('home cards are subordinate headings and legal page titles retain visible text', async () => {
  const articles = JSON.parse(await readFile('content/site/home-article-cards.json', 'utf8'));
  const news = JSON.parse(await readFile('content/site/home-news-cards.json', 'utf8'));
  const legal = JSON.parse(await readFile('content/site/legal.json', 'utf8'));
  for (const locale of ['en', 'ar']) {
    for (const html of [renderToStaticMarkup(createElement(HomeArticleCard, { article: articles[locale][0] })), renderToStaticMarkup(createElement(HomeNewsCard, { news: news[locale][0] }))]) {
      assert.doesNotMatch(html, /<h1/);
      assert.equal([...html.matchAll(/<h2 /g)].length, 1);
    }
  }
  for (const [name, title] of [['ContentP1863', 'Privacy Policy'], ['ContentP1873', 'Terms and Conditions']]) {
    const widget = legal[name][0];
    const before = renderToStaticMarkup(createElement(LegalWidget, { widget }));
    const after = renderToStaticMarkup(createElement(LegalWidget, { widget, primary: true }));
    assert.equal([...after.matchAll(/<h1 /g)].length, 1);
    assert.equal(before.replace(/<[^>]*>/g, ''), after.replace(/<[^>]*>/g, ''));
  }
});
