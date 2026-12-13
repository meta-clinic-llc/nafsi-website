import test from 'node:test';
import assert from 'node:assert/strict';
import {arabicBlogSecondPage} from '../source/arabic-blog-second-page.mjs';
import {assertCurrentPage} from './current-parity.mjs';

test('Arabic blog page two matches both current reference variants', () => assertCurrentPage('ContentR0ad78c94'));
test('historical blog converter rejects incompatible cards', () => {
  assert.throws(() => arabicBlogSecondPage('empty','empty'), /Unexpected/);
});
