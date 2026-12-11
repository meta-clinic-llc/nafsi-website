// Convert only the known optional publisher-logo widget; reject unfamiliar
// structures rather than dropping markup. Preserve authored whitespace.
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseFragment} from 'parse5';
import NewsCardLogo from '../../components/core/NewsCardLogo.mjs';
const prop=(n,v)=>[n==='class'?'className':n==='srcset'?'srcSet':n,v];
const properties=n=>Object.fromEntries(n.attrs.map(({name,value})=>prop(name,value)));
const signature=n=>n.nodeName==='#text'?['text',n.value]:[n.tagName,Object.fromEntries((n.attrs??[]).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0]))),(n.childNodes??[]).map(signature)];
const text=n=>{if(n?.nodeName!=='#text'||!/^\s*$/.test(n.value))throw Error('Unexpected logo whitespace');return n.value;};
export function newsCardLogo(html){
 if(typeof html!=='string')throw Error('Missing publisher logo fragment');
 const nodes=parseFragment(html).childNodes;
 const before=text(nodes[0]);let logo={before};
 if(nodes.length!==1){
  if(nodes.length!==3||nodes[1].tagName!=='div')throw Error('Unexpected publisher logo widget');
  const widget=nodes[1], children=widget.childNodes;
  if(children.length!==3||children[1].tagName!=='picture')throw Error('Unexpected publisher logo picture');
  const pic=children[1], photos=pic.childNodes;
  if(photos.length!==3||photos[0].tagName!=='source'||photos[1].tagName!=='source'||photos[2].tagName!=='img')throw Error('Unexpected publisher logo image');
  logo={before,insideBefore:text(children[0]),insideAfter:text(children[2]),after:text(nodes[2]),picture:{sources:photos.slice(0,2).map(properties),image:properties(photos[2])}};
 }
 const actual=parseFragment(renderToStaticMarkup(React.createElement(NewsCardLogo,{logo})));
 if(JSON.stringify(signature({childNodes:nodes}))!==JSON.stringify(signature(actual)))throw Error('Publisher logo DOM differs from saved HTML');
 return logo;
}
export function migrateNewsCards(cards){
 for(const id of ['961','2371']){
  const card=cards.get(id);if(!card)throw Error(`Missing news card template ${id}`);
  for(const data of card.data.values()){
   if(!Object.hasOwn(data,'html_22d47d2'))throw Error(`Missing logo HTML for ${id}`);
   data.publisherLogo=newsCardLogo(data.html_22d47d2);delete data.html_22d47d2;
  }
  const marker=' dangerouslySetInnerHTML={{ __html: p.html_22d47d2 }} />';
  const matches=card.jsx.split('\n').filter(line=>line.includes('data-id={"22d47d2"}')&&line.endsWith(marker));
  if(matches.length!==1)throw Error(`Unexpected news card template ${id}`);
  card.jsx=card.jsx.replace(matches[0],matches[0].slice(0,-marker.length)+'><NewsCardLogo logo={p.publisherLogo} /></div>');
 }
 return cards;
}
