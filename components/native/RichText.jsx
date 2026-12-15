import { createElement, Fragment } from 'react';
import Image from 'next/image';
import { mediaSrc } from '../../lib/native-media.mjs';

const tags = new Set(['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'em', 'span', 'br', 'a']);
function render(node, index) {
  if (Object.hasOwn(node, 'text')) return node.text;
  if (node.tag === 'img') return <Image key={index} src={mediaSrc(node.attrs.src)} alt={node.attrs.alt || ''} width={Number(node.attrs.width || 1024)} height={Number(node.attrs.height || 768)} sizes="(max-width:767px) 100vw, 960px" />;
  if (!tags.has(node.tag)) throw Error('Unsupported semantic content element: ' + node.tag);
  const attrs = Object.fromEntries(Object.entries(node.attrs || {}).filter(([key]) => ['href', 'title', 'start', 'data-paragraph-heading'].includes(key)));
  return createElement(node.tag, { ...attrs, key: index }, ...node.children.map(render));
}
export default function RichText({ blocks }) { return <Fragment>{blocks.map(render)}</Fragment>; }
