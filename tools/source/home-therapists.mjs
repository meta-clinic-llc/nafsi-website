// Extract homepage therapist identity, copy and portrait without touching
// snapshot ratings, existing profile links or the carousel's behavior.
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {parseFragment} from 'parse5';
import {HomeTherapistText,HomeTherapistPortrait} from '../../components/core/HomeTherapistFields.mjs';import {attr} from './page-model.mjs';
const hasClass=(n,c)=>(attr(n,'class')||'').split(/\s+/).includes(c);
const props=n=>Object.fromEntries(n.attrs.map(({name,value})=>[name==='class'?'className':name==='srcset'?'srcSet':name,value]));
function signature(n){if(n.nodeName==='#text')return /^[\t\n\r\f ]*$/.test(n.value)?null:['text',n.value];return[n.tagName,Object.fromEntries((n.attrs||[]).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0]))),(n.childNodes||[]).map(signature).filter(Boolean)];}
function search(node,pred){let out=[];function walk(n){if(pred(n))out.push(n);for(const c of n.childNodes||[])walk(c)}walk(node);return out;}
function one(list,label){if(list.length!==1)throw Error(`Unexpected therapist ${label}: ${list.length}`);return list[0];}
export function homeTherapists(root,locale){
 if(!['en','ar'].includes(locale))throw Error('Unsupported therapist locale');const cards=search(root,n=>hasClass(n,'therapist-card'));if(cards.length!==8)throw Error('Unexpected homepage therapist count');
 const fields=new Map(),copy=cards.map((card,index)=>{
  const anchor=card.parentNode;if(anchor?.tagName!=='a'||!hasClass(anchor,'therapist-card-link'))throw Error('Unexpected therapist link');
  const id=attr(anchor,'href')?.match(/\?id=([0-9a-f]{24})$/)?.[1];if(!id)throw Error('Unexpected therapist identifier');
  const name=one(search(card,n=>hasClass(n,'therapist-name')),'name'),title=one(search(card,n=>hasClass(n,'therapist-title')),'title');
  const metas=search(card,n=>hasClass(n,'meta-item'));if(metas.length!==2)throw Error('Unexpected therapist metadata');
  const experience=one(search(metas[0],n=>n.tagName==='span'),'experience'),languages=one(search(metas[1],n=>n.tagName==='span'),'languages');
  const button=one(search(one(search(card,n=>hasClass(n,'therapist-card-btn')),'button'),n=>n.tagName==='span'),'button label');
  const portrait=one(search(one(search(card,n=>hasClass(n,'therapist-image')),'portrait container'),n=>n.tagName==='img'),'portrait');
  const model={id};for(const [key,node] of Object.entries({name,title,experience,languages,button})){
   if(!['h3','p','span'].includes(node.tagName)||node.childNodes.length!==1||node.childNodes[0].nodeName!=='#text')throw Error('Unexpected therapist field');
   const field={tag:node.tagName,attrs:props(node),text:node.childNodes[0].value};const rendered=parseFragment(renderToStaticMarkup(React.createElement(HomeTherapistText,{field}))).childNodes[0];
   if(JSON.stringify(signature(node))!==JSON.stringify(signature(rendered)))throw Error(`Therapist ${locale} ${index} ${key} differs`);
   model[key]=field;fields.set(node,{index,key});
  }
  const portraitAttrs=props(portrait),rendered=parseFragment(renderToStaticMarkup(React.createElement(HomeTherapistPortrait,{attrs:portraitAttrs}))).childNodes[0];
  if(JSON.stringify(signature(portrait))!==JSON.stringify(signature(rendered)))throw Error(`Therapist ${locale} ${index} portrait differs`);
  model.portrait=portraitAttrs;fields.set(portrait,{index,key:'portrait'});return model;
 });
 return {copy,fields,hook(node,{pad}){const field=fields.get(node);if(!field)return;const expr=`homeTherapistsContent[${JSON.stringify(locale)}][${field.index}].${field.key}`;return field.key==='portrait'?`${pad}<HomeTherapistPortrait attrs={${expr}} />`:`${pad}<HomeTherapistText field={${expr}} />`;}};
}
