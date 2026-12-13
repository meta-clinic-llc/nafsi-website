// Extract homepage article cards as editable data. Fail generation if the
// shared component cannot reproduce any of the saved WordPress card DOMs.
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseFragment} from 'parse5';
import HomeArticleCard from '../../components/core/HomeArticleCard.mjs';
import {attr} from './page-model.mjs';
const props = node => Object.fromEntries(node.attrs.map(({name,value})=>[name === 'class' ? 'className' : name === 'srcset' ? 'srcSet' : name, value]));
function signature(n) {
 if(n.nodeName==='#text') return /^[\t\n\r\f ]*$/.test(n.value) ? null : ['text',n.value];
 return [n.tagName === 'h1' ? 'h2' : n.tagName,Object.fromEntries((n.attrs||[]).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0]))),(n.childNodes||[]).map(signature).filter(Boolean)];
}
function find(node, pred) { let hits=[]; const scan=n=>{if(pred(n))hits.push(n); for(const c of n.childNodes||[])scan(c)};scan(node); return hits; }
function only(items,desc){if(items.length!==1)throw Error(`Unexpected ${desc} count: ${items.length}`);return items[0];}
function content(node){let children=node.childNodes||[]; if(children.length!==1||children[0].nodeName!=='#text')throw Error('Unexpected text markup');return children[0].value;}
export function homeArticleCards(root,locale,expected=6){
 const id=locale==='en'?'1027':locale==='ar'?'2362':null;
 if(!id)throw Error('Unsupported article card locale');
 const nodes=find(root,n=>attr(n,'data-elementor-type')==='loop-item'&&attr(n,'data-elementor-id')===id);
 if(nodes.length!==expected)throw Error(`Unexpected ${locale} article card count`);
 const copy=nodes.map((node,index)=>{
  const picture=only(find(node,n=>n.tagName==='picture'),'picture');
  const sources=find(picture,n=>n.tagName==='source'); if(sources.length!==2)throw Error('Unexpected sources count');
  const img=only(find(picture,n=>n.tagName==='img'),'image');
  const heading=only(find(node,n=>n.tagName==='h1'),'title');
  const time=only(find(node,n=>attr(n,'data-id')==='f22d08d'),'reading time');
  const paragraph=only(find(time,n=>n.tagName==='p'),'time text');
  const link=only(find(node,n=>n.tagName==='a'),'link');
  const button=only(find(link,n=>attr(n,'class')==='elementor-button-text'),'button text');
  const model={wrapper:props(node),sources:sources.map(props),image:props(img),readingTime:content(paragraph),title:content(heading),href:attr(link,'href'),button:content(button)};
  const built=parseFragment(renderToStaticMarkup(React.createElement(HomeArticleCard,{article:model}))).childNodes[0];
  if(JSON.stringify(signature(node))!==JSON.stringify(signature(built)))throw Error(`Generated ${locale} article card ${index} differs from source DOM`);
  return model;
 });
 return {copy,hook(node,{pad}){let index=nodes.indexOf(node);if(index!==-1)return `${pad}<HomeArticleCard article={homeArticleCardsContent[${JSON.stringify(locale)}][${index}]} />`;}};
}
