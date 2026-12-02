import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseBlockFields,renderBlockFields} from './blocks-ui.mjs';
const fields=['type','text','linkText','linkHref','after','src','alt','width','height','caption'];
function form(rows) {
  const result={block_count:String(rows.length)};
  rows.forEach((r,i)=>fields.forEach(k=>result[`block_${i}_${k}`]=r[k]??''));return result;
}
test('parses bounded bilingual structured blocks and local images without HTML',()=>{
  const input=form([
    {type:'heading2',text:'عنوان القسم'},
    {type:'paragraph',text:'اقرأ ',linkText:'مصدر',linkHref:'https://example.com/?a=1&b=2',after:' الآن'},
    {type:'list',text:'أولاً\nثانياً'},
    {type:'image',src:'/wp-content/uploads/demo.png',alt:'وصف الصورة',width:'640',height:'480',caption:'تعليق'},
    {type:'paragraph',text:'Plain <script>alert(1)</script>'},{}
  ]);
  assert.deepEqual(parseBlockFields(input),[
    {type:'heading',level:2,text:'عنوان القسم'},
    {type:'paragraph',parts:['اقرأ ',{type:'link',text:'مصدر',href:'https://example.com/?a=1&b=2'},' الآن']},
    {type:'list',items:['أولاً','ثانياً']},
    {type:'image',src:'/wp-content/uploads/demo.png',alt:'وصف الصورة',width:640,height:480,caption:'تعليق'},
    {type:'paragraph',text:'Plain <script>alert(1)</script>'}
  ]);
});
test('rejects dangerous links, unsafe images, missing, surplus and oversized fields',()=>{
  for(const href of ['javascript:alert(1)','http://example.com/','//evil.example','/%2f%2fevil','/\\\\evil','https://user:pass@example.com','/broken%xx']) assert.throws(()=>parseBlockFields(form([{type:'paragraph',text:'x',linkText:'link',linkHref:href}])));
  for(const src of ['https://evil.example/i','//evil.example','/%5cevil']) assert.throws(()=>parseBlockFields(form([{type:'image',src,alt:'x',width:'100',height:'100'}])));
  assert.throws(()=>parseBlockFields(form([{type:'image',src:'/x',alt:'x',width:'0',height:'100'}])));
  assert.throws(()=>parseBlockFields({...form([{type:'paragraph',text:'hi'}]),unexpected:'evil'}));
  const missing=form([{type:'paragraph',text:'hi'}]);delete missing.block_0_after;assert.throws(()=>parseBlockFields(missing));
  assert.throws(()=>parseBlockFields(form([{type:'paragraph',text:'x'.repeat(12001)}])));
  assert.throws(()=>parseBlockFields(form([{type:'heading2',text:'hi',src:'/unused'}])));
});
test('rendered editor escapes content and rejects unsupported data rather than dropping it',()=>{
  const blocks=[{type:'heading',level:2,text:'<img src=x onerror=1>'},{type:'paragraph',parts:['A <tag> ',{type:'link',text:'quote "',href:'/articles/'},' & end']},{type:'image',src:'/test.png',alt:'" onerror="x',width:20,height:10}];
  const ar=renderBlockFields(blocks,'ar'),en=renderBlockFields(blocks,'en');
  assert.match(ar,/lang="ar" dir="rtl"/);assert.match(en,/lang="en" dir="ltr"/);
  assert.ok(ar.includes('&lt;img src=x onerror=1&gt;'));
  assert.ok(ar.includes('&quot; onerror=&quot;x'));
  assert.ok(!ar.includes('<img src=x onerror=1>'));
  assert.ok(!ar.includes('<script'));
  assert.match(ar,/name="block_count" value="4"/);
  assert.throws(()=>renderBlockFields([{type:'paragraph',parts:[{type:'strong',text:'emphasis'}]}],'en'),/Unsupported/);
  assert.throws(()=>renderBlockFields([{type:'paragraph',parts:[{type:'link',text:'one',href:'/a'},{type:'link',text:'two',href:'/b'}]}],'en'),/Unsupported/);
  assert.throws(()=>renderBlockFields([{type:'list',items:['line\nbreak']}],'en'),/Unsupported/);
});
