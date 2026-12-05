import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { parse, parseFragment } from 'parse5';
import HomeHeroHeadline from '../../components/core/HomeHeroHeadline.mjs';
import { convertHomeHeadline, restoreHomeHeadline } from '../source/home-headline.mjs';

function allById(node, id) {
 const found=[];
 function walk(n){if(n.attrs?.some(a=>a.name==='id'&&a.value===id))found.push(n);for(const c of n.childNodes??[])walk(c)}
 walk(node); return found;
}
function canonical(node){if(node.nodeName==='#text')return {text:node.value};return {tag:node.tagName,attrs:Object.fromEntries((node.attrs??[]).map(a=>[a.name,a.value]).sort(([a],[b])=>a.localeCompare(b))),children:(node.childNodes??[]).map(canonical)}}

test('four responsive headlines preserve the saved WordPress DOM and text',async()=>{
 const index=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
 for(const [locale,path] of [['en','/'],['ar','/ar/الرئيسية/']]){
  const saved=parse(await readFile(`source/wordpress/${index[path].desktop.file}`,'utf8'));
  for(const mobile of [false,true]){
   const fragment=parseFragment(renderToStaticMarkup(createElement(HomeHeroHeadline,{locale,mobile})));
   const actual=fragment.childNodes[0];
   const id=locale==='en'?'blurText':mobile?'blurText-ar2':'blurText-ar';
   const matches=allById(saved,id);
   assert.deepEqual(canonical(actual),canonical(matches[locale==='en'&&mobile?1:0]),`${locale}, mobile=${mobile}`);
  }
 }
});

test('conversion preserves the rest of each page byte for byte',async()=>{
 const hashes=JSON.parse(await readFile(new URL('./home-headline-digests.json',import.meta.url)));
 for(const [file,locale] of [['ContentP11.jsx','en'],['ContentP1910.jsx','ar']]){
  const output=await readFile(new URL('../../components/content/'+file,import.meta.url),'utf8');
  const original=restoreHomeHeadline(output,locale);
  // The Arabic homepage deliberately repairs eight profile links; undo only
  // those independently tested changes when comparing the historical digest.
  const baseline = locale === 'ar' ? original.replace(/href=\{"\/ar\/المعالج\/\?id=([0-9a-f]{24})"\} className=\{"therapist-card-link"\}/g, 'href={"/المعالج/?id=$1"} className={"therapist-card-link"}') : original;
  assert.equal(createHash('sha256').update(baseline).digest('hex'),hashes[file]);
  assert.equal(convertHomeHeadline(original,locale),output);
  assert.throws(()=>convertHomeHeadline(original.replace('blur-text-reveal','changed-selector'),locale),/Changed/);
 }
});

test('unsupported locales are rejected',()=>assert.throws(()=>renderToStaticMarkup(createElement(HomeHeroHeadline,{locale:'fr'})),/Unsupported/));
