import test from 'node:test';
import assert from 'node:assert/strict';
import { publicDirectory } from '../lib/public-directory.mjs';
import { filterTherapists } from '../lib/therapist-directory.mjs';
import { therapistHref } from '../lib/therapist-urls.mjs';

const response = data => JSON.stringify({data, meta:{page:1,totalPages:1,pageSize:20,total:data.length}});

test('an unavailable service leaves the directory usable in both languages', async () => {
  const result = await publicDirectory(async () => { throw Error('offline'); });
  assert.ok(result.ok && result.stale && result.asOf);
  assert.ok(result.data.length > 20);
  assert.equal(new Set(result.data.map(row => row.id)).size, result.data.length);
  for (const row of result.data) {
    assert.ok(therapistHref(row.id, 'en') && therapistHref(row.id, 'ar'));
    assert.ok(row.name && row.title && row.languages.length);
    assert.ok(!('phone' in row || 'email' in row));
  }
  assert.ok(filterTherapists(result.data, {q:result.data[0].name_ar}).length);
  assert.ok(filterTherapists(result.data, {filters:{language:['italian']}}).length);
});

test('a slow refresh does not block or start duplicate calls, and still refreshes the next request', async () => {
  let finish;
  let calls = 0;
  const get = () => { calls++; return new Promise(resolve => {finish = resolve;}); };
  const first = await publicDirectory(get, 5);
  assert.ok(first.stale);
  const current = publicDirectory(get);
  finish(response([{id:'published',name:'Published therapist'}]));
  assert.equal((await current).data[0].id,'published');
  assert.equal((await publicDirectory(get)).stale,false);
  assert.equal(calls,1);
});

test('a successful empty roster does not restore unpublished profiles', async () => {
  const result = await publicDirectory(async () => response([]));
  assert.deepEqual(result, {ok:true,stale:false,data:[]});
});

test('a timed out refresh serves the most recent roster before the bundled snapshot', async t => {
  const now = Date.now();
  const get = t.mock.fn(async () => response([]));
  await publicDirectory(get);
  t.mock.method(Date, 'now', () => now + 6 * 60_000);
  let finish;
  get.mock.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  const stale = await publicDirectory(get, 5);
  assert.deepEqual(stale, { ok: true, stale: true, data: [] });
  finish(response([]));
  assert.equal((await publicDirectory(get)).stale, false);
});
