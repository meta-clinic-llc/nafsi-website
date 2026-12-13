const safeHref = value => typeof value === 'string' && (/^\/(?!\/)/.test(value) || /^https?:\/\//.test(value) || /^mailto:[^\s]+$/.test(value)) ? value : null;
const plain = nodes => nodes.map(node => node.text ?? plain(node.children || [])).join('');

export function lexicalToBlocks(body) {
  function convert(node) {
    if (node.type === 'text') {
      let result = { text: node.text || '' };
      if (node.format & 1) result = { tag: 'strong', children: [result] };
      if (node.format & 2) result = { tag: 'em', children: [result] };
      return result;
    }
    const children = (node.children || []).map(convert);
    if (node.type === 'linebreak') return { tag: 'br', children: [] };
    if (node.type === 'link' || node.type === 'autolink') {
      const href = safeHref(node.fields?.url || node.url);
      if (!href) throw new Error('Links must be public HTTP(S), mailto or site-relative URLs.');
      return { tag: 'a', attrs: { href }, children };
    }
    if (node.type === 'heading') return { tag: ['h2', 'h3', 'h4'].includes(node.tag) ? node.tag : 'h2', children };
    if (node.type === 'paragraph' || node.type === 'quote') return { tag: 'p', children };
    if (node.type === 'list') return { tag: node.listType === 'number' ? 'ol' : 'ul', attrs: node.listType === 'number' ? { start: node.start || 1 } : {}, children };
    if (node.type === 'listitem') return { tag: 'li', children };
    if (node.type === 'horizontalrule') return { tag: 'p', children: [{ text: '—' }] };
    throw new Error('Unsupported article block: ' + node.type);
  }
  return (body?.root?.children || []).map(convert);
}

export function blocksToLexical(blocks) {
  const base = { direction: null, format: '', indent: 0, version: 1 };
  function inline(node, format = 0) {
    if (Object.hasOwn(node, 'text')) return [{ type: 'text', text: node.text, format, detail: 0, mode: 'normal', style: '', version: 1 }];
    if (node.tag === 'br') return [{ type: 'linebreak', version: 1 }];
    const children = (node.children || []).flatMap(child => inline(child, format | (node.tag === 'strong' ? 1 : node.tag === 'em' ? 2 : 0)));
    if (node.tag === 'a') return [{ ...base, type: 'link', fields: { linkType: 'custom', url: node.attrs.href, newTab: false }, children }];
    return children;
  }
  function convert(node) {
    if (Object.hasOwn(node, 'text')) return node.text.trim() ? [{ ...base, type: 'paragraph', children: inline(node) }] : [];
    if (node.tag === 'ul' || node.tag === 'ol') return [{ ...base, type: 'list', tag: node.tag, listType: node.tag === 'ol' ? 'number' : 'bullet', start: Number(node.attrs?.start || 1), children: (node.children || []).filter(child => child.tag === 'li').map((child, index) => ({ ...base, type: 'listitem', value: index + 1, children: inline(child) })) }];
    if (!plain(node.children || []).trim() && node.tag !== 'br') return [];
    return [{ ...base, type: /^h[1-6]$/.test(node.tag) ? 'heading' : 'paragraph', ...(/^h[1-6]$/.test(node.tag) ? { tag: node.tag === 'h1' ? 'h2' : node.tag } : {}), children: inline(node) }];
  }
  return { root: { ...base, type: 'root', children: blocks.flatMap(convert) } };
}
