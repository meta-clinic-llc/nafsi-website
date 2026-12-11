import React from 'react';
const h=React.createElement;
export default function HomeSectionCopy({widget}){
 if(widget.tag===null)return h('div',widget.wrapper,widget.text);
 return h('div',widget.wrapper,' ',h(widget.tag,widget.contentAttrs,widget.text),' ');
}
