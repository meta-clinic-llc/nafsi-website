import test from 'node:test';
import assert from 'node:assert/strict';
import { migrateArticleTemplate } from '../source/article-template.mjs';
const body = 'dangerouslySetInnerHTML={{ __html: p.body }} />';
const back = '<a className={"elementor-button elementor-button-link elementor-size-sm"} href={"/blogs/"}>';
const more = '<a className={"elementor-element elementor-element-04c8620 e-con-full buttons e-flex e-con e-child"} data-id={"04c8620"} data-element_type={"container"} data-e-type={"container"} data-settings={"{\\"background_background\\":\\"classic\\"}"} href={"#"}>';

test('generator changes only the requested English body and two links', () => {
  const unrelated = '<a href={"#"}>Other</a>';
  const input = [body,back,more,unrelated].join('\n');
  const result = migrateArticleTemplate('SinglePost1802',input);
  assert.equal(result, [ '><ArticleBlocks blocks={p.bodyBlocks} /></div>', back.replace('/blogs/','/articles/'), more.replace('href={"#"}','href={"/articles/"}'),unrelated ].join('\n'));
});
test('generator requires each expected field exactly once', () => {
  assert.throws(() => migrateArticleTemplate('SinglePost1802',body+'\n'+back), /more link/);
  assert.throws(() => migrateArticleTemplate('SinglePost1802',body+'\n'+back+'\n'+back+'\n'+more), /back link/);
  assert.throws(() => migrateArticleTemplate('SinglePost2384','unexpected'), /body/);
});
