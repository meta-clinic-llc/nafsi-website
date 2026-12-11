import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../public/nafsi-profile-ratings.js', import.meta.url), 'utf8');
const id = '0123456789abcdef01234567';
async function scenario({ total = 25, found, fail, count = 3, average = 4.7 } = {}) {
  const calls = [];
  let active = 0, maxActive = 0;
  const number = { textContent: '' };
  const description = { textContent: '' };
  const stars = { children: [], replaceChildren() { this.children = []; }, appendChild(child) { this.children.push(child); } };
  const badges = [0, 1].map(() => ({ attrs: {}, value: { textContent: '' }, querySelector() { return this.value; }, setAttribute(k, v) { this.attrs[k] = v; } }));
  let finish;
  const done = new Promise(resolve => { finish = resolve; });
  const area = { querySelector(s) { return s.includes('6724') ? number : s.includes('description') ? description : stars; }, setAttribute() { finish(); } };
  const document = { documentElement: {lang:'en'}, readyState: 'complete', querySelector(s) { return s.includes('0e7f002') ? area : { setAttribute() {} }; }, querySelectorAll() { return badges; }, createElement() { return { style: {} }; } };
  async function fetch(url) {
    const page = Number(new URL(url, 'http://local.test').searchParams.get('page'));
    calls.push(page); maxActive = Math.max(maxActive, ++active);
    await new Promise(resolve => setTimeout(resolve, 1)); active--;
    if (page === fail) throw Error('fixture error');
    return { ok: true, json: async () => ({data: page === found ? [{id, reviewCount: count, averageRating: average}] : [], meta: {totalPages: total}}) };
  }
  vm.runInNewContext(source, { document, window: {location:{search:'?id=' + id}}, URLSearchParams, AbortSignal, fetch, Number });
  await done;
  return { calls, maxActive, number, description, stars, badges };
}

test('finds a valid rating beyond page 10 and immediately stops, without overlapping requests', async () => {
  const s = await scenario({ found: 11 });
  assert.deepEqual(s.calls, Array.from({length:11}, (_,i)=>i+1)); assert.equal(s.maxActive, 1);
  assert.equal(s.number.textContent, '3'); assert.equal(s.description.textContent, 'Based on 3 reviews');
  assert.equal(s.stars.children.length, 1); assert.equal(s.badges[0].value.textContent, '4.7');
});
test('finds a rating on page 25 but cannot request page 26', async () => {
  const s = await scenario({ total: 27, found: 25 }); assert.equal(s.calls.length, 25); assert.equal(s.calls.at(-1), 25); assert.equal(s.description.textContent, 'Based on 3 reviews');
  const absent = await scenario({ total: 27 }); assert.equal(absent.calls.length, 25); assert.equal(absent.calls.at(-1), 25); assert.equal(absent.description.textContent, 'Reviews are temporarily unavailable'); assert.equal(absent.stars.children.length, 0);
});
test('ends exactly at reported final page when no matching profile exists', async () => {
  const s = await scenario({ total: 4 }); assert.deepEqual(s.calls, [1,2,3,4]); assert.equal(s.description.textContent, 'Reviews are temporarily unavailable'); assert.equal(s.stars.children.length, 0); assert.deepEqual(s.badges[0].attrs, {});
});
test('stops immediately on an API error without inventing ratings', async () => {
  const s = await scenario({ fail: 4, found: 11 }); assert.deepEqual(s.calls, [1,2,3,4]); assert.equal(s.description.textContent, 'Reviews are temporarily unavailable'); assert.equal(s.stars.children.length, 0); assert.deepEqual(s.badges[0].attrs, {});
});
test('match on first page makes no extra request; zero reviews stay hidden', async () => {
  const s = await scenario({ found: 1, count: 0, average: 4.8 }); assert.deepEqual(s.calls, [1]); assert.equal(s.description.textContent, 'No reviews yet'); assert.equal(s.stars.children.length, 0); assert.deepEqual(s.badges[0].attrs, {});
});
