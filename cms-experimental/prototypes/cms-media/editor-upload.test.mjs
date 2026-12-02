import assert from 'node:assert/strict';
import { mkdtemp, mkdir, open, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import https from 'node:https';
import sharp from 'sharp';
import { SqliteAuthStore } from '../cms-auth/sqlite-store.mjs';
import { createAuth } from '../cms-auth/auth.mjs';
import { createAccountService } from '../cms-auth/account-service.mjs';
import { createMediaStore } from './media.mjs';
import { createLocalUploadHandler } from './editor-upload.mjs';
const dir=await mkdtemp(join(tmpdir(),'cms-upload-test-'));let store,media,server;
try {
 const dbPath=join(dir,'test.sqlite'),mediaDir=join(dir,'media'),keyPath=join(dir,'key.pem'),certPath=join(dir,'cert.pem'),port=43220,origin=`https://127.0.0.1:${port}`;
 await mkdir(mediaDir,{mode:0o700});const f=await open(dbPath,'wx',0o600);await f.close();
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-sha256','-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1','-keyout',keyPath,'-out',certPath],{stdio:'ignore'});
 const key=await readFile(keyPath),cert=await readFile(certPath);store=new SqliteAuthStore(dbPath);
 const auth=createAuth({store,origin}),accounts=createAccountService({auth,store});
 await auth.createUser('admin','fictional-admin-password',['admin']);const adminLogin=await auth.login('admin','fictional-admin-password');const context=x=>({token:x.token,csrf:x.csrf,requestOrigin:origin});
 await accounts.create(context(adminLogin),{username:'editor',password:'fictional-editor-password',roles:['editor']});
 await accounts.create(context(adminLogin),{username:'reviewer',password:'fictional-reviewer-password',roles:['reviewer']});
 const editor=await auth.login('editor','fictional-editor-password'),reviewer=await auth.login('reviewer','fictional-reviewer-password');
 media=createMediaStore({databasePath:dbPath,directory:mediaDir,origin});const handler=createLocalUploadHandler({auth,media,origin,timeoutMs:1000,maxActive:1});
 server=https.createServer({key,cert},handler);await new Promise((resolve,reject)=>server.once('error',reject).listen(port,'127.0.0.1',resolve));
 const png=await sharp({create:{width:10,height:8,channels:3,background:'blue'}}).png().toBuffer();
 const headers=login=>({Origin:origin,'Content-Type':'application/octet-stream',Cookie:`__Host-nafsi-cms=${login.token}; __Host-nafsi-cms-csrf=${login.csrf}`,'X-CSRF-Token':login.csrf,'X-Image-Alt':encodeURIComponent('صورة خيالية')});
 let requestIndex=0;
 function request({body=png,method='POST',path='/editor/media',extra={},omit=[]}={}) {const index=++requestIndex;const h={...headers(editor),'Content-Length':body.length,...extra};for(const k of omit)delete h[k];return new Promise((resolve,reject)=>{const q=https.request({hostname:'127.0.0.1',port,path,method,ca:cert,agent:false,headers:h},r=>{let json='';r.setEncoding('utf8');r.on('data',x=>json+=x);r.on('end',()=>resolve({status:r.statusCode,headers:r.headers,json}));});q.on('error',error=>reject(new Error(`request #${index} failed: ${path} ${JSON.stringify(Object.keys(extra))}`,{cause:error})));q.end(body);});}
 let r=await request();assert.equal(r.status,201);assert.match(r.headers['cache-control'],/no-store/);const record=JSON.parse(r.json);assert.equal(record.alt,'صورة خيالية');assert.equal(media.read(context(editor),record.id).metadata.sha256,record.sha256);
 assert.equal((await request({extra:{Origin:'https://evil.example'}})).status,403);
 assert.equal((await request({extra:{'X-CSRF-Token':'wrong'}})).status,403);
 assert.equal((await request({extra:headers(reviewer)})).status,403);
 assert.equal((await request({extra:{'Content-Type':'image/png'}})).status,403);
 assert.equal((await request({extra:{'X-Image-Alt':'%00'}})).status,400);
 assert.equal((await request({extra:{'X-Image-Alt':'%xx'}})).status,400);
 assert.equal((await request({body:Buffer.from('<svg>unsafe</svg>')})).status,400);
 const oversizedReq={method:'POST',url:'/editor/media',headers:{host:`127.0.0.1:${port}`,origin,'content-type':'application/octet-stream','content-length':String(5*1024*1024+1)},rawHeaders:[],socket:{remoteAddress:'127.0.0.1'}};let oversizedStatus=0;
 const oversizedRes={destroyed:false,headersSent:false,writeHead(status){oversizedStatus=status;},end(){}};
 await handler(oversizedReq,oversizedRes);assert.equal(oversizedStatus,413);
 assert.equal((await request({path:'/editor/media?path=../../bad'})).status,403);
 assert.equal((await request({extra:{'X-Forwarded-For':'203.0.113.10'}})).status,201);
 // Occupy the sole upload slot with an incomplete request. It times out and leaves no file.
 let stalled; const closed=new Promise(resolve=>{stalled=https.request({hostname:'127.0.0.1',port,path:'/editor/media',method:'POST',ca:cert,agent:false,headers:{...headers(editor),'Content-Length':'512'}},res=>{res.resume();res.on('end',resolve);});stalled.on('error',resolve);stalled.write(Buffer.from([1]));});
 await new Promise(resolve=>setTimeout(resolve,100));const before=(await readdir(mediaDir)).length;
 assert.equal((await request()).status,429);await closed;assert.equal((await readdir(mediaDir)).length,before);
 await accounts.setEnabled(context(adminLogin),{username:'editor',enabled:false});assert.equal((await request()).status,403);
 console.log('PASS: pinned loopback HTTPS upload, bounded stream, auth/CSRF/Origin, format validation, in-flight limit and timeout');
} finally {if(server)await new Promise(resolve=>server.close(resolve));if(media)media.close();if(store)store.close();await rm(dir,{recursive:true,force:true});}
