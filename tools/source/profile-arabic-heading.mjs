// Migrate the four simple Arabic profile name/title fields while retaining
// their wrappers and whitespace. Fail if an upstream widget gains markup.
import { parseFragment } from 'parse5';

const blank = n => n.nodeName === '#text' && !n.value.trim();
const text = node => {
  if (node.childNodes.some(child => child.nodeName !== '#text')) throw new Error('Unexpected nested profile title');
  return node.childNodes.map(child => child.value).join('');
};
function outer(html, tag) {
  if (typeof html !== 'string') throw new Error('Missing Arabic profile title fragment');
  const nodes = parseFragment(html).childNodes;
  const significant = nodes.filter(n => !blank(n));
  if (significant.length !== 1 || significant[0].tagName !== tag) throw new Error('Unexpected Arabic profile title wrapper');
  const index = nodes.indexOf(significant[0]);
  return { before: nodes.slice(0, index).map(n => n.value).join(''), node: significant[0], after: nodes.slice(index + 1).map(n => n.value).join('') };
}
export function arabicName(html, tag) {
  if (!['h1', 'h2'].includes(tag)) throw new Error('Unexpected Arabic profile heading level');
  const {before, node, after} = outer(html, tag);
  if (node.attrs.length !== 1 || node.attrs[0].name !== 'class' || node.attrs[0].value !== 'elementor-heading-title elementor-size-default') throw new Error('Unexpected Arabic profile heading attributes');
  return {before, after, text: text(node)};
}
export function arabicRole(html) {
  const {before, node, after} = outer(html, 'p');
  const [space, code] = node.childNodes;
  if (node.attrs.length || node.childNodes.length !== 2 || space.nodeName !== '#text' || space.value !== '\u00a0' || code.tagName !== 'code') throw new Error('Unexpected Arabic profile role');
  const attrs = Object.fromEntries(code.attrs.map(a => [a.name, a.value]));
  if (code.attrs.length !== 2 || !/^\d+$/.test(attrs['data-start'] ?? '') || !/^\d+$/.test(attrs['data-end'] ?? '')) throw new Error('Unexpected Arabic profile role attributes');
  return {before, after, text: text(code), start: attrs['data-start'], end: attrs['data-end']};
}
export function migrateArabicProfileHeadings(data) {
  const output = { ...data, nameDesktop: arabicName(data.html_bbdda5c,'h1'), nameMobile: arabicName(data.html_1a7542c,'h2'), roleDesktop: arabicRole(data.html_6538bde), roleMobile: arabicRole(data.html_7043e1b) };
  for (const field of ['html_bbdda5c','html_1a7542c','html_6538bde','html_7043e1b']) delete output[field];
  return output;
}
export function migrateArabicProfileHeadingTemplate(name, source) {
  if (name !== 'WpPage2449') return source;
  for (const [id, field, type] of [['bbdda5c','nameDesktop','h1'], ['1a7542c','nameMobile','h2'], ['6538bde','roleDesktop','role'], ['7043e1b','roleMobile','role']]) {
    const marker = ` dangerouslySetInnerHTML={{ __html: p.html_${id} }} />`;
    const lines = source.split('\n').filter(line => line.includes(`data-id={"${id}"}`) && line.endsWith(marker));
    if (lines.length !== 1) throw new Error(`Unexpected Arabic profile title template ${id}`);
    source = source.replace(lines[0], lines[0].slice(0,-marker.length) + `><ArabicProfileHeading value={p.${field}} type="${type}" /></div>`);
  }
  return source;
}
