import { parse } from 'parse5';

const attribute = (node, name) => node.attrs?.find(item => item.name === name)?.value;
const descendants = node => [node, ...(node.childNodes || []).flatMap(descendants)];
const text = node => ['script', 'style'].includes(node.tagName) ? '' : node.value || (node.childNodes || []).map(text).join('');
const clean = value => value.replace(/\s+/g, ' ').trim();

export function inspectPublicDocument(html, path) {
  const nodes = descendants(parse(html));
  const byId = new Map(nodes.filter(node => attribute(node, 'id')).map(node => [attribute(node, 'id'), node]));
  const label = node => attribute(node, 'aria-label') || (attribute(node, 'aria-labelledby') || '').split(/\s+/).map(id => text(byId.get(id) || {})).join('') || text(node) || descendants(node).filter(child => child.tagName === 'img').map(child => attribute(child, 'alt') || '').join('') || attribute(node, 'title') || '';
  const issues = [];
  const ids = new Set();
  const links = [];
  const assets = new Set();
  const images = [];
  for (const node of nodes) {
    const id = attribute(node, 'id');
    if (id && ids.has(id)) issues.push({ code: 'duplicate-id', value: id });
    if (id) ids.add(id);
    if (node.tagName === 'img') {
      const src = attribute(node, 'src');
      const alt = attribute(node, 'alt');
      images.push({ src, alt, loading: attribute(node, 'loading') || 'eager' });
      if (alt === undefined) issues.push({ code: 'missing-alt', value: src });
    }
    if (node.tagName === 'a') {
      const href = attribute(node, 'href');
      if (href) {
        links.push({ href, label: clean(label(node)) });
        if (!clean(label(node))) issues.push({ code: 'unnamed-link', value: href });
      }
    }
    if (node.tagName === 'button' && !clean(label(node))) issues.push({ code: 'unnamed-button', value: attribute(node, 'class') });
    if (['img', 'script', 'video', 'source'].includes(node.tagName)) {
      const src = attribute(node, 'src');
      if (src && !src.startsWith('data:')) assets.add(src);
    }
    if (node.tagName === 'link' && ['stylesheet', 'preload'].includes(attribute(node, 'rel'))) {
      const href = attribute(node, 'href');
      if (href) assets.add(href);
    }
  }
  return { path, title: clean(text(nodes.find(node => node.tagName === 'title') || {})), ids: [...ids], links, images, assets: [...assets], issues };
}

export function localTarget(href, path, origin) {
  const target = new URL(href, new URL(path, origin));
  if (!['https:', 'http:'].includes(target.protocol) || ![new URL(origin).origin, 'https://nafsihealth.com', 'https://www.nafsihealth.com'].includes(target.origin)) return null;
  return { path: target.pathname + target.search, fragment: target.hash ? decodeURIComponent(target.hash.slice(1)) : '' };
}
