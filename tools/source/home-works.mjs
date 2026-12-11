// Extract the two responsive sets of homepage steps into one structured copy.
import {attr} from './page-model.mjs';
import {worksIds, validateWorksCopy} from '../../lib/home-works.mjs';

const compact = node => (node.childNodes || []).filter(n => n.nodeName !== '#text' || !/^[ \t\n\r\f]+$/.test(n.value));
const check = (node, tag, attrs) => {
  if (node?.tagName !== tag || JSON.stringify(Object.fromEntries(node.attrs.map(({name,value}) => [name,value]))) !== JSON.stringify(attrs)) throw Error(`Unexpected homepage step ${tag}`);
};
const only = (node, count) => {
  const children = compact(node);
  if (children.length !== count) throw Error('Unexpected homepage step contents');
  return children;
};
const layout = (node, expected) => {
  const actual = (node.childNodes || []).map(n => n.nodeName === '#text' && /^[ \t\n\r\f]+$/.test(n.value) ? 'space' : n.tagName || 'text').join(',');
  if (actual !== expected) throw Error('Unexpected homepage step spacing');
};
const text = node => {
  if (node.nodeName !== '#text') throw Error('Unexpected homepage step text');
  return node.value;
};
function extract(node, id) {
  check(node,'div',{class:`elementor-element elementor-element-${id} elementor-widget__width-inherit elementor-widget elementor-widget-icon-box`,'data-id':id,'data-element_type':'widget','data-e-type':'widget','data-widget_type':'icon-box.default'});
  layout(node,'space,div,space');
  const [wrapper] = only(node,1); check(wrapper,'div',{class:'elementor-icon-box-wrapper'});
  layout(wrapper,'space,div,space');
  const [body] = only(wrapper,1); check(body,'div',{class:'elementor-icon-box-content'});
  layout(body,'space,h3,space,p,space');
  const [title,description] = only(body,2); check(title,'h3',{class:'elementor-icon-box-title'}); check(description,'p',{class:'elementor-icon-box-description'});
  layout(title,'space,span,space');
  const [span] = only(title,1); check(span,'span',{});
  return {title:text(only(span,1)[0]),description:text(only(description,1)[0])};
}
export function homeWorks(root, locale) {
  if (!['en','ar'].includes(locale)) throw Error('Invalid homepage locale');
  const copies = [[],[]], found = new Set();
  function scan(node) {
    const id = attr(node,'data-id');
    const variant = worksIds.findIndex(ids => ids.includes(id));
    if (variant !== -1) {
      const step = worksIds[variant].indexOf(id);
      if (found.has(id)) throw Error('Duplicate homepage step');
      found.add(id); copies[variant][step] = extract(node,id); return;
    }
    for (const child of node.childNodes || []) scan(child);
  }
  scan(root);
  for (const copy of copies) validateWorksCopy(copy);
  if (JSON.stringify(copies[0]) !== JSON.stringify(copies[1])) throw Error('Homepage step variants differ');
  return {copy:copies[0], hook(node,{pad}) {
    const id = attr(node,'data-id');
    const variant = worksIds.findIndex(ids => ids.includes(id));
    if (variant !== -1) return `${pad}<HomeWorksStep copy={homeWorksContent[${JSON.stringify(locale)}]} variant={${variant}} step={${worksIds[variant].indexOf(id)}} />`;
  }};
}
