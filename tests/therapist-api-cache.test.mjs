// Stub the process-local upstream queue before importing the real Next route.
// No network is used and all returned therapist data is fictional.
import assert from 'node:assert/strict';
import { test } from 'node:test';

const key = Symbol.for('nafsi.therapist.upstream.queue');
const previous = globalThis[key];
let fail = false, calls = 0;
globalThis[key] = { async enqueue() {
  calls++;
  if (fail) throw new Error('fixture outage');
  return JSON.stringify({ data: [{ id: 'fictional', reviewCount: 3, averageRating: 4.7 }] });
} };
const { GET } = await import('../app/api/public/therapists/route.js');
if (previous === undefined) delete globalThis[key]; else globalThis[key] = previous;

test('therapist API responses do not allow ratings or search results to be cached', async () => {
  const good = await GET(new Request('http://localhost/api/public/therapists?page=1&pageSize=20&q=fictional'));
  assert.equal(good.status, 200);
  assert.equal(good.headers.get('cache-control'), 'no-store');
  assert.equal((await good.json()).data[0].reviewCount, 3);
  assert.equal(calls, 1);
  const invalid = await GET(new Request('http://localhost/api/public/therapists?page=0'));
  assert.equal(invalid.status, 400);
  assert.equal(invalid.headers.get('cache-control'), 'no-store');
  assert.equal(calls, 1, 'invalid input never reaches upstream');
  fail = true;
  const unavailable = await GET(new Request('http://localhost/api/public/therapists?page=1'));
  assert.equal(unavailable.status, 502);
  assert.equal(unavailable.headers.get('cache-control'), 'no-store');
});
