import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { parse, parseFragment } from 'parse5';
import HomeHeroIntro from '../../components/core/HomeHeroIntro.mjs';
import { convertHomeHero } from '../source/home-hero.mjs';

function byId(node, id) {
  if (node.attrs?.some(a => a.name === 'data-id' && a.value === id)) return node;
  for (const child of node.childNodes ?? []) {
    const result = byId(child, id);
    if (result) return result;
  }
}
function canonical(node) {
  if (node.nodeName === '#text') return node.value.trim() ? { text: node.value.trim() } : null;
  const attrs = Object.fromEntries((node.attrs ?? []).map(a => [a.name, a.value]).sort(([a], [b]) => a.localeCompare(b)));
  return { tag: node.tagName, attrs, children: (node.childNodes ?? []).map(canonical).filter(Boolean) };
}

test('hero intro matches saved WordPress content and structure in both languages and layouts', async () => {
  const index = JSON.parse(await readFile('source/wordpress/index.json', 'utf8'));
  for (const [locale, path] of [['en', '/'], ['ar', '/ar/الرئيسية/']]) {
    const saved = parse(await readFile(`source/wordpress/${index[path].desktop.file}`, 'utf8'));
    for (const mobile of [false, true]) {
      const rendered = parseFragment(renderToStaticMarkup(createElement(HomeHeroIntro, { locale, mobile })));
      for (const id of mobile ? ['0d6833b', '3b8e82d'] : ['e87462a', 'b0c3a7a']) {
        assert.deepEqual(canonical(byId(rendered, id)), canonical(byId(saved, id)), `${locale}, mobile=${mobile}, ${id}`);
      }
    }
  }
});

test('generator helper refuses missing or changed intro content', () => {
  const section = (icon, text, next) => `                  <div className={"elementor-element elementor-element-${icon} x"}>Available anywhere.\n                  <div className={"elementor-element elementor-element-${text} x"}>Your trusted mental health platform.</div>\n                  </div>\n                  <div className={"elementor-element elementor-element-${next} x"}>\n`;
  const original = `// /\n${section('e87462a', 'b0c3a7a', 'a32c1a8')}${section('0d6833b', '3b8e82d', 'ca7172d')}`;
  const generated = convertHomeHero(original, 'en');
  assert.match(generated, /<HomeHeroIntro locale=\{"en"\} \/>/);
  assert.match(generated, /<HomeHeroIntro locale=\{"en"\} mobile \/>/);
  assert.throws(() => convertHomeHero(original.replace('Available anywhere.', 'Changed copy'), 'en'), /Changed homepage intro/);
  assert.throws(() => convertHomeHero(original.replace('elementor-element-e87462a ', 'elementor-element-unknown '), 'en'), /Unexpected homepage intro/);
});
