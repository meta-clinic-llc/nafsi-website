import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { prepareProfileRatings } from '../../lib/profile-ratings.mjs';

const source = await readFile(new URL('../../public/nafsi-profile-ratings.js', import.meta.url), 'utf8');
const testId = '0123456789abcdef01234567'; // Fictional fixture, never an actual clinician.
const payload = (row, totalPages = 1) => ({ data: row ? [row] : [], meta: { totalPages } });

async function scenario(responses, locale = 'en', slug = false) {
  const texts = [{ textContent: '' }, { textContent: '' }];
  const badges = texts.map(text => ({ attributes: {}, querySelector: () => text, setAttribute(name, value) { this.attributes[name] = value; } }));
  const number = { textContent: '' };
  const description = { textContent: '' };
  const stars = { children: [], replaceChildren() { this.children = []; }, appendChild(child) { this.children.push(child); } };
  let finished;
  const done = new Promise(resolve => { finished = resolve; });
  const area = {
    querySelector(selector) { return selector.includes('6724') ? number : selector.includes('description') ? description : stars; },
    setAttribute() { finished(); },
  };
  const heading = { setAttribute() {} };
  const document = {
    body: { getAttribute: () => slug ? testId : null },
    documentElement: { lang: locale }, readyState: 'complete',
    querySelector(selector) { return selector.includes('0e7f002') ? area : heading; },
    querySelectorAll() { return badges; }, createElement() { return { style: {} }; },
  };
  let calls = 0, active = 0, maximum = 0;
  async function fetch() {
    maximum = Math.max(maximum, ++active);
    await new Promise(resolve => setTimeout(resolve, 1));
    active--;
    const response = responses[calls++];
    if (response instanceof Error) throw response;
    return { ok: true, json: async () => response };
  }
  vm.runInNewContext(source, { document, window: { location: { search: slug ? '' : `?id=${testId}` } }, URLSearchParams, AbortSignal, fetch, Number });
  await done;
  return { number, description, stars, texts, badges, calls, maximum };
}

test('positive review count and valid average are displayed', async () => {
  const s = await scenario([payload({ id: testId, reviewCount: 3, averageRating: 4.7 })]);
  assert.equal(s.number.textContent, '3');
  assert.equal(s.description.textContent, 'Based on 3 reviews');
  assert.equal(s.texts[0].textContent, '4.7');
  assert.equal(s.stars.children.length, 1);
});

test('slug profiles still request the correct rating and never restore zero-review fallback stars', async () => {
  for (const locale of ['en', 'ar']) {
    const result = await scenario([payload({ id: testId, reviewCount: 0, averageRating: 4.8 })], locale, true);
    assert.equal(result.calls, 1);
    assert.equal(result.stars.children.length, 0);
    assert.ok(result.description.textContent.length > 0);
    assert.equal(result.texts[0].textContent, '');
  }
});

test('zero reviews never show a rating or stars even if an average is present', async () => {
  const s = await scenario([payload({ id: testId, reviewCount: 0, averageRating: 4.8 })]);
  assert.equal(s.description.textContent, 'No reviews yet');
  assert.equal(s.stars.children.length, 0);
  assert.equal(Object.keys(s.badges[0].attributes).length, 0);
});

test('missing average does not invent a rating', async () => {
  const s = await scenario([payload({ id: testId, reviewCount: 3, averageRating: null })]);
  assert.equal(s.description.textContent, 'Based on 3 reviews');
  assert.equal(s.stars.children.length, 0);
  assert.equal(Object.keys(s.badges[0].attributes).length, 0);
});

test('failed or invalid API response keeps ratings hidden', async () => {
  for (const response of [new Error('offline'), { data: 'invalid', meta: {} }, payload({ id: testId, averageRating: 4.8 })]) {
    const s = await scenario([response]);
    assert.equal(s.description.textContent, 'Reviews are temporarily unavailable');
    assert.equal(s.stars.children.length, 0);
    assert.equal(Object.keys(s.badges[0].attributes).length, 0);
  }
});

test('profile lookup pages are sequential and Arabic content is localized', async () => {
  const s = await scenario([payload(null, 2), payload({ id: testId, reviewCount: 1, averageRating: 5 }, 2)], 'ar');
  assert.equal(s.calls, 2);
  assert.equal(s.maximum, 1);
  assert.equal(s.description.textContent, 'بناءً على 1 تقييم');
});

test('captured profile counts, stars, badge and fabricated metadata are cleared', () => {
  const page = { template: 'WpPage1437', head: [{ tag: 'meta', attrs: { property: 'og:description', content: 'Based on 291 reviews' } }], data: {
    iconBoxText: '4.8', iconBoxText2: '4.8', html_e92afb6: '<div data-id="6724cd2">20</div><div data-id="abfb163"><figure><img></figure>Based on 291 reviews</div>',
  } };
  const next = prepareProfileRatings(page);
  assert.equal(next.data.iconBoxText, '');
  assert.equal(next.data.iconBoxText2, '');
  assert.equal(next.head.length, 0);
  assert(!next.data.html_e92afb6.includes('291'));
  assert(!next.data.html_e92afb6.includes('<img>'));
  assert(!next.data.html_e92afb6.includes('>20<'));
  assert.equal(page.data.iconBoxText, '4.8'); // Input remains untouched.
});
