// Extract and validate the two responsive sets of statistics before sharing their data.
import {attr} from './page-model.mjs';
import {counterIds, validateCounterCopy} from '../../lib/home-counters.mjs';

const compact = node => (node.childNodes || []).filter(n => n.nodeName !== '#text' || !/^[ \t\n\r\f]+$/.test(n.value));
const check = (node, tag, attrs) => {
  if (node?.tagName !== tag || JSON.stringify(Object.fromEntries(node.attrs.map(({name,value}) => [name,value]))) !== JSON.stringify(attrs)) throw Error(`Unexpected homepage counter ${tag}`);
};
const only = (node, count) => {
  const children = compact(node);
  if (children.length !== count) throw Error('Unexpected homepage counter contents');
  return children;
};
const layout = (node, expected) => {
  const actual = (node.childNodes || []).map(n => n.nodeName === '#text' && /^[ \t\n\r\f]+$/.test(n.value) ? 'space' : n.tagName || 'text').join(',');
  if (actual !== expected) throw Error('Unexpected homepage counter spacing');
};
const text = node => {
  if (node?.nodeName !== '#text') throw Error('Unexpected homepage counter text');
  return node.value;
};
function extract(node,id) {
  check(node,'div',{class:`elementor-element elementor-element-${id} elementor-widget elementor-widget-counter`,'data-id':id,'data-element_type':'widget','data-e-type':'widget','data-widget_type':'counter.default'});
  layout(node,'space,div,space');
  const [container] = only(node,1); check(container,'div',{class:'elementor-counter'}); layout(container,'space,div,space,div,space');
  const [title,wrapper] = only(container,2); check(title,'div',{class:'elementor-counter-title'});
  const titleText = text(only(title,1)[0]);
  check(wrapper,'div',{class:'elementor-counter-number-wrapper'}); layout(wrapper,'space,span,space,span,space,span,space');
  const [prefix,number,suffix] = only(wrapper,3);
  check(prefix,'span',{class:'elementor-counter-number-prefix'}); only(prefix,0);
  const value = attr(number,'data-to-value');
  check(number,'span',{class:'elementor-counter-number','data-duration':'2000','data-to-value':value,'data-from-value':'0','data-delimiter':','});
  if (text(only(number,1)[0]) !== '0') throw Error('Unexpected homepage counter initial value');
  check(suffix,'span',{class:'elementor-counter-number-suffix'});
  const suffixText = text(only(suffix,1)[0]);
  return {title:titleText,value,suffix:suffixText};
}
export function homeCounters(root, locale) {
  if (!['en','ar'].includes(locale)) throw Error('Invalid homepage locale');
  const copies = [[],[]], found = new Set();
  function scan(node) {
    const id = attr(node,'data-id');
    const variant = counterIds.findIndex(ids => ids.includes(id));
    if (variant !== -1) {
      const index = counterIds[variant].indexOf(id);
      if (found.has(id)) throw Error('Duplicate homepage counter');
      found.add(id); copies[variant][index] = extract(node,id); return;
    }
    for (const child of node.childNodes || []) scan(child);
  }
  scan(root);
  for (const copy of copies) validateCounterCopy(copy);
  if (JSON.stringify(copies[0]) !== JSON.stringify(copies[1])) throw Error('Homepage counter variants differ');
  return {copy:copies[0], hook(node,{pad}) {
    const id = attr(node,'data-id');
    const variant = counterIds.findIndex(ids => ids.includes(id));
    if (variant !== -1) return `${pad}<HomeCounter copy={homeCountersContent[${JSON.stringify(locale)}]} variant={${variant}} index={${counterIds[variant].indexOf(id)}} />`;
  }};
}
