import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseFragment } from 'parse5';
import DirectorySearch from '../../components/therapists/DirectorySearch.mjs';

const original = (locale, query = {}) => {
  const ar = locale === 'ar';
  const search = ar ? 'ابحث عن أخصائي' : 'Search therapists';
  return h('form', { className: 'search-container', action: ar ? '/ar/المعالجون/' : '/therapists/', method: 'get', ...(ar && { dir: 'rtl' }) },
    h('input', { type: 'search', name: 'q', 'aria-label': search, placeholder: search, defaultValue: query.q || '' }),
    ...Object.entries(query.filters || {}).flatMap(([key, values]) => values.map(value => h('input', { key: key + value, type: 'hidden', name: key, value }))),
    h('button', { type: 'submit', 'aria-label': ar ? 'بحث' : 'Search', style: { background: 'transparent', border: 0, padding: 0, cursor: 'pointer' } },
      h('img', { alt: '', src: '/wp-content/uploads/2026/08/Frame-1984077401-1.svg' })));
};
for (const locale of ['en', 'ar']) {
  for (const query of [{}, { q: 'Dana & <test>', filters: { language: ['English', 'العربية'], gender: ['Female'] } }]) {
    test(`${locale} directory search preserves rendered form and query`, () => {
      const actual = renderToStaticMarkup(h(DirectorySearch, { locale, query }));
      assert.equal(actual, renderToStaticMarkup(original(locale, query)));
      const parsed = parseFragment(actual);
      const form = parsed.childNodes.find(node => node.tagName === 'form');
      assert.ok(form);
      assert.equal(form.attrs.find(attr => attr.name === 'method').value, 'get');
      assert.equal(form.childNodes.filter(node => node.tagName === 'input').length, 1 + Object.values(query.filters || {}).flat().length);
    });
  }
}
test('unknown locale is rejected', () => assert.throws(() => renderToStaticMarkup(h(DirectorySearch, { locale: 'fr' })), /Unsupported/));
