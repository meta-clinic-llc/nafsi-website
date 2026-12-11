// Extract the 24/7 care section's copy without changing its existing theme
// wrappers. Fail closed if the source structure changes during regeneration.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseFragment } from 'parse5';
import HomeCareCopy, { careFields } from '../../components/core/HomeCareCopy.mjs';
import { attr } from './page-model.mjs';

function signature(node) {
  if (node.nodeName === '#text') return /^[\t\n\r\f ]*$/.test(node.value) ? null : ['text', node.value];
  return [node.tagName, Object.fromEntries((node.attrs || []).map(a => [a.name, a.value]).sort((a, b) => a[0].localeCompare(b[0]))), (node.childNodes || []).map(signature).filter(Boolean)];
}

export function homeCareCopy(root, locale) {
  if (!['en', 'ar'].includes(locale)) throw Error('Unsupported homepage locale');
  const found = new Map();
  const expected = new Map(Object.entries(careFields).map(([field, definition]) => [typeof definition.id === 'string' ? definition.id : definition.id[locale], field]));
  function visit(node) {
    const id = attr(node, 'data-id');
    if (expected.has(id)) {
      if (found.has(id)) throw Error(`Duplicate care widget ${id}`);
      found.set(id, node);
    }
    for (const child of node.childNodes || []) visit(child);
  }
  visit(root);
  if (found.size !== expected.size) throw Error('Missing homepage care widget');
  const copy = {};
  for (const [id, field] of expected) {
    const node = found.get(id);
    const tag = careFields[field].type === 'heading.default' ? 'h2' : 'p';
    const children = (node.childNodes || []).filter(n => n.nodeName !== '#text' || !/^[\t\n\r\f ]*$/.test(n.value));
    if (!children.length || children.some(child => child.tagName !== tag)) throw Error(`Unexpected care paragraphs ${id}`);
    copy[field] = children.map(child => child.childNodes.map(part => {
      if (part.nodeName === '#text') return part.value;
      if (part.tagName === 'br' && !part.attrs.length) return null;
      throw Error(`Unexpected care text structure ${id}`);
    }));
    const rendered = parseFragment(renderToStaticMarkup(React.createElement(HomeCareCopy, { locale, field, copy }))).childNodes[0];
    if (JSON.stringify(signature(node)) !== JSON.stringify(signature(rendered))) throw Error(`Care widget ${id} differs`);
  }
  return { copy, hook(node, { pad }) {
    const id = attr(node, 'data-id');
    const field = expected.get(id);
    if (field && found.get(id) === node) return `${pad}<HomeCareCopy locale={${JSON.stringify(locale)}} field={${JSON.stringify(field)}} copy={homeCareContent[${JSON.stringify(locale)}]} />`;
  } };
}
