import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { applyFooterCopy, restoreFooterCopy } from '../source/footer-copy.mjs';

test('all 20 footers preserve their original source outside shared labels', async () => {
  const path = new URL('../../components/site/', import.meta.url);
  const digests=JSON.parse(await readFile(new URL('./footer-copy-digests.json',import.meta.url)));
  const files=(await readdir(path)).filter(f=>/^Footer(?:317|2310)(?:V\d+)?\.jsx$/.test(f)).sort();
  assert.equal(files.length,20);
  assert.deepEqual(files,Object.keys(digests).sort());
  for(const file of files){
    const normalized=await readFile(new URL(file,path),'utf8');
    const original=restoreFooterCopy(file.slice(0,-4),normalized);
    assert.equal(createHash('sha256').update(original).digest('hex'),digests[file],file);
    assert.equal(applyFooterCopy(file.slice(0,-4),original),normalized,file);
  }
});

test('unexpected generated footer fails closed', () => {
  assert.throws(() => applyFooterCopy('Footer317','missing'), /Unexpected/);
  assert.throws(() => applyFooterCopy('FooterUnknown',''), /Unknown footer/);
  assert.throws(() => restoreFooterCopy('Footer317','missing'), /Missing emergency import/);
});
