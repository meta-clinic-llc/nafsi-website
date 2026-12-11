import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {pageModel} from './page-model.mjs';import {homeSectionCopy} from './home-section-copy.mjs';import HomeSectionCopy from '../../components/core/HomeSectionCopy.mjs';
const index=JSON.parse(await readFile('source/wordpress/index.json','utf8'));
for(const [path,locale] of [['/','en'],['/ar/الرئيسية/','ar']])test(`extracts and checks ${locale} news, article and FAQ copy`,async()=>{
 const raw=await readFile(`source/wordpress/${index[path].desktop.file}`,'utf8'),{body}=pageModel(raw),copy=homeSectionCopy(body,locale).copy;
 assert.equal(Object.keys(copy).length,12);const widget=structuredClone(copy.d3c9751);widget.text='Edited heading';assert.match(renderToStaticMarkup(React.createElement(HomeSectionCopy,{widget})),/Edited heading/);
});
test('rejects missing section or invalid locale',()=>{assert.throws(()=>homeSectionCopy({childNodes:[]},'fr'),/Unsupported/);assert.throws(()=>homeSectionCopy({childNodes:[]},'en'),/Unexpected/)});
