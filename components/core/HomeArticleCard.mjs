import React from 'react';
const h = React.createElement;
const s = ' ';
const data = (id, classes, type, widget) => ({className:`elementor-element elementor-element-${id} ${classes}`,'data-id':id,'data-element_type':type,'data-e-type':type,...(widget?{'data-widget_type':widget}:{})});
export default function HomeArticleCard({article, headingTag = 'h2'}) {
 const {wrapper, image, sources, readingTime, title, href, button} = article;
 return h('div',wrapper,s,
   h('div',{...data('7a4869a','e-flex e-con-boxed e-con e-parent','container'),'data-settings':'{"background_background":"classic"}'},s,
    h('div',{className:'e-con-inner'},s,
     h('div',data('b687dd8','e-con-full e-flex e-con e-child','container'),s,
      h('div',data('2167252','elementor-widget elementor-widget-image','widget','image.default'),s,
       h('picture',null,...sources.map((source,index)=>h('source',{...source,key:index})),h('img',image)),s),s,
      h('div',{...data('f22d08d','elementor-absolute elementor-widget elementor-widget-text-editor','widget','text-editor.default'),'data-settings':'{"_position":"absolute"}'},s,h('p',null,readingTime),s),s),s,
     h('div',data('c0e1485','e-con-full e-flex e-con e-child','container'),s,
      h('div',data('89d03dd','elementor-widget elementor-widget-theme-post-title elementor-page-title elementor-widget-heading','widget','theme-post-title.default'),s,h(headingTag,{className:'elementor-heading-title elementor-size-default'},title),s),s,
      h('div',data('881c1f1','elementor-align-justify elementor-widget elementor-widget-button','widget','button.default'),s,
       h('a',{className:'elementor-button elementor-button-link elementor-size-sm',href},s,h('span',{className:'elementor-button-content-wrapper'},s,h('span',{className:'elementor-button-text'},button),s),s),s),s),s),s),s);
}
