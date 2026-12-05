import {createElement} from 'react';
import {reactProps} from '../../lib/html-attrs.mjs';
import {validateLegalWidget} from '../../lib/legal-block-schema.mjs';

function render(node, key) {
  if (Object.hasOwn(node, 'text')) return node.text;
  return createElement(node.tag, {...reactProps(node.attrs), key}, ...node.children.map(render));
}
export default function LegalWidget({widget}) {
  validateLegalWidget(widget);
  const id = widget.id;
  return createElement('div', {
    className: `elementor-element elementor-element-${id} elementor-widget elementor-widget-text-editor`,
    'data-id': id, 'data-element_type': 'widget', 'data-e-type': 'widget', 'data-widget_type': 'text-editor.default',
  }, ...widget.blocks.map(render));
}
