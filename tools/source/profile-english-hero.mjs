// Convert the English therapist hero, preserving WordPress wrappers and spacing.
// Unknown markup is rejected during generation rather than silently discarded.
import { parseFragment } from 'parse5';

const tags = new Set(['div', 'h1', 'h2', 'p', 'span', 'svg', 'path', 'a']);
const attrs = new Set(['class', 'data-id', 'data-element_type', 'data-e-type', 'data-widget_type', 'xmlns', 'width', 'height', 'viewBox', 'fill', 'd', 'href', 'aria-hidden']);
const names = {
  bbdda5c: 'name', '6538bde': 'title', ecd9f1e: 'details', c4666e2: 'booking',
  '1a7542c': 'name', '7043e1b': 'title', ce0e9b2: 'details'
};
function convert(node) {
  if (node.nodeName === '#text') return { text: node.value };
  if (!tags.has(node.tagName)) throw new Error(`Unexpected therapist hero node: ${node.nodeName}`);
  const attributes = {};
  for (const {name, value} of node.attrs) {
    if (!attrs.has(name) || Object.hasOwn(attributes, name)) throw new Error(`Unexpected therapist hero attribute: ${name}`);
    attributes[name] = value;
  }
  return { tag: node.tagName, attributes, children: (node.childNodes ?? []).map(convert) };
}
export function profileEnglishHero(html) {
  if (typeof html !== 'string') throw new Error('Missing English therapist hero');
  const seen = new Set();
  return parseFragment(html).childNodes.map(node => {
    if (node.nodeName === '#text') {
      if (node.value.trim()) throw new Error('Unexpected top-level hero text');
      return { text: node.value };
    }
    const id = node.attrs?.find(a => a.name === 'data-id')?.value;
    const name = names[id];
    if (!name || seen.has(id)) throw new Error(`Unexpected therapist hero section: ${id}`);
    seen.add(id);
    return { name, node: convert(node) };
  });
}
export function migrateEnglishProfileHeroData(data) {
  const output = { ...data, heroDesktop: profileEnglishHero(data.html_8ce21c8), heroMobile: profileEnglishHero(data.html_87bbe03) };
  delete output.html_8ce21c8; delete output.html_87bbe03;
  return output;
}
export function migrateEnglishProfileHeroTemplate(name, source) {
  if (name !== 'WpPage1437') return source;
  for (const [id, field] of [['8ce21c8', 'heroDesktop'], ['87bbe03', 'heroMobile']]) {
    const marker = ` dangerouslySetInnerHTML={{ __html: p.html_${id} }} />`;
    const lines = source.split('\n').filter(line => line.includes(`data-id={"${id}"}`) && line.endsWith(marker));
    if (lines.length !== 1) throw new Error(`Unexpected English therapist hero template: ${id}`);
    source = source.replace(lines[0], lines[0].slice(0, -marker.length) + `><TherapistHero sections={p.${field}} /></div>`);
  }
  return source;
}
