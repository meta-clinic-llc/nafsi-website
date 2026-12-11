// Extract editable section copy while leaving carousels and FAQ interactions
// intact. Each replacement must reproduce the captured source DOM.
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {parseFragment} from 'parse5';
import HomeSectionCopy from '../../components/core/HomeSectionCopy.mjs';import {attr} from './page-model.mjs';
const props=n=>Object.fromEntries(n.attrs.map(({name,value})=>[name==='class'?'className':name,value]));
function signature(n){if(n.nodeName==='#text')return /^[\t\n\r\f ]*$/.test(n.value)?null:['text',n.value];return[n.tagName,Object.fromEntries((n.attrs||[]).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0]))),(n.childNodes||[]).map(signature).filter(Boolean)];}
export function homeSectionCopy(root,locale){
 if(!['en','ar'].includes(locale))throw Error('Unsupported section locale');const ids=new Set(['1857e96','c72e98a','6c3c2c0']),sections=[];
 function find(n){if(ids.has(attr(n,'data-id')))sections.push(n);for(const c of n.childNodes||[])find(c)}find(root);if(sections.length!==3)throw Error('Unexpected content sections');
 const widgets=new Map();function scan(n){
  if(attr(n,'data-elementor-type')==='loop-item'||attr(n,'data-widget_type')==='nested-accordion.default')return;
  const type=attr(n,'data-widget_type');if(['heading.default','text-editor.default'].includes(type)){
   const id=attr(n,'data-id'),children=(n.childNodes||[]).filter(c=>c.tagName);if(!id||widgets.has(id))throw Error('Unexpected content widget');let data;
   if(children.length===0){if(n.childNodes.length!==1||n.childNodes[0].nodeName!=='#text')throw Error('Unexpected plain section copy');data={wrapper:props(n),tag:null,text:n.childNodes[0].value};}
   else {const child=children[0];if(children.length!==1||!['p','h2'].includes(child.tagName)||child.childNodes.length!==1||child.childNodes[0].nodeName!=='#text')throw Error('Unexpected section copy structure');data={wrapper:props(n),tag:child.tagName,contentAttrs:props(child),text:child.childNodes[0].value};}
   const built=parseFragment(renderToStaticMarkup(React.createElement(HomeSectionCopy,{widget:data}))).childNodes[0];if(JSON.stringify(signature(n))!==JSON.stringify(signature(built)))throw Error(`Section widget ${id} differs`);
   widgets.set(id,{node:n,data});
  }
  for(const child of n.childNodes||[])scan(child);
 }
 sections.forEach(scan);if(widgets.size!==12)throw Error(`Unexpected ${locale} section widget count`);
 return {copy:Object.fromEntries([...widgets].map(([id,v])=>[id,v.data])),hook(node,{pad}){const id=attr(node,'data-id');if(id&&widgets.get(id)?.node===node)return `${pad}<HomeSectionCopy widget={homeSectionCopyContent[${JSON.stringify(locale)}][${JSON.stringify(id)}]} />`;}};
}
