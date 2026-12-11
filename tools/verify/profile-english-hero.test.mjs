import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { parseFragment } from 'parse5';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import TherapistHero from '../../components/therapists/TherapistHero.mjs';
import { profileEnglishHero, migrateEnglishProfileHeroTemplate } from '../source/profile-english-hero.mjs';

export function normalize(node) {
  if (node.nodeName === '#comment') return null;
  if (node.nodeName === '#text') return {text:node.value};
  const children=[];
  for (const child of node.childNodes || []) {
    const value=normalize(child); if (!value) continue;
    const last=children.at(-1);
    if (Object.hasOwn(value,'text') && last && Object.hasOwn(last,'text')) last.text += value.text;
    else children.push(value);
  }
  return {tag:node.tagName,attrs:Object.fromEntries((node.attrs||[]).sort((a,b)=>a.name.localeCompare(b.name)).map(a=>[a.name,a.value])),children};
}
export const digest = html => createHash('sha256').update(JSON.stringify(normalize(parseFragment(html)))).digest('hex');
test('English profile heroes preserve captured desktop and mobile markup and text', async () => {
  const expected = JSON.parse(await readFile('tools/verify/profile-english-hero-digests.json','utf8'));
  const routes = JSON.parse(await readFile('content/site/routes.json','utf8')); const actual={};
  for (const key of new Set(Object.values(routes))) {
    const page=JSON.parse(await readFile(`content/site/pages/${key}.json`,'utf8'));
    if(page.template!=='WpPage1437') continue;
    for (const field of ['heroDesktop','heroMobile']) {
      actual[`${key}:${field}`]=digest(renderToStaticMarkup(createElement(TherapistHero,{sections:page.data[field]})));
    }
  }
  assert.equal(Object.keys(actual).length,52); assert.deepEqual(actual,expected);
});
test('hero importer rejects unsafe or unexpected markup', () => {
  assert.throws(()=>profileEnglishHero('<script>alert(1)</script>'));
  assert.throws(()=>profileEnglishHero('<div data-id="bbdda5c" onclick="alert(1)"></div>'));
  assert.throws(()=>profileEnglishHero('<div data-id="unknown"></div>'));
});
test('hero template migration fails closed on missing slot', () => {
  assert.throws(()=>migrateEnglishProfileHeroTemplate('WpPage1437','<div/>'));
  assert.equal(migrateEnglishProfileHeroTemplate('Other','<div/>'),'<div/>');
});
