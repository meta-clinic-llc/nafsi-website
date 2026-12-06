import { createElement as h, Fragment } from 'react';

function renderNode(node, key) {
  if (Object.hasOwn(node, 'text')) return h(Fragment, { key }, node.text);
  const props = { key };
  for (const [name, value] of Object.entries(node.attributes)) props[name === 'class' ? 'className' : name] = value;
  return h(node.tag, props, ...node.children.map((child, index) => renderNode(child, index)));
}
export default function TherapistHero({ sections }) {
  return h(Fragment, null, sections.map((section, index) => renderNode(section.node ?? section, index)));
}
