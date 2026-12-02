import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ContentStore } from '../cms-foundation/store.mjs';
import { toPublishedArticle } from './published-adapter.mjs';
import Article from './Article.mjs';
const dir = await mkdtemp(join(tmpdir(), 'nafsi-cms-render-'));
const store = new ContentStore(join(dir, 'cms.sqlite'));
try {
  store.createDocument({slug:'example',type:'article',medical:false});
  for (const [locale,title,paragraph] of [ ['en','A test article','Sample text <b>not markup</b>.'], ['ar','مقال تجريبي','نص تجريبي <b>ليس ترميزاً</b>.'] ]) {
    store.saveDraft({slug:'example',locale,editor:'editor',expectedRevision:null,content:{title,summary:'',blocks:[{type:'heading',level:2,text:'Section'},{type:'heading',level:3,text:'Subsection'},{type:'paragraph',text:paragraph},{type:'list',items:['one','two']} ]}});
    assert.equal(store.getPublished({slug:'example',locale}), null);
    store.approve({slug:'example',locale,revision:1,reviewer:'reviewer'});
    store.publish({slug:'example',locale,revision:1,publisher:'publisher'});
    const published=store.getPublished({slug:'example',locale});
    const article=toPublishedArticle(published);
    const markup=renderToStaticMarkup(React.createElement(Article,{article}));
    assert.ok(markup.includes(title));
    assert.ok(markup.includes('&lt;b&gt;'));
    assert.ok(!markup.includes('<b>'));
    assert.ok(markup.includes('<h2>Section</h2>'));
    assert.ok(markup.includes('<h3>Subsection</h3>'));
    assert.ok(markup.includes('<li>one</li>'));
    assert.ok(!markup.includes('nafsi-article__hero'));
    assert.ok(markup.includes(`dir="${locale === 'ar' ? 'rtl' : 'ltr'}"`));
    const next=store.saveDraft({slug:'example',locale,editor:'editor',expectedRevision:1,content:{title:'UNPUBLISHED',summary:'',blocks:[{type:'paragraph',text:'Private draft'}]}});
    assert.equal(next.revision, 2);
    assert.equal(store.getPublished({slug:'example',locale}).content.title,title);
    assert.throws(() => toPublishedArticle(store.getDraft({slug:'example',locale})), /Expected published/);
  }
  console.log('PASS: bilingual draft → review → publication → store read → escaped React SSR; drafts remain private');
} finally { store.close(); await rm(dir,{recursive:true,force:true}); }

const richDir = await mkdtemp(join(tmpdir(), 'nafsi-cms-rich-'));
const richStore = new ContentStore(join(richDir, 'cms.sqlite'));
try {
  richStore.createDocument({slug:'rich-example',type:'article',medical:true});
  richStore.saveDraft({slug:'rich-example',locale:'en',editor:'editor',expectedRevision:null,content:{
    title:'A <safe> title',summary:'',hero:{src:'/wp-content/uploads/hero.png',alt:'Hero <safe>',width:1000,height:800},metadata:{author:'Author <A>',reviewer:'Reviewer <R>',seoDescription:'Accurate description'},
    blocks:[{type:'paragraph',parts:['Literal <script>',{type:'link',text:'Click <here>',href:'https://example.com/?a=1&b=2'},{type:'strong',text:'<bold>'}]},
      {type:'image',src:'/wp-content/uploads/test.png',alt:'Alt <safe>',width:800,height:600,caption:'Caption <safe>'}]
  }});
  richStore.approve({slug:'rich-example',locale:'en',revision:1,reviewer:'independent'});
  richStore.publish({slug:'rich-example',locale:'en',revision:1,publisher:'publisher'});
  const article=toPublishedArticle(richStore.getPublished({slug:'rich-example',locale:'en'}));
  assert.equal(article.description,'Accurate description');
  const html=renderToStaticMarkup(React.createElement(Article,{article}));
  assert.ok(html.includes('class="nafsi-article__hero"'));
  assert.ok(html.includes('alt="Hero &lt;safe&gt;"'));
  assert.ok(html.indexOf('class="nafsi-article__hero"') < html.indexOf('<h1>'));
  assert.ok(html.includes('Author &lt;A&gt;'));
  assert.ok(!Object.hasOwn(article,'reviewer'));
  assert.ok(!html.includes('Reviewer &lt;R&gt;'));
  assert.ok(!html.includes('Reviewed by'));
  const spoofed=renderToStaticMarkup(React.createElement(Article,{article:{...article,reviewer:'Spoofed Reviewer'}}));
  assert.ok(!spoofed.includes('Spoofed Reviewer'));
  assert.ok(!spoofed.includes('Reviewed by'));
  assert.ok(html.includes('Literal &lt;script&gt;'));
  assert.ok(html.includes('Click &lt;here&gt;'));
  assert.ok(html.includes('href="https://example.com/?a=1&amp;b=2"'));
  assert.ok(html.includes('<strong>&lt;bold&gt;</strong>'));
  assert.ok(html.includes('src="/wp-content/uploads/test.png"'));
  assert.ok(html.includes('alt="Alt &lt;safe&gt;"'));
  assert.ok(!html.includes('<script>'));
  console.log('PASS: rich published content, metadata and safe links render escaped');
} finally { richStore.close(); await rm(richDir,{recursive:true,force:true}); }
