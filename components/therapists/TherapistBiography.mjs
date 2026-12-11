import { createElement as h, Fragment } from 'react';

const propNames = { class: 'className', 'stroke-width': 'strokeWidth', 'stroke-linecap': 'strokeLinecap', 'stroke-linejoin': 'strokeLinejoin' };
function renderNode(node, key) {
  if (Object.hasOwn(node, 'text')) return h(Fragment, { key }, node.text);
  const props = { key };
  for (const [name, value] of Object.entries(node.attributes)) props[propNames[name] ?? name] = value;
  return h(node.tag, props, ...node.children.map((child, index) => renderNode(child, index)));
}
export default function TherapistBiography({ sections }) {
  return h(Fragment, null, sections.map((section, index) => renderNode(section.node ?? section, index)));
}
