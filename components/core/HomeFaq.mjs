import React from 'react';
const h = React.createElement;
const space = ' ';
const attrs = (id) => ({className: `elementor-element elementor-element-${id} e-con-full e-flex e-con e-child`, 'data-id': id, 'data-element_type': 'container', 'data-e-type': 'container'});
const widgetAttrs = id => ({className:`elementor-element elementor-element-${id} elementor-widget elementor-widget-text-editor`, 'data-id':id, 'data-element_type':'widget', 'data-e-type':'widget', 'data-widget_type':'text-editor.default'});
function Icon({opened}) {const stroke = opened ? '#4D5154' : '#CACBCC'; return h('span',{className:opened?'e-opened':'e-closed'},h('svg',{xmlns:'http://www.w3.org/2000/svg',width:'42',height:'42',viewBox:'0 0 42 42',fill:'none'}, h('rect',{x:'0.5',y:'0.5',width:'41',height:'41',rx:'19.5',stroke}),h('path',{d:opened?'M26 26L16 16M26 16L16 26':'M28.0711 20.9998H13.9289M21 13.9287V28.0708',stroke,strokeWidth:'1.5',strokeLinecap:'round',strokeLinejoin:'round'})));}
export default function HomeFaq({items}) {
 return h('div',{className:'elementor-element elementor-element-a067447 elementor-widget elementor-widget-n-accordion','data-id':'a067447','data-element_type':'widget','data-e-type':'widget','data-settings':'{"default_state":"expanded","max_items_expended":"one","n_accordion_animation_duration":{"unit":"ms","size":400,"sizes":[]}}','data-widget_type':'nested-accordion.default'},space,
  h('div',{className:'e-n-accordion','aria-label':'Accordion. Open links with Enter or Space, close with Escape, and navigate with Arrow Keys'},space, ...items.flatMap((item,index)=>{ const key=`e-n-accordion-item-${1680+index}`; const open=index===0; return [h('details',{id:key,className:'e-n-accordion-item',open,key},space,
   h('summary',{className:'e-n-accordion-item-title','data-accordion-index':String(index+1),tabIndex:open?'0':'-1','aria-expanded':String(open),'aria-controls':key},space,
    h('span',{className:'e-n-accordion-item-title-header'},h('div',{className:'e-n-accordion-item-title-text'},item.question)),space,
    h('span',{className:'e-n-accordion-item-title-icon'},space,h(Icon,{opened:true}),space,h(Icon,{opened:false}),space),space),space,
   h('div',{role:'region','aria-labelledby':key,...attrs(item.outer)},space,
    h('div',{role:'region','aria-labelledby':key,...attrs(item.inner)},space,
     h('div',widgetAttrs(item.widget),space,h('p',null,item.answer),space),space),space),space),space]})),space);
}
