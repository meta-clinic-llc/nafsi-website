import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ContentStore } from './store.mjs';

const sample = (title = 'Title') => ({ title, summary: '', blocks: [{ type: 'heading', level: 2, text: 'Heading' }, { type: 'paragraph', text: 'Plain text' }, { type: 'list', items: ['One', 'Two'] }] });
const err = code => error => error?.code === code;
function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'nafsi-cms-test-'));
  const path = join(dir, 'content.sqlite');
  const store = new ContentStore(path);
  t.after(() => { store.close(); rmSync(dir, { recursive: true, force: true }); });
  return { store, path };
}

test('medical edits require independent approval of the latest exact revision; published versions stay stable during edits', t => {
  const { store } = setup(t);
  store.createDocument({ slug:'anxiety', type:'service', medical:true });
  const save = (content, expectedRevision) => store.saveDraft({slug:'anxiety', locale:'en', editor:'editor-1', content, expectedRevision});
  assert.equal(save(sample('Original'), null).revision, 1);
  assert.equal(store.getPublished({slug:'anxiety',locale:'en'}), null);
  assert.throws(() => store.publish({slug:'anxiety',locale:'en',revision:1,publisher:'publisher'}), err('FORBIDDEN'));
  assert.throws(() => store.approve({slug:'anxiety',locale:'en',revision:1,reviewer:'editor-1'}), err('FORBIDDEN'));
  store.approve({slug:'anxiety',locale:'en',revision:1,reviewer:'reviewer-1'});
  store.publish({slug:'anxiety',locale:'en',revision:1,publisher:'publisher'});
  assert.equal(store.getPublished({slug:'anxiety',locale:'en'}).content.title, 'Original');
  save(sample('Updated'), 1);
  assert.equal(store.getPublished({slug:'anxiety',locale:'en'}).content.title, 'Original');
  assert.throws(() => store.publish({slug:'anxiety',locale:'en',revision:2,publisher:'publisher'}), err('FORBIDDEN'));
  assert.throws(() => store.approve({slug:'anxiety',locale:'en',revision:1,reviewer:'reviewer-2'}), err('CONFLICT'));
  store.approve({slug:'anxiety',locale:'en',revision:2,reviewer:'reviewer-2'});
  store.publish({slug:'anxiety',locale:'en',revision:2,publisher:'publisher'});
  assert.equal(store.getPublished({slug:'anxiety',locale:'en'}).content.title, 'Updated');
});

test('Arabic and English have independent revision, approval and publication state', t => {
  const { store } = setup(t);
  store.createDocument({ slug:'example', type:'article', medical:true });
  store.saveDraft({slug:'example',locale:'en',editor:'one',content:sample('English'),expectedRevision:null});
  store.saveDraft({slug:'example',locale:'ar',editor:'two',content:sample('العربية'),expectedRevision:null});
  store.approve({slug:'example',locale:'en',revision:1,reviewer:'two'});
  store.publish({slug:'example',locale:'en',revision:1,publisher:'three'});
  assert.equal(store.getPublished({slug:'example',locale:'ar'}), null);
  assert.throws(() => store.publish({slug:'example',locale:'ar',revision:1,publisher:'three'}), err('FORBIDDEN'));
  store.approve({slug:'example',locale:'ar',revision:1,reviewer:'one'});
  store.publish({slug:'example',locale:'ar',revision:1,publisher:'three'});
  assert.equal(store.getPublished({slug:'example',locale:'ar'}).content.title, 'العربية');
});

test('separate database connections reject stale edits and persistence survives reopen', t => {
  const { store, path } = setup(t);
  const other = new ContentStore(path);
  t.after(() => other.close());
  store.createDocument({slug:'news',type:'article',medical:false});
  store.saveDraft({slug:'news',locale:'en',editor:'a',content:sample('First'),expectedRevision:null});
  assert.throws(() => other.saveDraft({slug:'news',locale:'en',editor:'b',content:sample('Overwritten'),expectedRevision:null}), err('CONFLICT'));
  other.saveDraft({slug:'news',locale:'en',editor:'b',content:sample('Second'),expectedRevision:1});
  assert.throws(() => store.publish({slug:'news',locale:'en',revision:1,publisher:'c'}), err('CONFLICT'));
  store.publish({slug:'news',locale:'en',revision:2,publisher:'c'});
  const reopened = new ContentStore(path);
  assert.equal(reopened.getPublished({slug:'news',locale:'en'}).content.title,'Second');
  reopened.close();
});

test('rejects invalid and oversized documents and executable block formats', t => {
  const { store } = setup(t);
  assert.throws(() => store.createDocument({slug:'../admin',type:'article',medical:false}), err('INVALID'));
  store.createDocument({slug:'safe',type:'article',medical:false});
  const save = content => store.saveDraft({slug:'safe',locale:'en',editor:'editor',content,expectedRevision:null});
  assert.throws(() => save({title:'T',summary:'',blocks:[{type:'html',html:'<script>alert(1)</script>'}]}), err('INVALID'));
  assert.throws(() => save({title:'T',summary:'',blocks:[{type:'paragraph',text:'x',html:'<script>'}]}), err('INVALID'));
  assert.throws(() => save({title:'T',summary:'',blocks:[{type:'paragraph',text:'x'.repeat(12001)}]}), err('INVALID'));
  assert.throws(() => save({title:'T',summary:'',blocks:[], unexpected:true}), err('INVALID'));
  assert.throws(() => store.saveDraft({slug:'safe',locale:'fr',editor:'editor',content:sample(),expectedRevision:null}), err('INVALID'));
  assert.equal(store.getDraft({slug:'safe',locale:'en'}),null);
});

test('concurrent writers on separate processes cannot overwrite each other', async t => {
  const { store, path } = setup(t);
  store.createDocument({slug:'racing',type:'article',medical:false});
  store.saveDraft({slug:'racing',locale:'en',editor:'start',content:sample(),expectedRevision:null});
  const { spawn } = await import('node:child_process');
  const moduleUrl = new URL('./store.mjs',import.meta.url).href;
  const worker = `import {ContentStore} from ${JSON.stringify(moduleUrl)};
    const s = new ContentStore(process.argv[1]);
    try { s.saveDraft({slug:'racing',locale:'en',editor:process.argv[2],content:{title:process.argv[2],summary:'',blocks:[]},expectedRevision:1}); console.log('OK'); }
    catch(e) { console.log(e.code); } finally { s.close(); }`;
  function launch(name) { return new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,['--input-type=module','-e',worker,path,name]); let out='',err='';
    child.stdout.on('data',s=>out+=s);child.stderr.on('data',s=>err+=s);
    child.on('error',reject);child.on('exit',code=>code===0?resolve(out.trim()):reject(new Error(err)));
  }); }
  const results=await Promise.all([launch('one'),launch('two')]);
  assert.deepEqual(results.sort(),['CONFLICT','OK']);
  assert.equal(store.getDraft({slug:'racing',locale:'en'}).revision,2);
});

test('approval remains bound to one revision and locale, failed publications leave no events', t => {
  const {store}=setup(t);
  store.createDocument({slug:'health',type:'service',medical:true});
  for(const locale of ['en','ar']) store.saveDraft({slug:'health',locale,editor:'same',content:sample(locale),expectedRevision:null});
  store.approve({slug:'health',locale:'en',revision:1,reviewer:'independent'});
  assert.throws(()=>store.publish({slug:'health',locale:'ar',revision:1,publisher:'p'}),err('FORBIDDEN'));
  store.saveDraft({slug:'health',locale:'en',editor:'same',content:sample('new'),expectedRevision:1});
  assert.throws(()=>store.publish({slug:'health',locale:'en',revision:2,publisher:'p'}),err('FORBIDDEN'));
  assert.equal(store.db.prepare('SELECT COUNT(*) AS count FROM publication_events').get().count,0);
  assert.equal(store.getPublished({slug:'health',locale:'en'}),null);
});

test('rich fields persist while metadata changes require new medical approval', t => {
  const {store,path}=setup(t);
  store.createDocument({slug:'rich',type:'article',medical:true});
  const content={title:'A <safe> title',summary:'',metadata:{author:'Author',reviewer:'Clinical reviewer',seoDescription:'A description'},blocks:[
    {type:'paragraph',parts:['Read ',{type:'link',text:'local',href:'/articles/'},' or ',{type:'link',text:'external',href:'https://example.com/path?q=1&x=2'},'. ',{type:'strong',text:'Important'}]},
    {type:'image',src:'/wp-content/uploads/image.png',alt:'Image <description>',width:800,height:600,caption:'Caption'}]};
  store.saveDraft({slug:'rich',locale:'en',editor:'editor',expectedRevision:null,content});
  store.approve({slug:'rich',locale:'en',revision:1,reviewer:'reviewer'});
  store.publish({slug:'rich',locale:'en',revision:1,publisher:'publisher'});
  const second=new ContentStore(path);
  assert.deepEqual(second.getPublished({slug:'rich',locale:'en'}).content,content);
  second.close();
  store.saveDraft({slug:'rich',locale:'en',editor:'editor',expectedRevision:1,content:{...content,metadata:{...content.metadata,author:'Changed'}}});
  assert.throws(()=>store.publish({slug:'rich',locale:'en',revision:2,publisher:'publisher'}),err('FORBIDDEN'));
  assert.equal(store.getPublished({slug:'rich',locale:'en'}).content.metadata.author,'Author');
});

test('unsafe link and image URLs and unexpected rich fields are rejected',t=>{
  const {store}=setup(t);
  store.createDocument({slug:'url-test',type:'article',medical:false});
  const save=blocks=>store.saveDraft({slug:'url-test',locale:'en',editor:'editor',expectedRevision:null,content:{title:'Title',summary:'',blocks}});
  for(const href of ['javascript:alert(1)','data:text/html,unsafe','http://example.com/','//evil.example/','/\\\\evil.example','/%2f%2fevil.example','/%5cevil','/foo/%2e%2e/x','https://name:pass@example.com/','https://example.com/\\nfoo','/bad%xx']) {
    assert.throws(()=>save([{type:'paragraph',parts:[{type:'link',text:'bad',href}]}]),err('INVALID'),href);
  }
  for(const src of ['https://evil.example/i.png','//evil.example/i.png','/\\\\evil.example','/%2f%2fevil.example']) {
    assert.throws(()=>save([{type:'image',src,alt:'a',width:100,height:100}]),err('INVALID'),src);
  }
  assert.throws(()=>save([{type:'image',src:'/a.png',alt:'a',width:0,height:10}]),err('INVALID'));
  assert.throws(()=>save([{type:'paragraph',parts:[{type:'link',text:'bad',href:'/ok',onClick:'evil'}]}]),err('INVALID'));
  assert.equal(store.getDraft({slug:'url-test',locale:'en'}),null);
});

test('hero is validated, persisted separately, and any change requires independent reapproval',t=>{
  const {store,path}=setup(t);
  store.createDocument({slug:'hero',type:'article',medical:true});
  const hero={src:'/wp-content/uploads/test.jpg',alt:'Alt <text>',width:640,height:480};
  const content={...sample('Hero story'),hero};
  store.saveDraft({slug:'hero',locale:'en',editor:'editor',content,expectedRevision:null});
  store.approve({slug:'hero',locale:'en',revision:1,reviewer:'reviewer'});
  store.publish({slug:'hero',locale:'en',revision:1,publisher:'publisher'});
  const reopened=new ContentStore(path);
  assert.deepEqual(reopened.getPublished({slug:'hero',locale:'en'}).content.hero,hero);reopened.close();
  store.saveDraft({slug:'hero',locale:'en',editor:'editor',content:{...content,hero:{...hero,alt:'Changed'}},expectedRevision:1});
  assert.throws(()=>store.publish({slug:'hero',locale:'en',revision:2,publisher:'publisher'}),err('FORBIDDEN'));
  assert.equal(store.getPublished({slug:'hero',locale:'en'}).content.hero.alt,'Alt <text>');
  for(const bad of [{...hero,src:'//evil.example/x'}, {...hero,src:'javascript:alert(1)'},{...hero,width:0},{...hero,height:10001},{...hero,alt:''},{...hero,onerror:'evil'}]) {
    assert.throws(()=>store.saveDraft({slug:'hero',locale:'ar',editor:'editor',content:{...sample(),hero:bad},expectedRevision:null}),err('INVALID'));
  }
  assert.equal(store.getDraft({slug:'hero',locale:'ar'}),null);
});
