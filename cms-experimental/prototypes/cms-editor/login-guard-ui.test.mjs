import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, open } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import https from 'node:https';
import { createLocalEditor } from './server.mjs';
const dir=await mkdtemp(join(tmpdir(),'nafsi-login-ui-'));let app;
try {
 const keyPath=join(dir,'key.pem'),certPath=join(dir,'cert.pem');
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-sha256','-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1','-keyout',keyPath,'-out',certPath],{stdio:'ignore'});
 const key=await readFile(keyPath),cert=await readFile(certPath);
 async function start(port,options,name){const dbPath=join(dir,name);const file=await open(dbPath,'wx',0o600);await file.close();app=await createLocalEditor({key,cert,dbPath,bootstrapAdmin:{username:'admin',password:'fictional-admin-password'},port,loginGuardOptions:options});await new Promise((resolve,reject)=>app.server.once('error',reject).listen(port,'127.0.0.1',resolve));return `https://127.0.0.1:${port}`;}
 async function stop(){await new Promise(resolve=>app.server.close(resolve));app.closeStore();app=null;}
 function request(port,path,{method='GET',data,jar={},forwarded}={}) {const body=data?new URLSearchParams(data).toString():'';return new Promise((resolve,reject)=>{const req=https.request({hostname:'127.0.0.1',port,path,method,agent:false,ca:cert,headers:{...(Object.keys(jar).length?{Cookie:Object.entries(jar).map(([k,v])=>`${k}=${v}`).join('; ')}:{}),...(forwarded?{'X-Forwarded-For':forwarded}:{}),...(method==='POST'?{Origin:`https://127.0.0.1:${port}`,'Content-Type':'application/x-www-form-urlencoded','Content-Length':Buffer.byteLength(body)}:{})}},res=>{let html='';res.setEncoding('utf8');res.on('data',x=>html+=x);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,html}));});req.on('error',reject);req.end(body);});}
 const post=(port,path,data,jar={},forwarded)=>request(port,path,{method:'POST',data,jar,forwarded});
 const login=(port,username,password,forwarded)=>post(port,'/editor/login',{username,password},{},forwarded);
 const jarFrom=r=>Object.fromEntries(r.headers['set-cookie'].map(v=>{const pair=v.split(';')[0],i=pair.indexOf('=');return [pair.slice(0,i),pair.slice(i+1)];}));
 let port=43210;await start(port,{accountLimit:2,ipLimit:6},'limits.sqlite');
 let r=await login(port,'admin','fictional-admin-password');assert.equal(r.status,303);const admin=jarFrom(r),csrf=admin['__Host-nafsi-cms-csrf'];
 for(const name of ['victim','editor','reviewer']) assert.equal((await post(port,'/editor/accounts/create',{csrf,username:name,password:`fictional-${name}-password`,roles:'editor'},admin)).status,303);
 const bad=await login(port,'victim','wrong'),bad2=await login(port,'victim','wrong');
 const accountThrottled=await login(port,'victim','fictional-victim-password','198.51.100.8');
 assert.equal(bad.status,401);assert.equal(bad2.status,401);assert.equal(accountThrottled.status,401);assert.equal(bad.html,accountThrottled.html);
 assert.equal((await login(port,'editor','fictional-editor-password')).status,303); // Another account still works.
 const unknown=await login(port,'unknown','wrong');assert.equal(unknown.status,401);assert.equal(unknown.html,bad.html);
 assert.equal((await login(port,'someone','wrong')).status,401);
 const ipThrottled=await login(port,'reviewer','fictional-reviewer-password','203.0.113.7');assert.equal(ipThrottled.status,401);assert.equal(ipThrottled.html,bad.html);
 await stop();
 port=43211;await start(port,{accountLimit:10,ipLimit:20,maxConcurrent:2},'concurrent.sqlite');
 r=await login(port,'admin','fictional-admin-password');const admin2=jarFrom(r),csrf2=admin2['__Host-nafsi-cms-csrf'];
 assert.equal((await post(port,'/editor/accounts/create',{csrf:csrf2,username:'editor',password:'fictional-editor-password',roles:'editor'},admin2)).status,303);
 const simultaneous=await Promise.all(Array.from({length:4},()=>login(port,'editor','fictional-editor-password')));
 assert.equal(simultaneous.filter(x=>x.status===303).length,1);
 const failures=simultaneous.filter(x=>x.status===401);assert.equal(failures.length,3);for(const fail of failures)assert.equal(fail.html,bad.html);
 console.log('PASS: pinned HTTPS per-account and socket-IP limits, ignored forwarded headers, concurrent bound and uniform failures');
} finally {if(app){await new Promise(resolve=>app.server.close(resolve));app.closeStore();}await rm(dir,{recursive:true,force:true});}
