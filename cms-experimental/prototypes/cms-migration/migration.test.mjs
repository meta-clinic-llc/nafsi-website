import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {ContentStore} from '../cms-foundation/store.mjs';
const dir=fileURLToPath(new URL('.',import.meta.url));
const python=(...args)=>spawnSync('python3',[join(dir,'extract.py'),...args],{encoding:'utf8'});
const node=(...args)=>spawnSync(process.execPath,[join(dir,'create-drafts.mjs'),...args],{encoding:'utf8'});
function setup(t) {
 const d=mkdtempSync(join(tmpdir(),'cms-portable-test-'));t.after(()=>rmSync(d,{recursive:true,force:true}));
 const en=join(d,'en.html'),ar=join(d,'ar.html'), assets=join(d,'public'),manifest=join(d,'manifest.json'),db=join(d,'drafts.sqlite');
 mkdirSync(join(assets,'wp-content/uploads'),{recursive:true});writeFileSync(join(assets,'wp-content/uploads/fictional.jpg'),'fictional asset');
 const html=(title,paragraph)=>`<html><div><img src="https://example.test/wp-content/uploads/fictional.jpg" alt="fictional image" width="640" height="480"><h1>${title}</h1><div class="elementor-widget-theme-post-content"><p>${paragraph} <a href="https://example.test/local/">local link</a></p><p><strong>Bold label</strong></p><h2>Section</h2><ul><li>One</li><li>Two</li></ul></div></div></html>`;
 writeFileSync(en,html('Fictional title','English text'));writeFileSync(ar,html('عنوان تجريبي','نص عربي'));
 const extract=()=>python('--en',en,'--ar',ar,'--en-path','/fictional/','--ar-path','/ar/fictional/','--origin','https://example.test','--assets',assets,'--slug','fictional','--out',manifest);
 const importDraft=()=>node('--drafts-only','--manifest',manifest,'--en',en,'--ar',ar,'--db',db);
 return {d,en,ar,assets,manifest,db,html,extract,importDraft};
}
test('fictional bilingual capture creates only unpublished drafts with provenance',t=>{
 const x=setup(t);let p=x.extract();assert.equal(p.status,0,p.stderr);p=x.importDraft();assert.equal(p.status,0,p.stderr);
 const manifest=JSON.parse(readFileSync(x.manifest,'utf8'));assert.ok(!JSON.stringify(manifest).includes(x.d));
 const store=new ContentStore(x.db);
 for(const e of manifest.locales) {
  assert.deepEqual(store.getDraft({slug:'fictional',locale:e.locale}).content,e.content);
  assert.equal(store.getPublished({slug:'fictional',locale:e.locale}),null);
  assert.equal(store.getDraft({slug:'fictional',locale:e.locale}).approval,null);
  assert.equal(store.db.prepare('SELECT capture_sha256 FROM import_provenance WHERE locale=?').get(e.locale).capture_sha256,e.source.capture_sha256);
 }
 const en=store.getDraft({slug:'fictional',locale:'en'}).content;
 assert.equal(en.blocks[0].src,'/wp-content/uploads/fictional.jpg');
 assert.equal(en.blocks[1].parts[1].href,'/local/');
 assert.equal(en.blocks[3].type,'heading');assert.equal(en.blocks[4].type,'list');
 assert.equal(store.db.prepare('SELECT count(*) n FROM approvals').get().n,0);assert.equal(store.db.prepare('SELECT count(*) n FROM publications').get().n,0);store.close();
 const bytes=readFileSync(x.db);p=x.importDraft();assert.notEqual(p.status,0);assert.deepEqual(readFileSync(x.db),bytes);
});
test('unknown markup is reported and import refused; changed capture cannot be imported',t=>{
 const x=setup(t);writeFileSync(x.en,x.html('Title','Unsafe <em>markup</em>'));
 let p=x.extract();assert.notEqual(p.status,0);assert.match(p.stderr,/Unsupported markup/);
 const m=JSON.parse(readFileSync(x.manifest,'utf8'));assert.equal(m.locales[0].unsupported.length,1);
 p=x.importDraft();assert.notEqual(p.status,0);assert.equal(existsSync(x.db),false);
 rmSync(x.manifest);writeFileSync(x.en,x.html('Title','Safe'));
 p=x.extract();assert.equal(p.status,0,p.stderr);writeFileSync(x.en,x.html('Title','Changed'));
 p=x.importDraft();assert.notEqual(p.status,0);assert.match(p.stderr,/Capture changed/);assert.equal(existsSync(x.db),false);
});
