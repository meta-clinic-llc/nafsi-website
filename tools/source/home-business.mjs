// Extract visible business-section copy and CTA destinations; reject changes
// that cannot be represented without altering source DOM.
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {parseFragment} from 'parse5';
import HomeBusinessText from '../../components/core/HomeBusinessText.mjs';import {attr} from './page-model.mjs';
const props=n=>Object.fromEntries(n.attrs.map(({name,value})=>[name==='class'?'className':name,value]));
function signature(n){if(n.nodeName==='#text')return /^[\t\n\r\f ]*$/.test(n.value)?null:['text',n.value];return[n.tagName,Object.fromEntries((n.attrs||[]).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0]))),(n.childNodes||[]).map(signature).filter(Boolean)];}
export function homeBusiness(root,locale){
 if(!['en','ar'].includes(locale))throw Error('Unsupported business locale');const matches=[];
 function find(n){if(attr(n,'data-id')==='5d77da1')matches.push(n);for(const c of n.childNodes||[])find(c)}find(root);if(matches.length!==1)throw Error('Unexpected business section count');
 const widgets=new Map(),links={};function scan(n){
  const type=attr(n,'data-widget_type');
  if(['heading.default','text-editor.default'].includes(type)){
   const id=attr(n,'data-id'),children=n.childNodes.filter(c=>c.tagName);if(!id||widgets.has(id)||children.length!==1||!['p','h2'].includes(children[0].tagName)||children[0].childNodes.length!==1||children[0].childNodes[0].nodeName!=='#text')throw Error('Unexpected business text widget');
   const child=children[0],data={wrapper:props(n),tag:child.tagName,contentAttrs:props(child),text:child.childNodes[0].value};
   const built=parseFragment(renderToStaticMarkup(React.createElement(HomeBusinessText,{widget:data}))).childNodes[0];if(JSON.stringify(signature(n))!==JSON.stringify(signature(built)))throw Error(`Business text ${id} differs`);
   widgets.set(id,{node:n,data});
  }
  if(n.tagName==='a'&&attr(n,'href')==='https://business.nafsihealth.com/'){
   const id=attr(n,'data-id');if(!id||id in links)throw Error('Unexpected business CTA');links[id]=attr(n,'href');
  }
  for(const child of n.childNodes||[])scan(child);
 }
 scan(matches[0]);if(widgets.size!==(locale==='en'?11:14)||Object.keys(links).length!==(locale==='en'?1:2))throw Error(`Unexpected ${locale} business content count`);
 return {copy:{widgets:Object.fromEntries([...widgets].map(([id,v])=>[id,v.data])),links},hook(node,{pad}){const id=attr(node,'data-id');if(id&&widgets.get(id)?.node===node)return `${pad}<HomeBusinessText widget={homeBusinessContent[${JSON.stringify(locale)}].widgets[${JSON.stringify(id)}]} />`;}};
}
export function convertBusinessLinks(source,locale,links){
 for(const [id,href] of Object.entries(links)){
  const escaped=href.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const regex=new RegExp(`(<a [^\\n]*data-id=\\{\"${id}\"\\}[^\\n]*href=)\\{\"${escaped}\"\\}`, 'g');
  if([...source.matchAll(regex)].length!==1)throw Error(`Unexpected business CTA ${id}`);
  source=source.replace(regex,`$1{homeBusinessContent[${JSON.stringify(locale)}].links[${JSON.stringify(id)}]}`);
 }
 return source;
}
