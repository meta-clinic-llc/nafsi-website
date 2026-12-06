import React from 'react';
const h=React.createElement;
const s=' ';
const data=(id,classes,type,widget)=>({className:`elementor-element elementor-element-${id} ${classes}`,'data-id':id,'data-element_type':type,'data-e-type':type,...(widget?{'data-widget_type':widget}:{})});
const container=id=>data(id,'e-con-full e-flex e-con e-child','container');
function Picture({picture}) {return h('picture',null,...picture.sources.map((source,index)=>h('source',{...source,key:index})),h('img',picture.image));}
export default function HomeNewsCard({news}) {
 const {wrapper,title,excerpt,href,button,cover,logo,date}=news;
 return h('div',wrapper,s,
  h('div',{...data('5e32427','e-flex e-con-boxed e-con e-parent','container'),'data-settings':'{"background_background":"classic"}'},s,
   h('div',{className:'e-con-inner'},s,
    h('div',container('9e0a63b'),s,
     h('div',container('505f2e5'),s,
      h('div',data('6010a14','elementor-widget elementor-widget-theme-post-title elementor-page-title elementor-widget-heading','widget','theme-post-title.default'),s,h('h1',{className:'elementor-heading-title elementor-size-default'},title),s),s,
      h('div',data('75a839c','elementor-widget elementor-widget-text-editor','widget','text-editor.default'),excerpt),s),s,
     h('div',data('dd8479a','elementor-mobile-align-justify elementor-widget elementor-widget-button','widget','button.default'),s,
      h('a',{className:'elementor-button elementor-button-link elementor-size-sm',href},s,h('span',{className:'elementor-button-content-wrapper'},s,h('span',{className:'elementor-button-text'},button),s),s),s),s),s,
    h('div',{...container('31032bd'),'data-settings':'{"background_background":"classic"}'},s,
     h('div',{...container('b011320'),'data-settings':'{"position":"absolute","background_background":"classic"}'},s,
      h('div',{...data('75ef9f7','elementor-absolute elementor-widget elementor-widget-image','widget','image.default'),'data-settings':'{"_position":"absolute"}'},s,h(Picture,{picture:cover}),s),s),s,
     h('div',{...container('d73f310'),'data-settings':'{"position":"absolute","background_background":"classic"}'},s),s,
     h('div',container('2a388ed'),s,
      h('div',container('22d47d2'),s,...(logo?[h('div',data('fb1a284','elementor-widget elementor-widget-image','widget','image.default'),s,h(Picture,{picture:logo}),s),s]:[])),s,
      h('div',container('86ee674'),s,h('div',data('48eeab4','elementor-widget elementor-widget-text-editor','widget','text-editor.default'),date),s),s),s),s),s),s);
}
