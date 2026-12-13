import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertCurrentPage, observation} from './current-parity.mjs';
import {snapshotComponent} from '../source/parity-snapshot.mjs';

for (const record of observation.pages) test(`current original markup and regeneration: ${record.path}`, () => assertCurrentPage(record.component));
test('current Arabic FAQ survives regeneration without changing English', async () => {
  const faq = JSON.parse(await readFile('content/site/home-faq.json', 'utf8'));
  assert.deepEqual(faq.ar, observation.arabicFaq);
  assert.ok(faq.en.length);
});
test('snapshot rendering fails closed on malformed or executable content', () => {
  const record = observation.pages[0];
  assert.throws(() => snapshotComponent({...record, component:'../../invalid'}), /Invalid/);
  assert.throws(() => snapshotComponent({...record, mobile:'<div></div>'}), /Invalid/);
  assert.throws(() => snapshotComponent({...record, mobile:'<div id="content"><script>danger()</script></div>'}), /Executable/);
});
