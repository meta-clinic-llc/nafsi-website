// Local prototype helper: no script, no raw HTML, and no persistence of its own.
const MAX_BLOCKS=100;
const FIELDS=['type','text','linkText','linkHref','after','src','alt','width','height','caption'];
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
function error() { throw new Error('Invalid block editor fields'); }
function str(v,max,required=false) {
  if(typeof v!=='string'||v.length>max||(required&&!v.trim())||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(v)) error();
  return v;
}
function localPath(value) {
  str(value,2048,true);
  if(!value.startsWith('/')||value.startsWith('//')||/[\\\u0000-\u0020\u007f]/u.test(value)||/%(?:2f|5c|2e|0[0-9a-f]|1[0-9a-f]|20|7f)/i.test(value)||/%(?![0-9a-f]{2})/i.test(value)||/(?:^|\/)\.{1,2}(?:\/|$|[?#])/u.test(value)) error();
  let url;try {url=new URL(value,'https://local.invalid');}catch {error();}
  if(url.origin!=='https://local.invalid') error();return value;
}
function safeLink(value) {
  str(value,2048,true); if(/[\\\u0000-\u0020\u007f]/u.test(value))error();
  if(value.startsWith('/'))return localPath(value);
  let url;try{url=new URL(value);}catch{error();}
  if(url.protocol!=='https:'||url.username||url.password||!url.hostname)error();return url.href;
}
function emptyRow() {return Object.fromEntries(FIELDS.map(key=>[key,'']));}
function keysOk(x,required,optional=[]) {return required.every(k=>Object.hasOwn(x,k))&&Object.keys(x).every(k=>required.includes(k)||optional.includes(k));}
function rowFromBlock(block) {
  if(!block||typeof block!=='object'||Array.isArray(block)) error();
  const row=emptyRow();
  if(block.type==='paragraph') {
    row.type='paragraph';
    if(typeof block.text==='string') {if(!keysOk(block,['type','text']))error();row.text=block.text;}
    else if(Array.isArray(block.parts)) {
      if(!keysOk(block,['type','parts']))error();
      const p=block.parts, links=p.filter(x=>x && typeof x==='object' && x.type==='link');
      // Richer paragraphs must stay in the JSON editor: never silently discard unsupported data.
      if(links.length!==1 || !keysOk(links[0],['type','text','href']) || p.some(x=>typeof x!=='string' && x!==links[0])) throw new Error('Unsupported block: use JSON editor');
      const idx=p.indexOf(links[0]);
      row.text=p.slice(0,idx).join('');row.after=p.slice(idx+1).join('');
      row.linkText=links[0].text;row.linkHref=links[0].href;
    } else error();
  } else if(block.type==='heading'&&[2,3].includes(block.level)) {if(!keysOk(block,['type','level','text']))error();row.type=`heading${block.level}`;row.text=block.text;}
  else if(block.type==='list') {
    if(!keysOk(block,['type','items'])||!Array.isArray(block.items)||block.items.some(x=>typeof x!=='string'||/[\r\n]/.test(x))) throw new Error('Unsupported block: use JSON editor');
    row.type='list';row.text=block.items.join('\n');
  } else if(block.type==='image') {if(!keysOk(block,['type','src','alt','width','height'],['caption']))error();row.type='image';row.src=block.src;row.alt=block.alt;row.width=String(block.width);row.height=String(block.height);row.caption=block.caption??'';}
  else throw new Error('Unsupported block: use JSON editor');
  for(const key of FIELDS)if(typeof row[key]!=='string')error();
  return row;
}
function rowToBlock(row) {
  const {type,text,linkText,linkHref,after,src,alt,width,height,caption}=row;
  for(const field of FIELDS)str(row[field],field==='text'?12000:field==='after'?12000:field==='linkHref'||field==='src'?2048:field==='linkText'?1000:field==='alt'||field==='caption'?500:40);
  const empty=(...keys)=>keys.every(key=>row[key]==='');
  if(type==='') {if(!empty('text','linkText','linkHref','after','src','alt','width','height','caption'))error();return null;}
  if(type==='paragraph') {
    if(!empty('src','alt','width','height','caption'))error();
    if(linkText||linkHref||after) {
      if(!linkText||!linkHref)error();
      return {type:'paragraph',parts:[text,{type:'link',text:str(linkText,1000,true),href:safeLink(linkHref)},after]};
    }
    return {type:'paragraph',text:str(text,12000,true)};
  }
  if(type==='heading2'||type==='heading3') {
    if(!empty('linkText','linkHref','after','src','alt','width','height','caption'))error();
    return {type:'heading',level:Number(type.slice(-1)),text:str(text,300,true)};
  }
  if(type==='list') {
    if(!empty('linkText','linkHref','after','src','alt','width','height','caption'))error();
    const items=text.split(/\r?\n/); if(!items.length||items.length>30)error();
    return {type:'list',items:items.map(item=>str(item,2000,true))};
  }
  if(type==='image') {
    if(!empty('text','linkText','linkHref','after')||!/^[1-9][0-9]{0,4}$/.test(width)||!/^[1-9][0-9]{0,4}$/.test(height))error();
    const w=Number(width),h=Number(height);if(w>10000||h>10000)error();
    const image={type:'image',src:localPath(src),alt:str(alt,500,true),width:w,height:h};
    if(caption)image.caption=str(caption,500,true);return image;
  }
  error();
}
/** Inputs must have been parsed with duplicate field rejection by the calling server. */
export function parseBlockFields(data) {
  if(!data||Object.getPrototypeOf(data)!==Object.prototype||Array.isArray(data)||typeof data.block_count!=='string'||!/^[1-9][0-9]{0,2}$/.test(data.block_count))error();
  const count=Number(data.block_count);if(count>MAX_BLOCKS)error();
  const expected=new Set(['block_count']);const blocks=[];
  for(let i=0;i<count;i++) {
    const row={};for(const f of FIELDS){const k=`block_${i}_${f}`;expected.add(k);if(!Object.hasOwn(data,k))error();row[f]=data[k];}
    const block=rowToBlock(row);if(block)blocks.push(block);
  }
  if(Object.keys(data).some(k=>!expected.has(k)))error();
  if(Buffer.byteLength(JSON.stringify(blocks),'utf8')>256*1024)error();
  return blocks;
}
const labels={
  en:{block:'Block',type:'Type',empty:'Empty',paragraph:'Paragraph',heading2:'Heading 2',heading3:'Heading 3',list:'List',image:'Image',text:'Text / list items (one per line)',linkText:'Optional link text',linkHref:'Link URL (HTTPS or local path)',after:'Text after link',src:'Local image path',alt:'Image description',width:'Width in pixels',height:'Height in pixels',caption:'Optional caption',instruction:'For an image fill image fields only. For a paragraph, the optional link follows its text. Leave unrelated fields empty.'},
  ar:{block:'عنصر',type:'النوع',empty:'فارغ',paragraph:'فقرة',heading2:'عنوان ٢',heading3:'عنوان ٣',list:'قائمة',image:'صورة',text:'النص / عناصر القائمة (عنصر في كل سطر)',linkText:'نص الرابط الاختياري',linkHref:'عنوان الرابط (HTTPS أو مسار محلي)',after:'النص بعد الرابط',src:'مسار الصورة المحلي',alt:'وصف الصورة',width:'العرض بالبكسل',height:'الارتفاع بالبكسل',caption:'التعليق الاختياري',instruction:'للصورة املأ حقول الصورة فقط. في الفقرة يأتي الرابط الاختياري بعد النص. اترك الحقول غير المستخدمة فارغة.'}
};
/** Returns escaped form fields only; caller supplies the form, CSRF and submit button. */
export function renderBlockFields(blocks,locale) {
  if(!['en','ar'].includes(locale)||!Array.isArray(blocks)||blocks.length>MAX_BLOCKS)error();
  const rows=blocks.map(rowFromBlock);
  if(rows.length<MAX_BLOCKS)rows.push(emptyRow());
  if(!rows.length)rows.push(emptyRow());
  // Validate existing values against exactly the rules that will be used when saving.
  for(const row of rows)rowToBlock(row);
  const l=labels[locale],dir=locale==='ar'?'rtl':'ltr';
  return `<div lang="${locale}" dir="${dir}"><p>${esc(l.instruction)}</p><input type="hidden" name="block_count" value="${rows.length}">`+rows.map((row,i)=>{
    const input=(key,area=false)=>`<label>${esc(l[key])} ${area?`<textarea name="block_${i}_${key}" rows="3">${esc(row[key])}</textarea>`:`<input name="block_${i}_${key}" value="${esc(row[key])}">`}</label>`;
    const opts=['','paragraph','heading2','heading3','list','image'].map(key=>`<option value="${key}"${row.type===key?' selected':''}>${esc(l[key||'empty'])}</option>`).join('');
    return `<fieldset><legend>${esc(l.block)} ${i+1}</legend><label>${esc(l.type)} <select name="block_${i}_type">${opts}</select></label>${['text','linkText','linkHref','after','src','alt','width','height','caption'].map(key=>input(key,['text','after'].includes(key))).join('')}</fieldset>`;
  }).join('')+'</div>';
}
