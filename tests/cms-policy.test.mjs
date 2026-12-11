import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewPublication, publishedOrEditor, administrator, validateRoute } from '../cms/access.mjs';
import { blocksToLexical, lexicalToBlocks } from '../cms/rich-text.mjs';
import { withCmsContent } from '../lib/cms-content.mjs';

const request = role => ({ user: { collection: 'users', roles: [role], name: 'Test reviewer' } });
const draft = { route: '/online-therapy/', locale: 'en', kind: 'service', title: 'Test title', description: 'Test description', heading: 'Test heading', body: blocksToLexical([{ tag: 'p', children: [{ text: 'Test content, not clinical copy.' }] }]) };

test('editors can save drafts but only clinical reviewers can publish health content', () => {
  assert.equal(reviewPublication({ data: { ...draft, _status: 'draft' }, req: request('editor') }).reviewerName, null);
  for (const role of ['editor', 'admin', 'unknown']) assert.throws(() => reviewPublication({ data: { ...draft, _status: 'published' }, req: request(role) }), /clinical reviewer/);
  const published = reviewPublication({ data: { ...draft, _status: 'published', reviewerName: 'Forged' }, req: request('clinical-reviewer') });
  assert.equal(published.reviewerName, 'Test reviewer');
  assert.ok(published.reviewedAt);
  assert.throws(() => reviewPublication({ data: { heading: 'Bypass' }, originalDoc: published, req: request('editor') }), /clinical reviewer/);
});

test('articles cannot be published without their actual author, sources and review', () => {
  const data = { ...draft, kind: 'article', _status: 'published' };
  assert.throws(() => reviewPublication({ data, req: request('clinical-reviewer') }), /author/);
  assert.throws(() => reviewPublication({ data: { ...data, authorName: 'Author' }, req: request('clinical-reviewer') }), /sources/);
  assert.equal(reviewPublication({ data: { ...data, authorName: 'Author', sources: [{ label: 'Reference', url: 'https://example.org/reference' }] }, req: request('clinical-reviewer') })._status, 'published');
});

test('page identity, therapist routes and reserved routes cannot be silently repurposed', () => {
  for (const route of ['https://other.example/', '//other.example/', '/api/cms/', '/x?y/', '/a/../b/', '/encoded%2Fpath/']) assert.notEqual(validateRoute(route), true);
  assert.equal(validateRoute('/ar/العلاج-النفسي/'), true);
  assert.throws(() => reviewPublication({ data: { route: '/changed/' }, originalDoc: draft, req: request('admin') }), /identity/);
  assert.throws(() => reviewPublication({ data: { ...draft, route: '/therapists/unknown/' }, req: request('admin') }), /reserved/);
});

test('anonymous readers cannot query drafts or create CMS users', () => {
  assert.deepEqual(publishedOrEditor({ req: {} }), { _status: { equals: 'published' } });
  assert.equal(administrator({ req: {} }), false);
  assert.equal(administrator({ req: request('editor') }), false);
});

test('native rich text uses semantic elements, never HTML or unsafe links', () => {
  const source = [{ tag: 'h2', children: [{ text: 'Heading' }] }, { tag: 'p', children: [{ tag: 'strong', children: [{ text: '<script>Text</script>' }] }, { tag: 'a', attrs: { href: '/therapists/' }, children: [{ text: 'Browse therapists' }] }] }];
  assert.deepEqual(lexicalToBlocks(blocksToLexical(source)), source);
  const bad = blocksToLexical([{ tag: 'p', children: [{ tag: 'a', attrs: { href: 'javascript:alert(1)' }, children: [{ text: 'Bad' }] }] }]);
  assert.throws(() => lexicalToBlocks(bad), /Links must/);
});

test('published content updates metadata without leaking draft state or modifying its baseline', () => {
  const baseline = { route: '/online-therapy/', locale: 'en', head: [{ tag: 'title', html: 'Old' }], data: {} };
  const page = withCmsContent(baseline, draft);
  assert.equal(page.head.find(item => item.tag === 'title').html, 'Test title');
  assert.equal(baseline.head[0].html, 'Old');
});
