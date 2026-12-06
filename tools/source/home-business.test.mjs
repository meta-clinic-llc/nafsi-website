import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {pageModel} from './page-model.mjs';import {homeBusiness,convertBusinessLinks} from './home-business.mjs';import HomeBusinessText from '../../components/core/HomeBusinessText.mjs';
const index=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
for(const [path,locale,count,linkCount] of [['/','en',11,1],['/ar/الرئيسية/','ar',14,2]])test(`extracts ${locale} business copy and links with exact source DOM`,async()=>{
 const html=await readFile(`source/wordpress/${index[path].desktop.file}`,'utf8'),{body}=pageModel(html),result=homeBusiness(body,locale).copy;
 assert.equal(Object.keys(result.widgets).length,count);assert.equal(Object.keys(result.links).length,linkCount);
 assert.ok(Object.values(result.links).every(link=>link==='https://business.nafsihealth.com/'));
 const widget=structuredClone(Object.values(result.widgets)[0]);widget.text='Changed editorial text';assert.match(renderToStaticMarkup(React.createElement(HomeBusinessText,{widget})),/Changed editorial text/);
});
test('business conversion fails closed when section or CTA is unexpected',()=>{assert.throws(()=>homeBusiness({childNodes:[]},'en'),/Unexpected/);assert.throws(()=>convertBusinessLinks('no link','en',{e9b62b7:'https://business.nafsihealth.com/'}),/Unexpected/)});
