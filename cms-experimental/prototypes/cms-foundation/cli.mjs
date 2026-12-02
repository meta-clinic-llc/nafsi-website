#!/usr/bin/env node
import { readFileSync, statSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { ContentStore } from './store.mjs';

const usage = `Offline CMS foundation CLI (local prototype only)
Usage: node cli.mjs --db /absolute/path/content.sqlite COMMAND OPTIONS
Commands:
  create         --slug VALUE --type article|service|page --medical true|false
  draft          --slug VALUE --locale en|ar --editor ACTOR --expected none|NUMBER --file /absolute/content.json
  approve        --slug VALUE --locale en|ar --revision NUMBER --reviewer ACTOR
  publish        --slug VALUE --locale en|ar --revision NUMBER --publisher ACTOR
  show-draft     --slug VALUE --locale en|ar
  show-published --slug VALUE --locale en|ar
Actor identifiers are untrusted; this is not authentication. Never expose this tool to public users.`;
const schemas = {
  create: ['slug','type','medical'],
  draft: ['slug','locale','editor','expected','file'],
  approve: ['slug','locale','revision','reviewer'],
  publish: ['slug','locale','revision','publisher'],
  'show-draft': ['slug','locale'],
  'show-published': ['slug','locale'],
};
function invalid(message) { throw Object.assign(new Error(message), { code:'INVALID' }); }
function parse(args) {
  if (args.length === 1 && args[0] === '--help') return { help:true };
  if (args.length < 3 || args[0] !== '--db' || !isAbsolute(args[1]) || args[1].includes('\0')) invalid('An explicit absolute local --db path is required');
  const [ , db, command, ...rest ] = args;
  if (!Object.hasOwn(schemas,command)) invalid('Unknown command');
  const opts = Object.create(null);
  for (let i=0;i<rest.length;i+=2) {
    const key = rest[i];
    if (!key?.startsWith('--') || i+1>=rest.length || rest[i+1].startsWith('--')) invalid('Expected option/value pairs');
    const name=key.slice(2);
    if (!schemas[command].includes(name) || Object.hasOwn(opts,name)) invalid(`Unexpected or duplicate option: ${key}`);
    opts[name]=rest[i+1];
  }
  if (schemas[command].some(key=>!Object.hasOwn(opts,key))) invalid('Missing required option');
  return { db,command,opts };
}
function revision(value, allowNone=false) {
  if (allowNone && value==='none') return null;
  if (!/^[1-9][0-9]*$/.test(value)) invalid('Revision must be a positive integer');
  const result=Number(value);
  if (!Number.isSafeInteger(result)) invalid('Revision must be a positive integer');
  return result;
}
function contentFile(path) {
  if (!isAbsolute(path) || path.includes('\0')) invalid('Content file must have an absolute local path');
  const stat=statSync(path);
  if (!stat.isFile() || stat.size>300*1024) invalid('Content file must be a regular JSON file of at most 300 KiB');
  const bytes=readFileSync(path);
  if (bytes.length>300*1024) invalid('Content file is too large');
  try { return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)); }
  catch { invalid('Content file must be valid UTF-8 JSON'); }
}
function main() {
  const parsed=parse(process.argv.slice(2));
  if (parsed.help) { process.stdout.write(usage+'\n'); return; }
  const {db,command,opts}=parsed;
  // Validate file and simple CLI-only parameters before opening/creating a database.
  const content=command==='draft' ? contentFile(opts.file) : null;
  if (command==='create' && !['true','false'].includes(opts.medical)) invalid('Medical must be true or false');
  const expected=command==='draft' ? revision(opts.expected,true) : null;
  const rev=['approve','publish'].includes(command) ? revision(opts.revision) : null;
  process.stderr.write('OFFLINE PROTOTYPE: Actor IDs are untrusted. Do not expose this tool to public users.\n');
  const store=new ContentStore(db);
  try {
    let result;
    switch (command) {
      case 'create': result=store.createDocument({slug:opts.slug,type:opts.type,medical:opts.medical==='true'}); break;
      case 'draft': result=store.saveDraft({slug:opts.slug,locale:opts.locale,editor:opts.editor,expectedRevision:expected,content}); break;
      case 'approve': result=store.approve({slug:opts.slug,locale:opts.locale,revision:rev,reviewer:opts.reviewer}); break;
      case 'publish': result=store.publish({slug:opts.slug,locale:opts.locale,revision:rev,publisher:opts.publisher}); break;
      case 'show-draft': result=store.getDraft({slug:opts.slug,locale:opts.locale}); break;
      case 'show-published': result=store.getPublished({slug:opts.slug,locale:opts.locale}); break;
    }
    process.stdout.write(JSON.stringify(result,null,2)+'\n');
  } finally { store.close(); }
}
try { main(); }
catch(error) { process.stderr.write(`${error.code ?? 'ERROR'}: ${error.message}\n`); process.exitCode=1; }
