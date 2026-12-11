import test from 'node:test';
import assert from 'node:assert/strict';
import {parseIds, lookupHomeRatings} from './home-ratings.mjs';
const A = 'a'.repeat(24), B = 'b'.repeat(24), C = 'c'.repeat(24), D = 'd'.repeat(24);
const part = (page, totalPages, data, extra = {}) => ({ ok: true, data, meta: { page, totalPages, total: 4 }, ...extra });

test('request ID validation rejects bad, repeated and oversized inputs', () => {
  assert.deepEqual(parseIds(`${A},${B}`), [A,B]);
  for (const x of ['', A+','+A, A+',bad', Array.from({length:33}, (_,i) => i.toString(16).padStart(24,'0')).join(',')]) assert.equal(parseIds(x), null);
});
test('loads pages one at a time, includes only real ratings with reviews', async () => {
  let active=0, calls=[];
  const result = await lookupHomeRatings([A,B,C,D], async page => {
    assert.equal(active++, 0); calls.push(page); await Promise.resolve(); active--;
    return page === 1 ? part(1,2,[{id:A,averageRating:4.86,reviewCount:14},{id:B,averageRating:4.8,reviewCount:0}])
      : part(2,2,[{id:C,averageRating:5,reviewCount:1},{id:D,averageRating:8,reviewCount:3}]);
  });
  assert.deepEqual(calls,[1,2]); assert.deepEqual(result,[{id:A,averageRating:4.86,reviewCount:14},{id:C,averageRating:5,reviewCount:1}]);
});
test('stale data, invalid pagination and duplicate IDs fail closed', async () => {
  for (const read of [async () => part(1,1,[],{stale:true}), async () => part(1,26,[]), async () => part(1,1,[{id:A},{id:A}])]) await assert.rejects(lookupHomeRatings([A],read));
});
test('failed, empty, absent and malformed ratings are never fabricated', async () => {
  await assert.rejects(lookupHomeRatings([A],async () => {throw Error('down')}));
  assert.deepEqual(await lookupHomeRatings([A,B],async () => part(1,1,[{id:A,reviewCount:1,averageRating:'4.8'}])), []);
});
