import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, open } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import https from 'node:https';
import { createLocalEditor } from './server.mjs';
import { ContentStore } from '../cms-foundation/store.mjs';
const dir=await mkdtemp(join(tmpdir(),'nafsi-block-ui-'));let app;
try {
 const dbPath=join(dir,'test.sqlite'),keyPath=join(dir,'key.pem'),certPath=join(dir,'cert.pem'),port=43212;
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-sha256','-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1','-keyout',keyPath,'-out',certPath],{stdio:'ignore'});
 const f=await open(dbPath,'wx',0o600);await f.close();const key=await readFile(keyPath),cert=await readFile(certPath);
 app=await createLocalEditor({key,cert,dbPath,bootstrapAdmin:{username:'admin',password:'fictional-admin-password'},port});await new Promise((resolve,reject)=>app.server.once('error',reject).listen(port,'127.0.0.1',resolve));
 function req(path,{method='GET',data,jar={}}={}){const body=data?new URLSearchParams(data).toString():'';return new Promise((resolve,reject)=>{const q=https.request({hostname:'127.0.0.1',port,path,method,agent:false,ca:cert,headers:{...(Object.keys(jar).length?{Cookie:Object.entries(jar).map(([k,v])=>`${k}=${v}`).join('; ')}:{}),...(method==='POST'?{Origin:`https://127.0.0.1:${port}`,'Content-Type':'application/x-www-form-urlencoded','Content-Length':Buffer.byteLength(body)}:{})}},r=>{let html='';r.setEncoding('utf8');r.on('data',x=>html+=x);r.on('end',()=>resolve({status:r.statusCode,headers:r.headers,html}));});q.on('error',reject);q.end(body);});}
 const post=(path,data,jar)=>req(path,{method:'POST',data,jar});
 async function login(username,password){const r=await post('/editor/login',{username,password},{});assert.equal(r.status,303);return Object.fromEntries(r.headers['set-cookie'].map(v=>{const p=v.split(';')[0],i=p.indexOf('=');return[p.slice(0,i),p.slice(i+1)];}));}
 const admin=await login('admin','fictional-admin-password'),csrf=admin['__Host-nafsi-cms-csrf'];
 assert.equal((await post('/editor/accounts/create',{csrf,username:'editor',password:'fictional-editor-password',roles:'editor'},admin)).status,303);
 const editor=await login('editor','fictional-editor-password'),token=editor['__Host-nafsi-cms-csrf'];
 assert.equal((await post('/editor/create',{csrf:token,slug:'example',type:'article'},editor)).status,303);
 const fields=['type','text','linkText','linkHref','after','src','alt','width','height','caption'];
 function makeRows(rows){const data={block_count:String(rows.length)};rows.forEach((row,i)=>fields.forEach(k=>data[`block_${i}_${k}`]=row[k]??''));return data;}
 for(const locale of ['en','ar']){
   let r=await req(`/editor/document?slug=example&locale=${locale}`,{jar:editor});assert.equal(r.status,200);assert.ok(r.html.includes('action="/editor/save-blocks"'));assert.ok(r.html.includes(`lang="${locale}"`));
   const body={csrf:token,slug:'example',locale,expectedRevision:'none',title:'Fictional',summary:'',metadata:'',...makeRows([{type:'heading2',text:locale==='ar'?'عنوان':'Heading'},{type:'paragraph',text:'Read ',linkText:'source',linkHref:'/articles/',after:' now'},{}])};
   const unsafe={...body,block_1_linkHref:'javascript:alert(1)'};assert.equal((await post('/editor/save-blocks',unsafe,editor)).status,400);
   assert.equal((await post('/editor/save-blocks',body,editor)).status,303);
   assert.equal((await post('/editor/save-blocks',body,editor)).status,409);
   r=await req(`/editor/document?slug=example&locale=${locale}`,{jar:editor});assert.ok(r.html.includes('action="/editor/save-blocks"'));assert.ok(r.html.includes('name="block_1_linkHref" value="/articles/"'));
 }
 const rich=[{type:'paragraph',parts:['Text ',{type:'strong',text:'important'}]}];
 const json={csrf:token,slug:'example',locale:'en',expectedRevision:'1',title:'Fictional',summary:'',blocks:JSON.stringify(rich),metadata:''};
 assert.equal((await post('/editor/save',json,editor)).status,303);
 let page=await req('/editor/document?slug=example&locale=en',{jar:editor});assert.ok(page.html.includes('action="/editor/save"'));assert.ok(page.html.includes('cannot represent'));assert.ok(page.html.includes('&quot;strong&quot;'));
 const lossy={csrf:token,slug:'example',locale:'en',expectedRevision:'2',title:'Fictional',summary:'',metadata:'',...makeRows([{type:'paragraph',text:'Text important'}])};
 assert.equal((await post('/editor/save-blocks',lossy,editor)).status,409);
 page=await req('/editor/document?slug=example&locale=en',{jar:editor});assert.ok(page.html.includes('&quot;strong&quot;'));assert.ok(page.html.includes('Draft revision: 2'));
 assert.equal((await post('/editor/create',{csrf:token,slug:'hero',type:'article'},editor)).status,303);
 const hero={src:'/wp-content/uploads/hero.jpg',alt:'Fictional hero',width:640,height:480};
 let seed=new ContentStore(dbPath);
 for(const locale of ['en','ar'])seed.saveDraft({slug:'hero',locale,editor:'editor',expectedRevision:null,content:{title:'Original',summary:'',blocks:[{type:'paragraph',text:'Original'}],hero}});
 seed.close();
 let heroPage=await req('/editor/document?slug=hero&locale=en',{jar:editor});
 assert.ok(heroPage.html.includes('The current hero image is retained when saving'));
 const saveHeroJson={csrf:token,slug:'hero',locale:'en',expectedRevision:'1',title:'Edited JSON',summary:'',blocks:JSON.stringify([{type:'paragraph',text:'Updated'}]),metadata:''};
 assert.equal((await post('/editor/save',saveHeroJson,editor)).status,303);
 assert.equal((await post('/editor/save',saveHeroJson,editor)).status,409);
 assert.equal((await post('/editor/save',{...saveHeroJson,expectedRevision:'2',hero:JSON.stringify({...hero,src:'/attacker.jpg'})},editor)).status,400);
 const saveHeroBlocks={csrf:token,slug:'hero',locale:'ar',expectedRevision:'1',title:'Edited blocks',summary:'',metadata:'',...makeRows([{type:'paragraph',text:'Updated'}])};
 assert.equal((await post('/editor/save-blocks',saveHeroBlocks,editor)).status,303);
 assert.equal((await post('/editor/save-blocks',saveHeroBlocks,editor)).status,409);
 assert.equal((await post('/editor/save-blocks',{...saveHeroBlocks,expectedRevision:'2',hero:'/attacker.jpg'},editor)).status,400);
 seed=new ContentStore(dbPath);
 for(const locale of ['en','ar'])assert.deepEqual(seed.getDraft({slug:'hero',locale}).content.hero,hero);
 const changedHero={...hero,alt:'Updated by another editor'};
 seed.saveDraft({slug:'hero',locale:'ar',editor:'other-editor',expectedRevision:2,content:{title:'Concurrent',summary:'',blocks:[{type:'paragraph',text:'Updated elsewhere'}],hero:changedHero}});
 seed.close();
 assert.equal((await post('/editor/save-blocks',{...saveHeroBlocks,expectedRevision:'2'},editor)).status,409);
 seed=new ContentStore(dbPath);assert.deepEqual(seed.getDraft({slug:'hero',locale:'ar'}).content.hero,changedHero);seed.close();
 console.log('PASS: pinned local HTTPS bilingual structured blocks, hero preservation, untrusted hero rejection, stale writes and rich fallback');
} finally {if(app){await new Promise(resolve=>app.server.close(resolve));app.closeStore();}await rm(dir,{recursive:true,force:true});}
