// The policy documents are imported as constrained, editable rich text.
const tags = new Set(['p', 'h3', 'h4', 'ul', 'li', 'strong', 'span', 'br']);
const spanStyle = 'font-size: 16px; font-style: inherit; color: #000000;';
const ids = new Set(['27faceb', 'cfa3ee1', '26ada16', '8623cf2']);

export function validateLegalWidget(widget) {
  if (!widget || !ids.has(widget.id) || !Array.isArray(widget.blocks) || Object.keys(widget).some(k => !['id', 'blocks'].includes(k))) throw Error('Invalid legal widget');
  const walk = node => {
    if (!node || typeof node !== 'object' || Array.isArray(node)) throw Error('Invalid legal node');
    if (Object.hasOwn(node, 'text')) {
      if (typeof node.text !== 'string' || Object.keys(node).length !== 1) throw Error('Invalid legal text');
      return;
    }
    if (Object.keys(node).some(k => !['tag', 'attrs', 'children'].includes(k)) || !tags.has(node.tag) || !node.attrs || typeof node.attrs !== 'object' || Array.isArray(node.attrs) || !Array.isArray(node.children)) throw Error('Invalid legal element');
    for (const [name, value] of Object.entries(node.attrs)) {
      if (node.tag !== 'span' || name !== 'style' || value !== spanStyle) throw Error('Unsupported legal attribute');
    }
    if (node.tag === 'br' && node.children.length) throw Error('Invalid legal line break');
    node.children.forEach(walk);
  };
  widget.blocks.forEach(walk);
}
