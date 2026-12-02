import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {SqliteAuthStore} from './sqlite-store.mjs';
import {createAuth} from './auth.mjs';
import {createAccountService} from './account-service.mjs';
const origin='https://audit.example', old='fictional old test password', next='fictional new test password', reset='fictional reset test password';
const ctx=login=>({token:login.token,csrf:login.csrf,requestOrigin:origin});
async function setup(t) {
  const dir=mkdtempSync(join(tmpdir(),'nafsi-password-')); t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const db=join(dir,'shared.sqlite'), store=new SqliteAuthStore(db);t.after(()=>store.close());
  const auth=createAuth({store,origin}), accounts=createAccountService({auth,store});
  await auth.createUser('admin',old,['admin']); const admin=ctx(await auth.login('admin',old));
  await accounts.create(admin,{username:'editor',password:old,roles:['editor']});
  const editor=ctx(await auth.login('editor',old));
  return {db,store,auth,accounts,admin,editor};
}
test('self change reauthenticates, rejects bad CSRF and weak passwords, revokes sessions, and audits',async t=>{
  const {db,store,auth,accounts,editor}=await setup(t);
  const second=ctx(await auth.login('editor',old));
  await assert.rejects(accounts.changePassword(editor,{currentPassword:'incorrect',newPassword:next}),/Forbidden/);
  await assert.rejects(accounts.changePassword({...editor,requestOrigin:'https://evil.example'},{currentPassword:old,newPassword:next}),/Forbidden/);
  await assert.rejects(accounts.changePassword({...editor,csrf:second.csrf},{currentPassword:old,newPassword:next}),/Forbidden/);
  await assert.rejects(accounts.changePassword(editor,{currentPassword:old,newPassword:'short'}),/Forbidden/);
  await accounts.changePassword(editor,{currentPassword:old,newPassword:next});
  assert.equal(await auth.session(editor.token),null); assert.equal(await auth.session(second.token),null);
  assert.equal(await auth.login('editor',old),null); assert.ok(await auth.login('editor',next));
  const events=store.db.prepare("SELECT actor,target,action,detail FROM auth_events WHERE action='password-change'").all();
  assert.equal(events.length,1);assert.equal(events[0].actor,'editor');assert.equal(events[0].target,'editor');
  assert.equal(JSON.parse(events[0].detail).revokedSessions,2);
  const bytes=readFileSync(db);for(const secret of [old,next,editor.token,editor.csrf]) assert.equal(bytes.includes(Buffer.from(secret)),false);
});
test('admin reset requires admin session, own password and CSRF; all target sessions are revoked',async t=>{
  const {store,auth,accounts,admin,editor}=await setup(t);
  await assert.rejects(accounts.resetPassword(editor,{username:'editor',currentPassword:old,newPassword:reset}),/Forbidden/);
  await assert.rejects(accounts.resetPassword(admin,{username:'editor',currentPassword:'incorrect',newPassword:reset}),/Forbidden/);
  await assert.rejects(accounts.resetPassword({...admin,csrf:editor.csrf},{username:'editor',currentPassword:old,newPassword:reset}),/Forbidden/);
  await accounts.resetPassword(admin,{username:'editor',currentPassword:old,newPassword:reset});
  assert.equal(await auth.session(editor.token),null);assert.ok(await auth.session(admin.token));
  assert.equal(await auth.login('editor',old),null);assert.ok(await auth.login('editor',reset));
  const row=store.db.prepare("SELECT actor,target,action FROM auth_events WHERE action='password-reset'").get();
  assert.deepEqual({...row},{actor:'admin',target:'editor',action:'password-reset'});
});
test('revocation after reauthentication but before password update prevents commit',async t=>{
  const {store,auth,accounts,admin,editor}=await setup(t);
  const adminAuth={actor:'admin',sessionKey:createHash('sha256').update(admin.token).digest('hex')};
  const original=store.updatePassword.bind(store);
  store.updatePassword=(input)=>{store.revokeUserSessions('editor',adminAuth);return original(input);};
  await assert.rejects(accounts.changePassword(editor,{currentPassword:old,newPassword:next}),/Forbidden/);
  store.updatePassword=original;
  assert.equal(await auth.login('editor',next),null);assert.ok(await auth.login('editor',old));
  assert.equal(store.db.prepare("SELECT count(*) AS n FROM auth_events WHERE action='password-change'").get().n,0);
});
test('account disable during password verification blocks the update',async t=>{
  const {store,auth,accounts,admin,editor}=await setup(t);
  const original=store.updatePassword.bind(store);
  store.updatePassword=(input)=>{store.setEnabled('editor',false,{actor:'admin',sessionKey:createHash('sha256').update(admin.token).digest('hex')});return original(input);};
  await assert.rejects(accounts.changePassword(editor,{currentPassword:old,newPassword:next}),/Forbidden/);
  assert.equal(await auth.login('editor',next),null);
  assert.equal(store.db.prepare("SELECT count(*) AS n FROM auth_events WHERE action='password-change'").get().n,0);
});
