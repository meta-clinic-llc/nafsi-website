import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const cli=fileURLToPath(new URL('./cli.mjs',import.meta.url));
function setup(t) {
  const dir=mkdtempSync(join(tmpdir(),'nafsi-cms-cli-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const db=join(dir,'cms.sqlite');
  const file=join(dir,'draft.json');
  writeFileSync(file,JSON.stringify({title:'English',summary:'',blocks:[{type:'paragraph',text:'Content'}]}));
  const run=(...args)=>spawnSync(process.execPath,[cli,'--db',db,...args],{encoding:'utf8'});
  const success=(...args)=>{const p=run(...args);assert.equal(p.status,0,p.stderr);assert.match(p.stderr,/OFFLINE PROTOTYPE/);return JSON.parse(p.stdout);};
  return {db,file,run,success};
}

test('CLI runs persisted review workflow in separate processes and blocks unapproved publication',t=>{
  const {db,file,run,success}=setup(t);
  success('create','--slug','guide','--type','article','--medical','true');
  assert.equal(success('draft','--slug','guide','--locale','en','--editor','author','--expected','none','--file',file).revision,1);
  let denied=run('publish','--slug','guide','--locale','en','--revision','1','--publisher','publisher');
  assert.equal(denied.status,1);assert.match(denied.stderr,/FORBIDDEN/);
  denied=run('approve','--slug','guide','--locale','en','--revision','1','--reviewer','author');
  assert.equal(denied.status,1);assert.match(denied.stderr,/FORBIDDEN/);
  assert.equal(success('show-published','--slug','guide','--locale','en'),null);
  success('approve','--slug','guide','--locale','en','--revision','1','--reviewer','reviewer');
  success('publish','--slug','guide','--locale','en','--revision','1','--publisher','publisher');
  assert.equal(success('show-published','--slug','guide','--locale','en').content.title,'English');
  assert.equal(success('show-draft','--slug','guide','--locale','en').approval.reviewer,'reviewer');
  assert.ok(existsSync(db));
  assert.equal(success('show-published','--slug','guide','--locale','ar'),null);
});

test('CLI rejects malformed options and invalid content before creating database',t=>{
  const {db,file,run}=setup(t);
  let p=run('create','--slug','test','--slug','other','--type','article','--medical','true');
  assert.equal(p.status,1);assert.match(p.stderr,/duplicate/);assert.equal(existsSync(db),false);
  writeFileSync(file,Buffer.from([0xff,0xfe]));
  p=run('draft','--slug','test','--locale','en','--editor','a','--expected','none','--file',file);
  assert.equal(p.status,1);assert.match(p.stderr,/UTF-8 JSON/);assert.equal(existsSync(db),false);
  p=spawnSync(process.execPath,[cli,'--db',':memory:','show-published','--slug','test','--locale','en'],{encoding:'utf8'});
  assert.equal(p.status,1);assert.match(p.stderr,/absolute local/);
});
