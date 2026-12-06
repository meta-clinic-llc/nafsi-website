// Extract the fixed homepage review cards only when every generated card
// reproduces the captured source DOM, including line breaks and image attrs.
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {parseFragment} from 'parse5';
import HomeReviewCard from '../../components/core/HomeReviewCard.mjs';import {attr} from './page-model.mjs';
const elements=n=>(n.childNodes||[]).filter(x=>x.tagName);
const props=n=>Object.fromEntries(n.attrs.map(({name,value})=>[name==='class'?'className':name==='srcset'?'srcSet':name,value]));
function signature(n){if(n.nodeName==='#text')return /^[\t\n\r\f ]*$/.test(n.value)?null:['text',n.value];return[n.tagName,Object.fromEntries((n.attrs||[]).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0]))),(n.childNodes||[]).map(signature).filter(Boolean)];}
function text(n){if(n.childNodes.length!==1||n.childNodes[0].nodeName!=='#text')throw Error('Unexpected review heading');return n.childNodes[0].value;}
function field(widget){
 const items=elements(widget);
 if(!items.length){if(widget.childNodes.length!==1||widget.childNodes[0].nodeName!=='#text')throw Error('Unexpected plain review field');return {kind:'plain',text:widget.childNodes[0].value};}
 if(items.length!==1||items[0].tagName!=='p'||items[0].attrs.length)throw Error('Unexpected review paragraph');
 return {kind:'paragraph',parts:items[0].childNodes.map(c=>{if(c.nodeName==='#text')return c.value;if(c.tagName==='br'&&!c.attrs.length&&!c.childNodes.length)return null;throw Error('Unsupported review inline content');})};
}
export function homeReviewCards(root,locale){
 if(!['en','ar'].includes(locale))throw Error('Unsupported review locale');const nodes=[];
 function scan(n){if((attr(n,'class')||'').split(/\s+/).includes('review'))nodes.push(n);for(const c of n.childNodes||[])scan(c)}scan(root);
 if(nodes.length!==11)throw Error(`Unexpected ${locale} review count`);
 const copy=nodes.map((node,i)=>{
  const widgets=elements(node);if(widgets.length!==5)throw Error('Unexpected review widgets');
  const [heading,date,stars,body,author]=widgets;const titleElement=elements(heading),starElement=elements(stars);
  if(titleElement.length!==1||titleElement[0].tagName!=='h2'||starElement.length!==1||starElement[0].tagName!=='img')throw Error('Unexpected review title or stars');
  const model={id:attr(node,'data-id'),titleId:attr(heading,'data-id'),title:text(titleElement[0]),dateId:attr(date,'data-id'),date:field(date),starsId:attr(stars,'data-id'),stars:props(starElement[0]),bodyId:attr(body,'data-id'),body:field(body),authorId:attr(author,'data-id'),author:field(author)};
  const generated=parseFragment(renderToStaticMarkup(React.createElement(HomeReviewCard,{review:model}))).childNodes[0];
  if(JSON.stringify(signature(node))!==JSON.stringify(signature(generated)))throw Error(`Generated ${locale} review ${i} differs from source DOM`);
  return model;
 });
 return {copy,hook(node,{pad}){const i=nodes.indexOf(node);if(i!==-1)return `${pad}<HomeReviewCard review={homeReviewCardsContent[${JSON.stringify(locale)}][${i}]} />`;}};
}
