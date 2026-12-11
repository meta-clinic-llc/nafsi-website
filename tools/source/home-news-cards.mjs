// Extract editable news card data only when the React output matches all source
// card DOMs, including optional publisher logos and attributes.
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseFragment} from 'parse5';
import HomeNewsCard from '../../components/core/HomeNewsCard.mjs';
import {attr} from './page-model.mjs';
const props=node=>Object.fromEntries(node.attrs.map(({name,value})=>[name==='class'?'className':name==='srcset'?'srcSet':name,value]));
function signature(n){if(n.nodeName==='#text')return /^[\t\n\r\f ]*$/.test(n.value)?null:['text',n.value];return [n.tagName === 'h1' ? 'h2' : n.tagName,Object.fromEntries((n.attrs||[]).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0]))),(n.childNodes||[]).map(signature).filter(Boolean)];}
function find(node,pred){let hits=[];const scan=n=>{if(pred(n))hits.push(n);for(const c of n.childNodes||[])scan(c)};scan(node);return hits;}
function only(items,desc){if(items.length!==1)throw Error(`Unexpected ${desc} count: ${items.length}`);return items[0];}
function content(node){let children=node.childNodes||[];if(children.length!==1||children[0].nodeName!=='#text')throw Error('Unexpected news text markup');return children[0].value;}
function picture(node){const p=only(find(node,n=>n.tagName==='picture'),'picture');const sources=find(p,n=>n.tagName==='source');if(sources.length!==2)throw Error('Unexpected news picture sources');return {sources:sources.map(props),image:props(only(find(p,n=>n.tagName==='img'),'image'))};}
export function homeNewsCards(root,locale){
 const id=locale==='en'?'961':locale==='ar'?'2371':null;if(!id)throw Error('Unsupported news card locale');
 const nodes=find(root,n=>attr(n,'data-elementor-type')==='loop-item'&&attr(n,'data-elementor-id')===id);if(nodes.length!==6)throw Error(`Unexpected ${locale} homepage news count`);
 const copy=nodes.map((node,index)=>{
  const byId=id=>only(find(node,n=>attr(n,'data-id')===id),id);
  const cover=picture(byId('75ef9f7'));const logos=find(node,n=>attr(n,'data-id')==='fb1a284');if(logos.length>1)throw Error('Duplicate publisher logo');
  const link=only(find(node,n=>n.tagName==='a'),'news link');
  const model={wrapper:props(node),title:content(only(find(node,n=>n.tagName==='h1'),'news heading')),excerpt:content(byId('75a839c')),href:attr(link,'href'),button:content(only(find(link,n=>attr(n,'class')==='elementor-button-text'),'button text')),cover,logo:logos.length?picture(logos[0]):null,date:content(byId('48eeab4'))};
  const built=parseFragment(renderToStaticMarkup(React.createElement(HomeNewsCard,{news:model}))).childNodes[0];
  if(JSON.stringify(signature(node))!==JSON.stringify(signature(built)))throw Error(`Generated ${locale} news card ${index} differs from source DOM`);
  return model;
 });
 return {copy,hook(node,{pad}){let i=nodes.indexOf(node);if(i!==-1)return `${pad}<HomeNewsCard news={homeNewsCardsContent[${JSON.stringify(locale)}][${i}]} />`;}};
}
