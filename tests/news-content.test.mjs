import { test } from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseFragment} from 'parse5';
import NewsContent from '../components/core/NewsContent.mjs';
import {newsContent} from '../tools/source/news-content.mjs';
const originals = JSON.parse(readFileSync(new URL('./fixtures/news-original.json', import.meta.url)));
function normalized(node) {
 if(node.nodeName==='#text') return node.value.trim()? {text: node.value}:null;
 if(node.tagName==='script') return null;
 const out={};if(node.tagName){out.tag=node.tagName;out.attrs=Object.fromEntries(node.attrs.map(a=>[a.name,a.value]).sort(([a],[b])=>a.localeCompare(b)))}
 const children=(node.childNodes||[]).map(normalized).filter(Boolean); if(children.length)out.children=children;
 return out;
}
for(const file of Object.keys(originals))test(`news content ${file}`,()=>{
 const raw=originals[file];const converted=JSON.parse(readFileSync('content/site/pages/'+file));
 const expected=normalized(parseFragment(raw.html));
 const rendered=normalized(parseFragment(renderToStaticMarkup(createElement(NewsContent,{content:converted.data.newsContent,locale:raw.locale}))));
 assert.deepEqual(rendered,expected);
 assert.deepEqual(newsContent(raw.html,raw.locale),converted.data.newsContent);
});
test('conversion rejects unexpected widgets',()=>{ const p=originals['P939.json'];assert.throws(()=>newsContent(p.html.replace('image.default','video.default'),'en')); });
test('render rejects injected image attributes and unsafe image URLs',()=>{
 const raw=originals['P939.json']; const data=newsContent(raw.html,raw.locale);
 const injected=structuredClone(data);injected.image.attrs.onError='alert(1)';
 assert.throws(()=>renderToStaticMarkup(createElement(NewsContent,{content:injected,locale:'en'})),/Invalid news media attribute/);
 const url=structuredClone(data);url.image.attrs.src='https://attacker.invalid/image';
 assert.throws(()=>renderToStaticMarkup(createElement(NewsContent,{content:url,locale:'en'})),/Invalid news media path/);
});
