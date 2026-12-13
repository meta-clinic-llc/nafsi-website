// Keep the imported markup intact while accepting a small, explicit set of
// content elements for future native article editing.
export const articleAttributes = {
  p: new Set(['class']), h2: new Set(['class']), h3: new Set(['class']), ul: new Set(['class']),
  ol: new Set(['class', 'start']), li: new Set(), strong: new Set(),
  span: new Set(['style']), br: new Set(),
  a: new Set(['href', 'title', 'class']),
  img: new Set(['src', 'alt', 'class', 'width', 'height', 'loading', 'decoding']),
};
const supportedStyle = 'box-sizing: border-box; margin: 0px; padding: 0px;';

function validLink(value) {
  // Browsers strip controls from URLs before interpreting their scheme.
  if (!value || /[\u0000-\u0020\u007f\\]/.test(value) || value.startsWith('//')) return false;
  try {
    const base = new URL('https://nafsi.invalid/');
    const url = new URL(value, base);
    if (!['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol)) return false;
    if (url.username || url.password) return false;
    return true;
  } catch { return false; }
}

function validImage(value) {
  // Media must already be local; remote tracking and arbitrary data URLs are
  // not appropriate for an editable content block.
  return /^\/(?:wp-content\/uploads|vendor)\/[A-Za-z0-9_~!$&'()+,;=@%./-]+$/.test(value)
    && !/%(?:2e|2f|5c)/i.test(value)
    && !value.split('/').some(part => part === '.' || part === '..');
}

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
    if (node.tag === 'a' && !validLink(node.attrs.href)) throw new Error('Invalid article link');
    if (node.tag === 'img') {
      if (!validImage(node.attrs.src ?? '') || typeof node.attrs.alt !== 'string') throw new Error('Invalid article image');
      if (['width', 'height'].some(name => name in node.attrs && !/^[1-9]\d{0,4}$/.test(node.attrs[name]))) throw new Error('Invalid article image dimensions');
      if ('loading' in node.attrs && !['lazy', 'eager'].includes(node.attrs.loading)) throw new Error('Invalid article image loading');
      if ('decoding' in node.attrs && !['async', 'sync', 'auto'].includes(node.attrs.decoding)) throw new Error('Invalid article image decoding');
    }
    if (['br', 'img'].includes(node.tag) && node.children.length) throw new Error('Invalid article void element');
    for (const child of node.children) validate(child);
  }
  blocks.forEach(validate);
}
