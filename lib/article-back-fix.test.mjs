import test from 'node:test';
import assert from 'node:assert/strict';
import { articleBackHitTargetCss } from './article-back-fix.mjs';

test('only article templates disable pointer events on their empty mobile backdrop', () => {
  assert.equal(articleBackHitTargetCss('SinglePost1802'), '@media(max-width:767px){.elementor-1790 .elementor-element-c259de5{pointer-events:none!important}}');
  assert.equal(articleBackHitTargetCss('SinglePost2384'), '@media(max-width:767px){.elementor-2397 .elementor-element-c259de5{pointer-events:none!important}}');
  for (const name of ['SinglePost3164', 'WpPage2449', '', undefined]) assert.equal(articleBackHitTargetCss(name), '');
});
