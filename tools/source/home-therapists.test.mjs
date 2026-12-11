import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {pageModel} from './page-model.mjs';import {homeTherapists} from './home-therapists.mjs';import {HomeTherapistText} from '../../components/core/HomeTherapistFields.mjs';
const index=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
for(const [path,locale] of [['/','en'],['/ar/الرئيسية/','ar']])test(`extracts ${locale} homepage therapist identity fields, leaving ratings separate`,async()=>{
 const raw=await readFile(`source/wordpress/${index[path].desktop.file}`,'utf8'),{body}=pageModel(raw),result=homeTherapists(body,locale);
 assert.equal(result.copy.length,8);assert.equal(result.fields.size,48);assert.equal(new Set(result.copy.map(c=>c.id)).size,8);
 assert.ok(result.copy.every(c=>c.name.text&&c.title.text&&c.portrait.src&&!Object.hasOwn(c,'rating')));
 const field=structuredClone(result.copy[0].name);field.text='Updated name';assert.match(renderToStaticMarkup(React.createElement(HomeTherapistText,{field})),/Updated name/);
});
test('fails closed for unknown locale or missing cards',()=>{assert.throws(()=>homeTherapists({childNodes:[]},'fr'),/Unsupported/);assert.throws(()=>homeTherapists({childNodes:[]},'en'),/Unexpected/)});
