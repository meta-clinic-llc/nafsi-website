import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAuth, MemoryAuthStore } from './auth.mjs';
import { createCmsService } from './service.mjs';
import { ContentStore } from '../cms-foundation/store.mjs';

test('listing and history are private, unpublication is publisher-only and audited per locale', async t => {
  const store = new ContentStore(':memory:'); t.after(() => store.close());
  const auth = createAuth({ store: new MemoryAuthStore(), origin: 'https://audit.example' });
  const password = 'test password of enough length';
  const contexts = {};
  for (const role of ['editor', 'reviewer', 'publisher']) {
    await auth.createUser(role, password, [role]);
    const login = await auth.login(role, password);
    contexts[role] = { token: login.token, csrf: login.csrf, requestOrigin: 'https://audit.example' };
  }
  const cms = createCmsService({ auth, store });
  const content = { title: 'Title', summary: '', blocks: [] };
  await cms.createDocument(contexts.editor, { slug: 'article', type: 'article' });
  for (const locale of ['en', 'ar']) {
    await cms.saveDraft(contexts.editor, { slug: 'article', locale, expectedRevision: null, content });
    await cms.approve(contexts.reviewer, { slug: 'article', locale, revision: 1 });
    await cms.publish(contexts.publisher, { slug: 'article', locale, revision: 1 });
  }
  const listInput = { limit: 10, offset: 0 }, historyInput = { slug: 'article', locale: 'en', ...listInput };
  await assert.rejects(cms.listDocuments({ token: 'unknown' }, listInput), /Forbidden/);
  await assert.rejects(cms.listRevisions({ token: 'unknown' }, historyInput), /Forbidden/);
  await assert.rejects(cms.getRevision({ token: 'unknown' }, { slug: 'article', locale: 'en', revision: 1 }), /Forbidden/);
  assert.equal((await cms.getRevision({ token: contexts.reviewer.token }, { slug: 'article', locale: 'en', revision: 1 })).content.title, 'Title');
  assert.equal(await cms.getRevision({ token: contexts.reviewer.token }, { slug: 'article', locale: 'en', revision: 2 }), null);
  for (const { token } of Object.values(contexts)) {
    const list = await cms.listDocuments({ token }, listInput);
    assert.equal(list.length, 1); assert.equal(list[0].medical, true);
    const history = await cms.listRevisions({ token }, historyInput);
    assert.equal(history[0].editor, 'editor'); assert.equal(history[0].approval.reviewer, 'reviewer'); assert.equal(history[0].published, true);
  }
  await assert.rejects(cms.listDocuments({ token: contexts.editor.token, role: 'publisher' }, listInput), /Invalid request/);
  await assert.rejects(cms.unpublish(contexts.editor, { slug: 'article', locale: 'en' }), /Forbidden/);
  await assert.rejects(cms.unpublish(contexts.reviewer, { slug: 'article', locale: 'en' }), /Forbidden/);
  await assert.rejects(cms.unpublish(contexts.publisher, { slug: 'article', locale: 'en', publisher: 'forged' }), /Invalid request/);
  await assert.rejects(cms.unpublish({ ...contexts.publisher, requestOrigin: 'https://evil.example' }, { slug: 'article', locale: 'en' }), /Forbidden/);
  await cms.unpublish(contexts.publisher, { slug: 'article', locale: 'en' });
  assert.equal(cms.getPublished({ slug: 'article', locale: 'en' }), null);
  assert.ok(cms.getPublished({ slug: 'article', locale: 'ar' }));
  assert.equal((await cms.listRevisions({ token: contexts.reviewer.token }, historyInput))[0].published, false);
  const event = store.db.prepare('SELECT locale,publisher,revision_id,unpublished_at FROM unpublication_events').get();
  assert.equal(event.locale, 'en'); assert.equal(event.publisher, 'publisher'); assert.ok(event.revision_id); assert.ok(event.unpublished_at);
  await assert.rejects(cms.unpublish(contexts.publisher, { slug: 'article', locale: 'en' }), /Published content not found/);
  assert.equal(store.db.prepare('SELECT COUNT(*) AS n FROM unpublication_events').get().n, 1);
  await assert.rejects(cms.listDocuments({ token: contexts.editor.token }, { limit: 101, offset: 0 }), /Invalid pagination/);
});
