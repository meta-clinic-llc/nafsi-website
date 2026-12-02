// Offline draft import. Requires explicit local paths; never publishes or updates an existing DB.
import { openSync, closeSync, unlinkSync, readFileSync, statSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { ContentStore } from '../cms-foundation/store.mjs';
const CAP=16*1024*1024;
function readFile(path,max=CAP) {if(!isAbsolute(path)||!statSync(path).isFile()||statSync(path).size>max)throw Error('Expected bounded absolute local file');return readFileSync(path);}
function parse(args) {
 if(args.length!==9||args[0]!=='--drafts-only')throw Error('Usage: node create-drafts.mjs --drafts-only --manifest /path/manifest.json --en /path/en.html --ar /path/ar.html --db /path/new.sqlite');
 const result={};for(let i=1;i<args.length;i+=2){const key=args[i];if(!['--manifest','--en','--ar','--db'].includes(key)||Object.hasOwn(result,key)||!isAbsolute(args[i+1]??''))throw Error('Invalid paths');result[key]=args[i+1];}return result;
}
function capture(path) {const data=readFile(path);return path.endsWith('.gz')?gunzipSync(data,{maxOutputLength:CAP}):data;}
function run() {
 const args=parse(process.argv.slice(2));const m=JSON.parse(readFile(args['--manifest'],1024*1024).toString('utf8'));
 if(m.format!==1||!Array.isArray(m.locales)||m.locales.length!==2||new Set(m.locales.map(x=>x.locale)).size!==2||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(m.slug)||m.slug.length>150)throw Error('Invalid manifest');
 for(const e of m.locales) {
  if(!['en','ar'].includes(e.locale)||!Array.isArray(e.unsupported)||e.unsupported.length||!Array.isArray(e.warnings)||!e.source||typeof e.source.page_path!=='string')throw Error('Unsupported or invalid capture');
  if(createHash('sha256').update(capture(args['--'+e.locale])).digest('hex')!==e.source.capture_sha256)throw Error('Capture changed');
  if(createHash('sha256').update(JSON.stringify(e.content)).digest('hex')!==e.content_sha256)throw Error('Draft changed');
 }
 let created=false,complete=false,store;
 try {
  const fd=openSync(args['--db'],'wx',0o600);closeSync(fd);created=true;
  store=new ContentStore(args['--db']);
  store.db.exec('CREATE TABLE import_provenance (locale TEXT PRIMARY KEY, source_path TEXT NOT NULL, capture_sha256 TEXT NOT NULL, content_sha256 TEXT NOT NULL, warnings TEXT NOT NULL)');
  store.createDocument({slug:m.slug,type:'article',medical:true});
  for(const e of m.locales) {
   store.saveDraft({slug:m.slug,locale:e.locale,editor:'snapshot-import',expectedRevision:null,content:e.content});
   store.db.prepare('INSERT INTO import_provenance(locale,source_path,capture_sha256,content_sha256,warnings) VALUES (?,?,?,?,?)').run(e.locale,e.source.page_path,e.source.capture_sha256,e.content_sha256,JSON.stringify(e.warnings));
  }
  if(store.db.prepare('SELECT count(*) n FROM approvals').get().n||store.db.prepare('SELECT count(*) n FROM publications').get().n)throw Error('Draft-only guard failed');
  complete=true;process.stdout.write('Created English and Arabic drafts only; no review or publication.\n');
 } finally { if(store)store.close(); if(created&&!complete)unlinkSync(args['--db']); }
}
try {run();}catch(error){process.stderr.write('ERROR: '+error.message+'\n');process.exitCode=1;}
