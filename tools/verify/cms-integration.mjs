import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { blocksToLexical } from '../../cms/rich-text.mjs';
import { localNextServer } from './local-next.mjs';

const directory = await mkdtemp(join(tmpdir(), 'nafsi-payload-test-'));
process.env.PAYLOAD_SECRET = randomBytes(32).toString('hex');
process.env.PAYLOAD_DATABASE_URL = 'file:' + join(directory, 'test.sqlite');
process.env.NAFSI_CMS_ENABLED = 'true';
const { getCms, publishedCmsPage } = await import('../../lib/cms-content.mjs');
const cms = await getCms();
const checks = [];
let server;
async function renderedPage(expectedHeading) {
  const response = await fetch(server.base + '/test-reviewed-page/', { redirect: 'manual' });
  const html = await response.text();
  assert.equal(response.status, expectedHeading ? 200 : 404);
  if (expectedHeading) {
    assert.ok(html.includes('<h1>' + expectedHeading + '</h1>'));
    assert.match(html, /data-nafsi-renderer="next-app-router-native"/);
    assert.match(html, /href="https:\/\/nafsihealth.com\/test-reviewed-page\/"/);
    assert.doesNotMatch(html, /Unapproved edit/);
  }
  const sitemap = await (await fetch(server.base + '/sitemap.xml')).text();
  assert.equal(sitemap.includes('<loc>https://nafsihealth.com/test-reviewed-page/</loc>'), Boolean(expectedHeading));
}

try {
  const password = randomBytes(32).toString('hex');
  const admin = await cms.create({ collection: 'users', overrideAccess: true, data: { email: 'admin@example.invalid', password, name: 'Test administrator' } });
  assert.deepEqual(admin.roles, ['admin']);
  const editor = await cms.create({ collection: 'users', overrideAccess: false, user: { ...admin, collection: 'users' }, data: { email: 'editor@example.invalid', password, name: 'Test editor', roles: ['editor'] } });
  const reviewer = await cms.create({ collection: 'users', overrideAccess: false, user: { ...admin, collection: 'users' }, data: { email: 'reviewer@example.invalid', password, name: 'Test clinical reviewer', roles: ['clinical-reviewer'] } });
  const editorUser = { ...editor, collection: 'users' };
  const reviewerUser = { ...reviewer, collection: 'users' };
  const login = await cms.login({ collection: 'users', data: { email: editor.email, password } });
  assert.ok(login.token);
  checks.push('Payload login authenticates an editor without a custom auth implementation');
  await assert.rejects(cms.create({ collection: 'users', overrideAccess: false, data: { email: 'anonymous@example.invalid', password, name: 'Anonymous' } }));
  await assert.rejects(cms.create({ collection: 'users', overrideAccess: false, user: editorUser, data: { email: 'escalation@example.invalid', password, name: 'Escalation', roles: ['admin'] } }));
  await cms.update({ collection: 'users', id: editor.id, overrideAccess: false, user: editorUser, data: { roles: ['admin'] } });
  const unchangedUser = await cms.findByID({ collection: 'users', id: editor.id, overrideAccess: true });
  assert.deepEqual(unchangedUser.roles, ['editor']);
  checks.push('Anonymous signup and editor privilege escalation are blocked');
  const data = { route: '/test-reviewed-page/', locale: 'en', kind: 'service', title: 'Integration test', description: 'Isolated test content, never a real published health page.', heading: 'Test page', body: blocksToLexical([{ tag: 'p', children: [{ text: 'Original test body' }] }]), _status: 'draft' };
  const draft = await cms.create({ collection: 'pages', data, draft: true, overrideAccess: false, user: editorUser });
  server = await localNextServer(3242, { NAFSI_PREVIEW_AUTH_REQUIRED: 'false' });
  assert.equal(await publishedCmsPage(data.route), null);
  await renderedPage(null);
  await assert.rejects(cms.update({ collection: 'pages', id: draft.id, data: { _status: 'published' }, overrideAccess: false, user: editorUser }));
  checks.push('Drafts are private and editors cannot publish clinical content');
  const published = await cms.update({ collection: 'pages', id: draft.id, data: { _status: 'published' }, overrideAccess: false, user: reviewerUser });
  assert.equal(published.reviewerName, reviewer.name);
  assert.equal((await publishedCmsPage(data.route)).heading, data.heading);
  await renderedPage(data.heading);
  await cms.update({ collection: 'pages', id: draft.id, data: { heading: 'Unapproved edit', _status: 'draft' }, draft: true, overrideAccess: false, user: editorUser });
  assert.equal((await publishedCmsPage(data.route)).heading, data.heading);
  await renderedPage(data.heading);
  checks.push('Reviewed publication appears publicly; newer draft changes remain private');
  await cms.update({ collection: 'pages', id: draft.id, data: { heading: 'Reviewed revision', _status: 'published' }, overrideAccess: false, user: reviewerUser });
  assert.equal((await publishedCmsPage(data.route)).heading, 'Reviewed revision');
  await renderedPage('Reviewed revision');
  checks.push('Production Next HTML and sitemap show only published revisions, without a rebuild');
  checks.push('A second reviewed publication updates the public reader without rebuilding');
  const restarted = await promisify(execFile)(process.execPath, ['--input-type=module', '-e', "const {getCms,publishedCmsPage}=await import('./lib/cms-content.mjs');const page=await publishedCmsPage('/test-reviewed-page/');const cms=await getCms();await cms.destroy();cms.db.client?.close();process.stdout.write('PERSISTED:'+page.heading+'\\n',()=>process.exit(0));"], { env: process.env, timeout: 60000 });
  assert.match(restarted.stdout, /PERSISTED:Reviewed revision/);
  checks.push('Published content persists when read from a fresh Node process');
  const report = { checkedAt: new Date().toISOString(), checks, passed: checks.length, database: 'isolated temporary SQLite', productionDataTouched: false };
  if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally {
  await server?.stop();
  await cms.destroy();
  cms.db.client?.close();
  await rm(directory, { recursive: true, force: true });
}
await new Promise(resolve => process.stdout.write('', resolve));
process.exit(0);
