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

test('Arabic more-articles link points at the Arabic article index', () => {
  const result = migrateArticleTemplate('SinglePost2384', [body,more].join('\n'));
  assert.match(result, /href=\{"\/ar\/%D8%A7%D9%84%D9%85%D8%AF%D9%88%D9%86%D8%A7%D8%AA\/"\}/);
  assert.throws(() => migrateArticleTemplate('SinglePost2384', body), /more link/);
});

test('both news templates get the copy-link script during generation', async () => {
  const { newsShareScript } = await import('../source/news-share-script.mjs');
  const root = '<div id={"content"} className={"site-content"}>';
  for (const name of ['SinglePost3164', 'SinglePost3172']) {
    const field = name === 'SinglePost3164' ? 'html_71b79ea' : 'html_1d588dc';
    const content = `dangerouslySetInnerHTML={{ __html: p.${field} }} />`;
    const result = migrateArticleTemplate(name, root + content + '</div>');
    assert.ok(result.includes(JSON.stringify(newsShareScript)), name);
    assert.ok(result.includes('<NewsContent content={p.newsContent}'), name);
    assert.throws(() => migrateArticleTemplate(name, content), /share script/);
    assert.throws(() => migrateArticleTemplate(name, root), /news content/);
  }
});
