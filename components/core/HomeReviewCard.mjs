import React from 'react';
const h=React.createElement,s=' ';
const data=(id,classes,type)=>({className:`elementor-element elementor-element-${id} elementor-widget elementor-widget-${classes}`,'data-id':id,'data-element_type':'widget','data-e-type':'widget','data-widget_type':type});
function TextWidget({id,value}){
 if(value.kind==='plain')return h('div',data(id,'text-editor','text-editor.default'),value.text);
 return h('div',data(id,'text-editor','text-editor.default'),s,h('p',null,...value.parts.map((part,i)=>part===null?h('br',{key:i}):part)),s);
}
export default function HomeReviewCard({review}) {
 const {id,titleId,title,dateId,date,starsId,stars,bodyId,body,authorId,author}=review;
 return h('div',{className:`elementor-element elementor-element-${id} e-con-full review e-flex e-con e-child`,'data-id':id,'data-element_type':'container','data-e-type':'container','data-settings':'{"background_background":"classic"}'},s,
  h('div',data(titleId,'heading','heading.default'),s,h('h2',{className:'elementor-heading-title elementor-size-default'},title),s),s,
  h(TextWidget,{id:dateId,value:date}),s,
  h('div',data(starsId,'image','image.default'),s,h('img',stars),s),s,
  h(TextWidget,{id:bodyId,value:body}),s,
  h(TextWidget,{id:authorId,value:author}),s);
}
