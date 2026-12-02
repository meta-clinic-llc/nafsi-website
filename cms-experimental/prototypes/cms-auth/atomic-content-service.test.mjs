import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SqliteAuthStore } from './sqlite-store.mjs';
import { createAuth } from './auth.mjs';
import { createAccountService } from './account-service.mjs';
import { createAtomicContentService } from './atomic-content-service.mjs';
const origin='https://audit.example', password='fictional-test-password';
const ctx=login=>({token:login.token,csrf:login.csrf,requestOrigin:origin});
const content=title=>({title,summary:'',blocks:[]});
async function setup(t) {
  const dir=mkdtempSync(join(tmpdir(),'nafsi-atomic-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const db=join(dir,'shared.sqlite'), authStore=new SqliteAuthStore(db);
  const auth=createAuth({store:authStore,origin}), accounts=createAccountService({auth,store:authStore});
  await auth.createUser('admin',password,['admin']);const admin=ctx(await auth.login('admin',password));
  for(const [username,role] of [['editor','editor'],['reviewer','reviewer'],['publisher','publisher']]) await accounts.create(admin,{username,password,roles:[role]});
  const editor=ctx(await auth.login('editor',password)), reviewer=ctx(await auth.login('reviewer',password)), publisher=ctx(await auth.login('publisher',password));
  const cms=createAtomicContentService({databasePath:db,origin});
  t.after(()=>{cms.close();authStore.close();});
  return {db,authStore,editor,reviewer,publisher,cms,accounts,admin};
}
function worker() {
  return fork(fileURLToPath(new URL('./atomic-content-worker.mjs',import.meta.url)),[],{stdio:['ignore','ignore','ignore','ipc']});
}
function nextMessage(child) { return new Promise((resolve,reject)=>{child.once('message',resolve);child.once('error',reject);}); }
test('content changes are role bound, token bound, and approved exact revision only',async t=>{
  const {cms,editor,reviewer,publisher,accounts,admin}=await setup(t);
  cms.createDocument(editor,{slug:'article',type:'article'});
  cms.saveDraft(editor,{slug:'article',locale:'en',content:content('Draft'),expectedRevision:null});
  assert.throws(()=>cms.approve(editor,{slug:'article',locale:'en',revision:1}),/Forbidden/);
  assert.throws(()=>cms.approve({...reviewer,csrf:editor.csrf},{slug:'article',locale:'en',revision:1}),/Forbidden/);
  assert.throws(()=>cms.publish(publisher,{slug:'article',locale:'en',revision:1}),/FORBIDDEN|requires independent approval/i);
  cms.approve(reviewer,{slug:'article',locale:'en',revision:1});
  cms.publish(publisher,{slug:'article',locale:'en',revision:1});
  assert.equal(cms.getPublished({slug:'article',locale:'en'}).content.title,'Draft');
  await accounts.setRoles(admin,{username:'editor',roles:['reviewer']});
  assert.throws(()=>cms.saveDraft(editor,{slug:'article',locale:'en',content:content('Unauthorized'),expectedRevision:1}),/Forbidden/);
});

test('revocation holding the write lock commits before concurrent edit and approval; both fail',async t=>{
  const {db,authStore,cms,editor,reviewer}=await setup(t);
  cms.createDocument(editor,{slug:'article',type:'article'});
  cms.saveDraft(editor,{slug:'article',locale:'en',content:content('Original'),expectedRevision:null});
  for(const [username,context,operation,input] of [
    ['editor',editor,'saveDraft',{slug:'article',locale:'en',content:content('Altered'),expectedRevision:1}],
    ['reviewer',reviewer,'approve',{slug:'article',locale:'en',revision:1}],
  ]) {
    const child=worker();t.after(()=>{if(child.connected)child.kill();});
    const ready=nextMessage(child);child.send({type:'init',db,origin});assert.equal((await ready).type,'ready');
    // Same atomic operations as a disable: hold SQLite write lock, disable and revoke, then commit.
    authStore.db.exec('BEGIN IMMEDIATE');
    authStore.db.prepare('UPDATE auth_users SET enabled=0,version=version+1 WHERE username=?').run(username);
    authStore.db.prepare('DELETE FROM auth_sessions WHERE username=?').run(username);
    let resolved=false; const result=nextMessage(child).then(x=>{resolved=true;return x;});
    child.send({type:'run',context,operation,input});
    await new Promise(resolve=>setTimeout(resolve,150));
    assert.equal(resolved,false,'write waited for the revocation transaction');
    authStore.db.exec('COMMIT');
    assert.equal((await result).outcome,'Forbidden');
  }
  assert.equal(authStore.db.prepare('SELECT count(*) AS n FROM revisions').get().n,1);
  assert.equal(authStore.db.prepare('SELECT count(*) AS n FROM approvals').get().n,0);
});

test('every content operation requires correct role, origin and CSRF and records only successful actions',async t=>{
  const {cms,authStore,editor,reviewer,publisher}=await setup(t);
  const steps=[
    {op:'createDocument',good:editor,wrong:reviewer,input:{slug:'guarded',type:'article'}},
    {op:'saveDraft',good:editor,wrong:reviewer,input:{slug:'guarded',locale:'en',content:content('Sample'),expectedRevision:null}},
    {op:'approve',good:reviewer,wrong:editor,input:{slug:'guarded',locale:'en',revision:1}},
    {op:'publish',good:publisher,wrong:editor,input:{slug:'guarded',locale:'en',revision:1}},
    {op:'unpublish',good:publisher,wrong:editor,input:{slug:'guarded',locale:'en'}},
  ];
  for (const [i,step] of steps.entries()) {
    const invoke=context=>cms[step.op](context,step.input);
    assert.throws(()=>invoke(step.wrong),/Forbidden/,`${step.op}: role`);
    assert.throws(()=>invoke({...step.good,csrf:'incorrect'}),/Forbidden/,`${step.op}: CSRF`);
    assert.throws(()=>invoke({...step.good,requestOrigin:'https://evil.example'}),/Forbidden/,`${step.op}: Origin`);
    assert.equal(authStore.db.prepare('SELECT count(*) AS n FROM cms_action_events').get().n,i);
    invoke(step.good);
  }
  const events=authStore.db.prepare('SELECT actor,action,slug,locale,revision FROM cms_action_events ORDER BY id').all();
  assert.deepEqual(events.map(x=>x.action),['create','save','approve','publish','unpublish']);
  assert.deepEqual(events.map(x=>x.actor),['editor','editor','reviewer','publisher','publisher']);
  assert.ok(events.every(x=>x.slug==='guarded'));
  assert.deepEqual(events.map(x=>x.revision),[null,1,1,1,1]);
  assert.equal(cms.getPublished({slug:'guarded',locale:'en'}),null);
});

test('private reads require active editorial role and closed service fails safely',async t=>{
  const {cms,editor,reviewer,admin,accounts}=await setup(t);
  cms.createDocument(editor,{slug:'private',type:'article'});
  cms.saveDraft(editor,{slug:'private',locale:'ar',content:content('Secret draft'),expectedRevision:null});
  const input={slug:'private',locale:'ar'};
  assert.equal(cms.getPublished(input),null);
  assert.equal(cms.getDraft({token:reviewer.token},input).content.title,'Secret draft');
  assert.equal(cms.getRevision({token:reviewer.token},{...input,revision:1}).revision,1);
  assert.equal(cms.listRevisions({token:reviewer.token},{...input,limit:10,offset:0}).length,1);
  assert.equal(cms.listDocuments({token:reviewer.token},{limit:10,offset:0}).length,1);
  for (const bad of [{token:''},{token:admin.token},{token:reviewer.token,role:'editor'}]) {
    assert.throws(()=>cms.getDraft(bad,input),/Forbidden|Invalid request/);
  }
  await accounts.revokeSessions(admin,{username:'reviewer'});
  assert.throws(()=>cms.getDraft({token:reviewer.token},input),/Forbidden/);
  cms.close(); cms.close();
  assert.throws(()=>cms.getPublished(input),/closed/);
  assert.throws(()=>cms.saveDraft(editor,{...input,content:content('x'),expectedRevision:1}),/closed/);
});

test('audit insertion failure rolls back the entire content transaction',async t=>{
  const {cms,authStore,editor}=await setup(t);
  authStore.db.exec("CREATE TRIGGER abort_cms_audit BEFORE INSERT ON cms_action_events BEGIN SELECT RAISE(ABORT,'audit unavailable'); END;");
  assert.throws(()=>cms.createDocument(editor,{slug:'rollback',type:'article'}),/audit unavailable/);
  assert.equal(authStore.db.prepare("SELECT count(*) AS n FROM documents WHERE slug='rollback'").get().n,0);
  assert.equal(authStore.db.prepare('SELECT count(*) AS n FROM cms_action_events').get().n,0);
});
