import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import http from 'node:http';
import { ContentStore } from '../cms-foundation/store.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const port=43239;
const request=(path='/en/articles/example')=>new Promise((resolve,reject)=>{
 const req=http.get({hostname:'127.0.0.1',port,path,agent:false},res=>{let body='';res.on('data',data=>body+=data);res.on('end',()=>resolve({status:res.statusCode,body}));});req.on('error',reject);
});
test('Next preview returns 404 for absent content and 500 on storage outage without leaking old content', async t=>{
 const dir=await mkdtemp(join(tmpdir(),'nafsi-preview-error-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const dbPath=join(dir,'cms.sqlite');const store=new ContentStore(dbPath);
 store.createDocument({slug:'example',type:'article',medical:true});
 store.saveDraft({slug:'example',locale:'en',editor:'editor',expectedRevision:null,content:{title:'Published test title',summary:'',blocks:[],metadata:{reviewer:'Unverified reviewer'}}});
 store.approve({slug:'example',locale:'en',revision:1,reviewer:'reviewer'});
 store.publish({slug:'example',locale:'en',revision:1,publisher:'publisher'});
 store.close();
 const child=spawn(process.execPath,[join(here,'../../node_modules/next/dist/bin/next'),'start','--hostname','127.0.0.1','--port',String(port)],{cwd:here,env:{...process.env,CMS_PREVIEW_DB:dbPath,NEXT_TELEMETRY_DISABLED:'1'},stdio:['ignore','pipe','pipe']});
 t.after(async()=>{if(child.exitCode===null){child.kill('SIGTERM');await new Promise(resolve=>child.once('exit',resolve));}});
 await new Promise((resolve,reject)=>{let stdout='';const timer=setTimeout(()=>reject(new Error('Preview startup timeout')),10000);child.stdout.on('data',s=>{stdout+=s;if(stdout.includes('Ready in')){clearTimeout(timer);resolve();}});child.once('exit',code=>{clearTimeout(timer);reject(Error(`Preview exited ${code}`));});});
 let r=await request('/en/articles/absent');assert.equal(r.status,404);
 r=await request();assert.equal(r.status,200);assert.ok(r.body.includes('Published test title'));assert.ok(!r.body.includes('Unverified reviewer'));assert.ok(!r.body.includes('Reviewed by'));
 await rm(dbPath);r=await request();assert.equal(r.status,500);assert.ok(!r.body.includes('Published test title'));
});
