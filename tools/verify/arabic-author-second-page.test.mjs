import test from 'node:test';
import assert from 'node:assert/strict';
import {arabicAuthorSecondPage} from '../source/arabic-author-second-page.mjs';
import {assertCurrentPage} from './current-parity.mjs';

test('Arabic author page two matches both current reference variants', () => assertCurrentPage('ContentRe64d65c8'));
test('historical author converter rejects incompatible cards', () => {
  assert.throws(() => arabicAuthorSecondPage('empty','empty'), /Unexpected/);
});
