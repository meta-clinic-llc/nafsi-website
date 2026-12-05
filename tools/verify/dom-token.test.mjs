import { test } from 'node:test';
import assert from 'node:assert/strict';
import { equalDomTokens } from './dom-token.mjs';

test('compares content and attributes beyond the diagnostic preview', () => {
  const prefix = 'a'.repeat(400);
  assert.equal(equalDomTokens({text: prefix + 'x'}, {text: prefix + 'y'}), false);
  assert.equal(equalDomTokens({attrs: [prefix + 'x']}, {attrs: [prefix + 'y']}), false);
  assert.equal(equalDomTokens({text: prefix}, {text: prefix}), true);
});
