import { tmpdir } from 'node:os';
// Isolated integration test: fictional content, fresh local DB, pinned local HTTPS.
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, open } from 'node:fs/promises';
import { execFileSync, spawn } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import https from 'node:https';
import http from 'node:http';
import { createLocalEditor } from './server.mjs';
import { createAtomicContentService } from '../cms-auth/atomic-content-service.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const previewDir=join(here,'../cms-preview');
const editorPort=43207, previewPort=43208, origin=`https://127.0.0.1:${editorPort}`;
const dir=await mkdtemp(join(tmpdir(),'nafsi-editor-e2e-'));
let app, child, atomic;
try {
  const keyPath=join(dir,'test.key'),certPath=join(dir,'test.crt'),dbPath=join(dir,'cms.sqlite');
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-sha256','-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1','-keyout',keyPath,'-out',certPath],{stdio:'ignore'});
  const file=await open(dbPath,'wx',0o600); await file.close();
  const key=await readFile(keyPath),cert=await readFile(certPath);
  app=await createLocalEditor({key,cert,dbPath,bootstrapAdmin:{username:'admin',password:'fictional-admin-password'},port:editorPort});
  await new Promise((resolve,reject)=>app.server.once('error',reject).listen(editorPort,'127.0.0.1',resolve));
  child=spawn(process.execPath,[join(previewDir,'../../node_modules/next/dist/bin/next'),'start','--hostname','127.0.0.1','--port',String(previewPort)],{cwd:previewDir,env:{...process.env,CMS_PREVIEW_DB:dbPath,NEXT_TELEMETRY_DISABLED:'1'},stdio:['ignore','pipe','pipe']});
  await new Promise((resolve,reject)=>{let output='';const timeout=setTimeout(()=>reject(Error('Next preview startup timeout')),10000);child.stdout.on('data',x=>{output+=x;if(output.includes('Ready in')){clearTimeout(timeout);resolve();}});child.once('exit',code=>{clearTimeout(timeout);reject(Error(`Next preview exited (${code})`));});});
  function editor(path,{method='GET',data,jar={},originHeader=origin}={}) {
    const body=data?new URLSearchParams(data).toString():'';
    return new Promise((resolve,reject)=>{const req=https.request({hostname:'127.0.0.1',port:editorPort,path,method,agent:false,ca:cert,headers:{...(Object.keys(jar).length?{Cookie:Object.entries(jar).map(([k,v])=>`${k}=${v}`).join('; ')}:{}),...(method==='POST'?{Origin:originHeader,'Content-Type':'application/x-www-form-urlencoded','Content-Length':Buffer.byteLength(body)}:{})}},res=>{let html='';res.setEncoding('utf8');res.on('data',x=>html+=x);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,html}));});req.on('error',reject);req.end(body);});
  }
  const post=(path,data,jar)=>editor(path,{method:'POST',data,jar});
  async function login(username,password){const r=await post('/editor/login',{username,password},{});assert.equal(r.status,303);const jar={};for(const value of r.headers['set-cookie']){const [pair]=value.split(';');const at=pair.indexOf('=');jar[pair.slice(0,at)]=pair.slice(at+1);}return jar;}
  const csrf=jar=>jar['__Host-nafsi-cms-csrf'];
  function preview(locale) { return new Promise((resolve,reject)=>{const req=http.get({hostname:'127.0.0.1',port:previewPort,path:`/${locale}/articles/example`,agent:false},res=>{let body='';res.setEncoding('utf8');res.on('data',x=>body+=x);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body}));});req.on('error',reject);}); }
  async function check(locale,status,expected,absent){const r=await preview(locale);assert.equal(r.status,status);assert.match(r.headers['x-robots-tag'],/noindex,\s*nofollow/i);if(expected)assert.ok(r.body.includes(expected));if(absent)assert.ok(!r.body.includes(absent));}
  const admin=await login('admin','fictional-admin-password');
  for(const role of ['editor','reviewer','publisher']) assert.equal((await post('/editor/accounts/create',{csrf:csrf(admin),username:role,password:`fictional-${role}-password`,roles:role},admin)).status,303);
  const editorJar=await login('editor','fictional-editor-password'), reviewer=await login('reviewer','fictional-reviewer-password'), publisher=await login('publisher','fictional-publisher-password');
  assert.equal((await post('/editor/create',{csrf:csrf(editorJar),slug:'example',type:'article'},editorJar)).status,303);
  for(const [locale,title,body] of [['en','Fictional English','Original English sample'],['ar','تجربة عربية','النص الأصلي التجريبي']]) {
    const data={csrf:csrf(editorJar),slug:'example',locale,expectedRevision:'none',title,summary:'',blocks:JSON.stringify([{type:'paragraph',text:body}]),metadata:''};
    assert.equal((await post('/editor/save',data,editorJar)).status,303);
    await check(locale,404,null,body);
    assert.equal((await post('/editor/approve',{csrf:csrf(reviewer),slug:'example',locale,revision:'1'},reviewer)).status,303);
    assert.equal((await post('/editor/publish',{csrf:csrf(publisher),slug:'example',locale,revision:'1'},publisher)).status,303);
    await check(locale,200,body);
  }
  const changed={csrf:csrf(editorJar),slug:'example',locale:'en',expectedRevision:'1',title:'Fictional English',summary:'',blocks:JSON.stringify([{type:'paragraph',text:'Revised fictional English'}]),metadata:''};
  assert.equal((await post('/editor/save',changed,editorJar)).status,303);
  await check('en',200,'Original English sample','Revised fictional English');
  assert.equal((await post('/editor/publish',{csrf:csrf(publisher),slug:'example',locale:'en',revision:'2'},publisher)).status,403);
  await check('en',200,'Original English sample','Revised fictional English');
  assert.equal((await post('/editor/approve',{csrf:csrf(reviewer),slug:'example',locale:'en',revision:'2'},reviewer)).status,303);
  assert.equal((await post('/editor/publish',{csrf:csrf(publisher),slug:'example',locale:'en',revision:'2'},publisher)).status,303);
  await check('en',200,'Revised fictional English','Original English sample');
  await check('ar',200,'النص الأصلي التجريبي');
  // No UI control yet. Use the same authorized atomic service, not a DB shortcut.
  atomic=createAtomicContentService({databasePath:dbPath,origin});
  const context={token:publisher['__Host-nafsi-cms'],csrf:csrf(publisher),requestOrigin:origin};
  for(const locale of ['en','ar']) { atomic.unpublish(context,{slug:'example',locale}); await check(locale,404); }
  console.log('PASS: actual local HTTPS editor → shared SQLite → Next SSR; bilingual drafts private, approved publication, revision isolation and unpublish');
} finally {
  if(atomic)atomic.close();
  if(child && child.exitCode===null) { child.kill('SIGTERM');await new Promise(resolve=>child.once('exit',resolve)); }
  if(app){await new Promise(resolve=>app.server.close(resolve));app.closeStore();}
  await rm(dir,{recursive:true,force:true});
}
