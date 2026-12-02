import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, open } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import https from 'node:https';
import tls from 'node:tls';
import { DatabaseSync } from 'node:sqlite';
import { createLocalEditor } from './server.mjs';
const dir=await mkdtemp(join(tmpdir(),'nafsi-editor-test-'));
let app;
try {
  const keyPath=join(dir,'test.key'), certPath=join(dir,'test.crt'),dbPath=join(dir,'test.sqlite');
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-sha256','-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1','-keyout',keyPath,'-out',certPath],{stdio:'ignore'});
  for(const name of [dbPath]) {const file=await open(name,'wx',0o600); await file.close();}
  const key=await readFile(keyPath),cert=await readFile(certPath),port=43197,origin=`https://127.0.0.1:${port}`;
  const bootstrapAdmin={username:'admin',password:'fictional-admin-password'};
  app=await createLocalEditor({key,cert,dbPath,bootstrapAdmin,port}); await new Promise((resolve,reject)=>app.server.once('error',reject).listen(port,'127.0.0.1',resolve));
  function request(path,{method='GET',data,jar={},originHeader=origin,host}={}) {
    const body=data ? new URLSearchParams(data).toString() : '';
    return new Promise((resolve,reject)=>{const req=https.request({hostname:'127.0.0.1',port,path,method,agent:false,ca:cert,checkServerIdentity:(_hostname, peer) => tls.checkServerIdentity('127.0.0.1', peer),headers:{...(Object.keys(jar).length?{Cookie:Object.entries(jar).map(([k,v])=>`${k}=${v}`).join('; ')}:{}),...(host?{Host:host}:{}),...(method==='POST'?{Origin:originHeader,'Content-Type':'application/x-www-form-urlencoded','Content-Length':Buffer.byteLength(body)}:{})}},res=>{let html='';res.setEncoding('utf8');res.on('data',x=>html+=x);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,html}));});req.on('error',error=>reject(new Error(`request failed: ${method} ${path}`,{cause:error})));req.end(body);});
  }
  const post=(path,data,jar,originHeader)=>request(path,{method:'POST',data,jar,originHeader});
  async function login(username,password) { const r=await post('/editor/login',{username,password},{});assert.equal(r.status,303);const jar={}; for(const v of r.headers['set-cookie']) {const [pair]=v.split(';');const i=pair.indexOf('=');jar[pair.slice(0,i)]=pair.slice(i+1); assert.match(v,/Secure/);assert.match(v,/HttpOnly/);assert.match(v,/SameSite=Strict/);} return jar; }
  const csrf=jar=>jar['__Host-nafsi-cms-csrf'];
  let r=await request('/editor');assert.equal(r.status,401);assert.match(r.headers['content-security-policy'],/frame-ancestors 'none'/);assert.equal(r.headers['cache-control'],'no-store, max-age=0');assert.match(r.headers['x-robots-tag'],/noindex/);
  assert.equal((await post('/editor/login',{username:'editor',password:'wrong'},{})).status,401);
  assert.equal((await post('/editor/login',{username:'editor',password:'fictional-editor-password'},{},'https://evil.example')).status,403);
  const admin=await login('admin','fictional-admin-password');
  assert.equal((await request('/editor/accounts',{jar:admin})).status,200);
  for(const [username,roles] of [['editor','editor,reviewer'],['reviewer','reviewer'],['publisher','publisher']]) {
    assert.equal((await post('/editor/accounts/create',{csrf:csrf(admin),username,password:`fictional-${username}-password`,roles},admin)).status,303);
  }
  const editor=await login('editor','fictional-editor-password'), reviewer=await login('reviewer','fictional-reviewer-password'), publisher=await login('publisher','fictional-publisher-password');
  assert.equal((await request('/editor/accounts',{jar:editor})).status,403);
  assert.equal((await post('/editor/accounts/create',{csrf:csrf(editor),username:'intruder',password:'fictional-intruder-password',roles:'admin'},editor)).status,403);
  assert.equal((await post('/editor/accounts/roles',{csrf:'invalid',username:'editor',roles:'admin'},admin)).status,403);
  assert.equal((await post('/editor/accounts/enabled',{csrf:csrf(admin),username:'reviewer',enabled:'false'},admin,'https://evil.example')).status,403);
  assert.equal((await request('/editor',{jar:editor})).status,200);
  assert.equal((await request('/editor',{jar:editor,host:'evil.example'})).status,403);
  assert.equal((await post('/editor/create',{csrf:'bad',slug:'example',type:'article'},editor)).status,403);
  assert.equal((await post('/editor/create',{csrf:csrf(editor),slug:'example',type:'article'},editor,'https://evil.example')).status,403);
  assert.equal((await post('/editor/create',{csrf:csrf(reviewer),slug:'example',type:'article'},reviewer)).status,403);
  assert.equal((await post('/editor/create',{csrf:csrf(editor),slug:'example',type:'article'},editor)).status,303);
  for(const locale of ['en','ar']) {
    const save={csrf:csrf(editor),slug:'example',locale,expectedRevision:'none',title:locale==='en'?'Fictional test':'تجربة خيالية',summary:'',blocks:JSON.stringify([{type:'paragraph',text:'fictional <script>alert(1)</script>'}]),metadata:''};
    assert.equal((await post('/editor/save',save,editor)).status,303);
    r=await request(`/editor/document?slug=example&locale=${locale}`,{jar:editor});assert.equal(r.status,200);assert.ok(r.html.includes('&lt;script&gt;'));assert.ok(!r.html.includes('<script>'));
    assert.equal((await post('/editor/approve',{csrf:csrf(editor),slug:'example',locale,revision:'1'},editor)).status,403);
    assert.equal((await post('/editor/publish',{csrf:csrf(publisher),slug:'example',locale,revision:'1'},publisher)).status,403);
    assert.equal((await post('/editor/approve',{csrf:csrf(reviewer),slug:'example',locale,revision:'1'},reviewer)).status,303);
    assert.equal((await post('/editor/publish',{csrf:csrf(publisher),slug:'example',locale,revision:'1'},publisher)).status,303);
    assert.equal((await post('/editor/save',save,editor)).status,409);
    r=await request(`/editor/document?slug=example&locale=${locale}`,{jar:reviewer});assert.ok(r.html.includes('published revision: 1'));
  }
  assert.equal((await post('/editor/accounts/revoke',{csrf:csrf(admin),username:'reviewer'},admin)).status,303);
  assert.equal((await request('/editor',{jar:reviewer})).status,401);
  let reviewer2=await login('reviewer','fictional-reviewer-password');
  assert.equal((await post('/editor/accounts/enabled',{csrf:csrf(admin),username:'reviewer',enabled:'false'},admin)).status,303);
  assert.equal((await request('/editor',{jar:reviewer2})).status,401);
  assert.equal((await post('/editor/login',{username:'reviewer',password:'fictional-reviewer-password'},{})).status,401);
  assert.equal((await post('/editor/accounts/enabled',{csrf:csrf(admin),username:'reviewer',enabled:'true'},admin)).status,303);
  reviewer2=await login('reviewer','fictional-reviewer-password');
  assert.equal((await post('/editor/accounts/roles',{csrf:csrf(admin),username:'reviewer',roles:'editor'},admin)).status,303);
  assert.equal((await request('/editor',{jar:reviewer2})).status,401);
  reviewer2=await login('reviewer','fictional-reviewer-password');
  assert.equal((await post('/editor/approve',{csrf:csrf(reviewer2),slug:'example',locale:'en',revision:'1'},reviewer2)).status,403);
  assert.notEqual((await post('/editor/accounts/enabled',{csrf:csrf(admin),username:'admin',enabled:'false'},admin)).status,303);
  assert.equal((await post('/editor/logout',{csrf:csrf(editor)},editor)).status,303);
  assert.equal((await request('/editor',{jar:editor})).status,401);
  await new Promise(resolve=>app.server.close(resolve));app.closeStore();app=null;
  const seed=new DatabaseSync(dbPath);
  seed.prepare('INSERT INTO auth_sessions (token_hash,username,csrf_hash,expires,user_version) VALUES (?,?,?,?,?)').run('0'.repeat(64),'admin',Buffer.alloc(32),Date.now()-1000,1);
  seed.close();
  app=await createLocalEditor({key,cert,dbPath,port}); await new Promise((resolve,reject)=>app.server.once('error',reject).listen(port,'127.0.0.1',resolve));
  assert.equal((await login('reviewer','fictional-reviewer-password'))['__Host-nafsi-cms']?.length,43);
  assert.equal((await request('/editor/accounts',{jar:admin})).status,200);
  const check=new DatabaseSync(dbPath,{readOnly:true}); assert.equal(check.prepare('SELECT COUNT(*) AS n FROM auth_sessions WHERE token_hash=?').get('0'.repeat(64)).n,0); check.close();
  console.log('PASS: pinned local HTTPS, administrator account management, durable accounts and sessions, roles, revocation, disable, strict CSRF/origin, bilingual approvals and publication');
} finally {if(app){await new Promise(resolve=>app.server.close(resolve));app.closeStore();} await rm(dir,{recursive:true,force:true});}
