import React from 'react';
const h=React.createElement;
export default function HomeBusinessText({widget}) {
 return h('div',widget.wrapper,' ',h(widget.tag,widget.contentAttrs,widget.text),' ');
}
