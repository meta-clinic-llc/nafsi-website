// Extract the bilingual homepage FAQ only after checking the component reproduces
// the saved source DOM, including all IDs, attributes and authored text.
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseFragment} from 'parse5';
import HomeFaq from '../../components/core/HomeFaq.mjs';
import {attr} from './page-model.mjs';
const elements = n => (n?.childNodes || []).filter(x => x.tagName);
const text = n => {if (!n || n.childNodes.length !== 1 || n.childNodes[0].nodeName !== '#text') throw Error('Unexpected FAQ text'); return n.childNodes[0].value;};
function signature(n) {
 if (n.nodeName === '#text') return /^[\t\n\r\f ]*$/.test(n.value) ? null : ['text',n.value];
 return [n.tagName, Object.fromEntries((n.attrs||[]).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0]))), (n.childNodes||[]).map(signature).filter(Boolean)];
}
export function homeFaq(root, locale) {
 if (!['en','ar'].includes(locale)) throw Error('Invalid FAQ locale');
 let faq; let count=0;
 const scan=n=>{if(attr(n,'data-id')==='a067447'){faq=n;count++;} for(const c of n.childNodes||[]) scan(c)};
 scan(root); if(count!==1) throw Error('Missing or duplicate homepage FAQ');
 const [accordion]=elements(faq); const details=elements(accordion); if(details.length!==6) throw Error('Unexpected FAQ count');
 const copy=details.map(detail=>{
  const [summary,outer]=elements(detail), [header]=elements(summary), [question]=elements(header), [inner]=elements(outer), [widget]=elements(inner), [paragraph]=elements(widget);
  return {question:text(question), answer:text(paragraph),outer:attr(outer,'data-id'),inner:attr(inner,'data-id'),widget:attr(widget,'data-id')};
 });
 const generated = parseFragment(renderToStaticMarkup(React.createElement(HomeFaq,{items:copy}))).childNodes[0];
 if(JSON.stringify(signature(faq))!==JSON.stringify(signature(generated))) throw Error(`Generated ${locale} FAQ differs from source DOM`);
 return {copy,hook(node,{pad}){ if (node===faq) return `${pad}<HomeFaq items={homeFaqContent[${JSON.stringify(locale)}]} />`; }};
}
