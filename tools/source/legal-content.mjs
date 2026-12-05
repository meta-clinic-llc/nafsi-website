// Extract legal page widgets without dropping unknown text or markup.
import { attr } from './page-model.mjs';
import { validateLegalWidget } from '../../lib/legal-block-schema.mjs';

const widgetIds = { ContentP1863: ['27faceb', 'cfa3ee1'], ContentP1873: ['26ada16', '8623cf2'] };
export function legalContent(root, name) {
  const ids = widgetIds[name];
  if (!ids) return null;
  const widgets = [];
  const convert = node => {
    if (node.nodeName === '#text') return {text: /^[ \t\n\r\f]+$/.test(node.value) ? ' ' : node.value};
    if (!node.tagName) throw Error(`Unsupported legal node ${node.nodeName}`);
    return {tag: node.tagName, attrs: Object.fromEntries(node.attrs.map(({name, value}) => [name, value])), children: (node.childNodes || []).map(convert)};
  };
  const scan = node => {
    const id = attr(node, 'data-id');
    if (ids.includes(id)) {
      const attrs = Object.fromEntries(node.attrs.map(({name, value}) => [name, value]));
      const expected = {class: `elementor-element elementor-element-${id} elementor-widget elementor-widget-text-editor`, 'data-id': id, 'data-element_type': 'widget', 'data-e-type': 'widget', 'data-widget_type': 'text-editor.default'};
      if (node.tagName !== 'div' || JSON.stringify(attrs) !== JSON.stringify(expected)) throw Error(`Unexpected legal widget ${id}`);
      const widget = {id, blocks: node.childNodes.map(convert)};
      validateLegalWidget(widget);
      widgets.push(widget);
      return;
    }
    for (const child of node.childNodes || []) scan(child);
  };
  scan(root);
  if (widgets.length !== ids.length || widgets.some((widget, i) => widget.id !== ids[i])) throw Error(`Missing legal widgets in ${name}`);
  return {widgets, hook(node, {pad}) {
    const index = ids.indexOf(attr(node, 'data-id'));
    if (index !== -1) return `${pad}<LegalWidget widget={legal[${JSON.stringify(name)}][${index}]} />`;
  }};
}
