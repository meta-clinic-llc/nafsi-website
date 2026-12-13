import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { migrateNativeArticleBody } from './native-article-body.mjs';
const original = readFileSync(new URL('./native-article-body-baseline.txt', import.meta.url), 'utf8');
const next = '          <div className={"elementor-element elementor-element-5663224';

test('converts exactly the established English body and leaves other templates untouched', () => {
  const input = 'before\n' + original + next + ' after';
  assert.equal(migrateNativeArticleBody(input, 'SinglePost1802'), 'before\n          <NativeArticleBody article={p} />\n          {" "}\n' + next + ' after');
  assert.equal(migrateNativeArticleBody(input, 'SinglePost2384'), input);
});
test('stops when the source content changes, is missing, or has duplicate bodies', () => {
  const input = original + next;
  assert.throws(() => migrateNativeArticleBody(input.replace('share', 'different'), 'SinglePost1802'), /Unexpected English article body/);
  assert.throws(() => migrateNativeArticleBody(next, 'SinglePost1802'), /Unexpected English article body/);
  assert.throws(() => migrateNativeArticleBody(original + input, 'SinglePost1802'), /Unexpected English article body/);
});
