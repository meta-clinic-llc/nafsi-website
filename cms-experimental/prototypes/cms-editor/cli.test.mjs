import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm, chmod } from 'node:fs/promises';
import { execFileSync, spawn } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import https from 'node:https';
const dir=await mkdtemp(join(tmpdir(),'nafsi-editor-cli-')), here=dirname(fileURLToPath(import.meta.url));
let child;
try {
 const key=join(dir,'key.pem'),cert=join(dir,'cert.pem'),bootstrap=join(dir,'bootstrap.json'),db=join(dir,'content.sqlite');
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-sha256','-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1','-keyout',key,'-out',cert],{stdio:'ignore'});
 await chmod(key,0o600); await writeFile(bootstrap,JSON.stringify({username:'bootstrap',password:'fictional-bootstrap-password'}),{mode:0o600});
 const base={...process.env,CMS_EDITOR_KEY:key,CMS_EDITOR_CERT:cert,CMS_EDITOR_DB:db,CMS_EDITOR_PORT:'43198'};
 async function run(env,ready) { const proc=spawn(process.execPath,[join(here,'server.mjs')],{env,stdio:['ignore','pipe','pipe']}); let output='';proc.stdout.on('data',x=>output+=x);proc.stderr.on('data',x=>output+=x); if(!ready){const code=await new Promise(resolve=>proc.on('exit',resolve));assert.notEqual(code,0);return;} await new Promise((resolve,reject)=>{let t=setTimeout(()=>reject(Error('startup timeout')),10000);proc.stdout.on('data',()=>{if(output.includes('listening on loopback')) {clearTimeout(t);resolve();}});proc.on('exit',code=>{clearTimeout(t);reject(Error(`unexpected exit ${code}`));});});return proc; }
 await run(base,false); // Empty identity DB must not have a default admin.
 child=await run({...base,CMS_EDITOR_BOOTSTRAP:bootstrap},true);
 const ca=await readFile(cert);
 const status=await new Promise((resolve,reject)=>{const r=https.get({hostname:'127.0.0.1',port:43198,path:'/editor/login',ca},res=>{res.resume();res.on('end',()=>resolve(res.statusCode));});r.on('error',reject);});assert.equal(status,200);
 child.kill('SIGTERM');await new Promise(resolve=>child.on('exit',resolve));child=null;
 child=await run(base,true); // Existing private state resumes without re-bootstrap.
 child.kill('SIGTERM');await new Promise(resolve=>child.on('exit',resolve));child=null;
 await chmod(key,0o644); await run(base,false);
 console.log('PASS: CLI requires explicit bootstrap for empty store, restarts persistent local store and rejects non-private keys');
} finally {if(child){child.kill('SIGTERM');await new Promise(resolve=>child.on('exit',resolve));}await rm(dir,{recursive:true,force:true});}
