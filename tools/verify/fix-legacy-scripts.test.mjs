import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';
import { fixLegacyScripts } from '../source/fix-legacy-scripts.mjs';
const component = name => readFile(new URL(`../../components/site/${name}.jsx`, import.meta.url), 'utf8');
test('language-switching script is valid JavaScript',async()=>{
  const source=await component('BodyScriptV17');
  const encoded=source.match(/__html: ("(?:[^"\\]|\\.)*")/)[1];
  assert.doesNotThrow(()=>new Script(JSON.parse(encoded)));
});
test('WordPress hooks and i18n load before their inline locale settings',async()=>{
  for(const name of ['WpHooks','WpI18n']) {
    const source=await component(name);
    assert.doesNotMatch(source,/\bdefer\b/);
    assert.equal(fixLegacyScripts('<script defer />',name),'<script />');
  }
});
