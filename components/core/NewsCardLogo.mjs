import React from 'react';
const h=React.createElement;
export default function NewsCardLogo({logo}) {
 if(!logo.picture)return logo.before;
 return h(React.Fragment,null,logo.before,
  h('div',{className:'elementor-element elementor-element-fb1a284 elementor-widget elementor-widget-image','data-id':'fb1a284','data-element_type':'widget','data-e-type':'widget','data-widget_type':'image.default'},
   logo.insideBefore,h('picture',null,...logo.picture.sources.map((source,index)=>h('source',{...source,key:index})),h('img',logo.picture.image)),logo.insideAfter),logo.after);
}
