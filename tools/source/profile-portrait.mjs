// Convert the two captured shortcode fragments into structured content. Refuse
// unfamiliar markup rather than silently dropping content from a future import.
import { parseFragment } from 'parse5';

const whitespace = node => node.nodeName === '#text' && !node.value.trim();
export function portraitData(html) {
  if (typeof html !== 'string') throw new Error('Missing profile portrait fragment');
  const nodes = parseFragment(html).childNodes;
  const roots = nodes.filter(node => !whitespace(node));
  const wrapper = roots[0];
  if (roots.length !== 1 || wrapper?.tagName !== 'div' || wrapper.attrs.length !== 1 || wrapper.attrs[0].name !== 'class' || wrapper.attrs[0].value !== 'elementor-shortcode') throw new Error('Unexpected profile portrait wrapper');
  let imageCount = 0;
  const children = wrapper.childNodes.map(node => {
    if (node.nodeName === '#text') return { type: 'text', value: node.value };
    if (node.tagName !== 'img' || node.childNodes.length || ++imageCount > 1) throw new Error('Unexpected profile portrait child');
    const attrs = Object.fromEntries(node.attrs.map(a => [a.name, a.value]));
    if (node.attrs.length !== 5 || Object.keys(attrs).sort().join(',') !== 'alt,class,decoding,loading,src' || attrs.class !== 'therapist-profile-img' || attrs.loading !== 'lazy' || attrs.decoding !== 'async' || !attrs.src.startsWith('/vendor/') || !attrs.alt) throw new Error('Unexpected profile portrait attributes');
    return { type: 'image', src: attrs.src, alt: attrs.alt };
  });
  const wrapperIndex = nodes.indexOf(wrapper);
  return { before: nodes.slice(0, wrapperIndex).map(node => node.value).join(''), children, after: nodes.slice(wrapperIndex + 1).map(node => node.value).join('') };
}

export function migratePortraitData(data) {
  const migrated = { ...data, portraitDesktop: portraitData(data.html_b295dda), portraitMobile: portraitData(data.html_4fe81a3) };
  delete migrated.html_b295dda;
  delete migrated.html_4fe81a3;
  return migrated;
}

export function migratePortraitTemplate(name, source) {
  if (!['WpPage1437', 'WpPage2449'].includes(name)) return source;
  for (const [id, field] of [['b295dda','portraitDesktop'], ['4fe81a3','portraitMobile']]) {
    const marker = ` dangerouslySetInnerHTML={{ __html: p.html_${id} }} />`;
    const before = source.split('\n').filter(line => line.includes(`data-id={"${id}"}`) && line.endsWith(marker));
    if (before.length !== 1) throw new Error(`Unexpected profile portrait template ${name}/${id}`);
    source = source.replace(before[0], before[0].slice(0, -marker.length) + `><TherapistPortrait value={p.${field}} /></div>`);
  }
  return source;
}
