import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ContentStore } from '../cms-foundation/store.mjs';
import { readPublished, PublishedStoreUnavailableError } from './lib/read-published.mjs';

test('missing and draft content return null while unavailable/corrupt stores fail closed', t => {
 const dir=mkdtempSync(join(tmpdir(),'nafsi-read-test-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const original=process.env.CMS_PREVIEW_DB;t.after(()=>{if(original===undefined)delete process.env.CMS_PREVIEW_DB;else process.env.CMS_PREVIEW_DB=original;});
 delete process.env.CMS_PREVIEW_DB;
 assert.throws(()=>readPublished('en','example'),PublishedStoreUnavailableError);
 assert.equal(readPublished('invalid','example'),null);
 process.env.CMS_PREVIEW_DB=join(dir,'missing.sqlite');
 assert.throws(()=>readPublished('en','example'),PublishedStoreUnavailableError);
 const bad=join(dir,'corrupt.sqlite');writeFileSync(bad,'not a sqlite database');process.env.CMS_PREVIEW_DB=bad;
 assert.throws(()=>readPublished('en','example'),PublishedStoreUnavailableError);
 const path=join(dir,'cms.sqlite');const db=new ContentStore(path);t.after(()=>db.close());process.env.CMS_PREVIEW_DB=path;
 assert.equal(readPublished('en','missing'),null);
 db.createDocument({slug:'example',type:'article',medical:true});
 db.saveDraft({slug:'example',locale:'en',editor:'author',expectedRevision:null,content:{title:'Title',summary:'',blocks:[]}});
 assert.equal(readPublished('en','example'),null);
 db.approve({slug:'example',locale:'en',revision:1,reviewer:'reviewer'});
 db.publish({slug:'example',locale:'en',revision:1,publisher:'publisher'});
 assert.equal(readPublished('en','example').content.title,'Title');
 db.unpublish({slug:'example',locale:'en',publisher:'publisher'});
 assert.equal(readPublished('en','example'),null);
});
