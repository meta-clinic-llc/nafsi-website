import test from 'node:test';
import assert from 'node:assert/strict';
import {uncategorizedOrder} from '../source/uncategorized-en-order.mjs';
import {assertCurrentPage} from './current-parity.mjs';

test('English archive preserves current order, complete markup and excerpts in both variants', () => assertCurrentPage('ContentRc0db3a13'));
test('historical archive converter rejects invalid observations', () => {
  assert.throws(() => uncategorizedOrder('empty',{desktop:[],mobile:[]}), /Unexpected|Invalid|cards/);
});
