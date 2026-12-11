import test from 'node:test';
import assert from 'node:assert/strict';
import {archiveOrder, uncategorizedExcerptEndings} from '../source/arabic-archive-order.mjs';
import {assertCurrentPage} from './current-parity.mjs';

test('Arabic archives preserve current reference order, excerpts, images and destinations', () => {
  assertCurrentPage('ContentR26c1187f');
  assertCurrentPage('ContentR2190330f');
});
test('legacy archive converter rejects absent or invalid cards and mobile ordering', () => {
  assert.throws(() => archiveOrder('empty','empty',Array(10).fill('1')), /card count/);
  const source = Array.from({length:10}, (_,index) => `              <article className={"post-${index} x"}>\n              </article>`).join('\n');
  assert.throws(() => archiveOrder(source,source,Array.from({length:10}, (_,index) => String(index)),Array(10).fill('0')), /mobile/);
  assert.throws(() => uncategorizedExcerptEndings('invalid'), /Unexpected/);
});
