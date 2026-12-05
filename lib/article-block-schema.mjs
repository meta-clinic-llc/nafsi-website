// Deliberately limited to the markup currently present in imported articles.
export const articleAttributes = {
  p: new Set(['class']), h3: new Set(['class']), ul: new Set(['class']),
  ol: new Set(['class', 'start']), li: new Set(), strong: new Set(),
  span: new Set(['style']), br: new Set(),
};
const supportedStyle = 'box-sizing: border-box; margin: 0px; padding: 0px;';

export function validateArticleBlocks(blocks) {
  if (!Array.isArray(blocks)) throw new Error('Invalid article blocks');
  function validate(node) {
    if (!node || typeof node !== 'object' || Array.isArray(node)) throw new Error('Invalid article node');
    if (Object.hasOwn(node, 'text')) {
      if (typeof node.text !== 'string' || Object.keys(node).length !== 1) throw new Error('Invalid article text');
      return;
    }
    if (Object.keys(node).some(k => !['tag', 'attrs', 'children'].includes(k)) ||
        !Object.hasOwn(articleAttributes, node.tag) || !node.attrs || typeof node.attrs !== 'object' || Array.isArray(node.attrs) || !Array.isArray(node.children)) {
      throw new Error('Invalid article element');
    }
    for (const [name, value] of Object.entries(node.attrs)) {
      if (!articleAttributes[node.tag].has(name) || typeof value !== 'string') throw new Error('Invalid article attribute');
      if (name === 'style' && value !== supportedStyle) throw new Error('Invalid article style');
    }
    if (node.tag === 'br' && node.children.length) throw new Error('Invalid article line break');
    for (const child of node.children) validate(child);
  }
  blocks.forEach(validate);
}
