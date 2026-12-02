import { open, unlink } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { ContentStore } from '../cms-foundation/store.mjs';
const filename=process.argv[2];
if (!filename || !isAbsolute(filename)) throw new Error('Supply an absolute new database path; existing files are not overwritten');
const handle=await open(filename, 'wx', 0o600); await handle.close();
let store;
try {
  store=new ContentStore(filename);
  store.createDocument({slug:'example',type:'article',medical:false});
  for (const [locale,title,summary,heading,paragraph] of [
    ['en','Example article','A fictional example for testing.','Example section','This is fictional test content.'],
    ['ar','مقال تجريبي','مثال خيالي للاختبار.','قسم تجريبي','هذا محتوى خيالي للاختبار.'],
  ]) {
    store.saveDraft({slug:'example',locale,editor:'editor',expectedRevision:null,content:{title,summary,metadata:{seoDescription:summary},blocks:[{type:'heading',level:2,text:heading},{type:'paragraph',text:paragraph}]}});
    store.approve({slug:'example',locale,revision:1,reviewer:'reviewer'});
    store.publish({slug:'example',locale,revision:1,publisher:'publisher'});
  }
  console.log('Created isolated fictional sample database:', filename);
} catch (e) { if(store) store.close(); await unlink(filename).catch(()=>{}); throw e; }
store.close();
