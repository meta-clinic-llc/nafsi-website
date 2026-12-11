// Convert the known therapist biography widgets into named structured sections.
// Reject unexpected imported elements or attributes instead of discarding them.
import { parseFragment } from 'parse5';

const sectionNames = {
  '94d2551': 'aboutHeading', '54cfb40': 'about',
  '0e3c53d': 'educationHeading', '0d8a486': 'education',
  '19b0b11': 'specialtiesHeading', 'd184b9b': 'specialties',
  'caa0b0c': 'experienceHeading', '528e5a7': 'experience',
  '6e63b01': 'reviewsHeading', '0e7f002': 'reviews'
};
const tags = new Set(['div','span','svg','path','p','figure','img','h4','ul','li']);
const attrs = new Set(['class','data-id','data-element_type','data-e-type','data-widget_type','xmlns','width','height','viewBox','fill','d','stroke','stroke-width','stroke-linecap','stroke-linejoin','loading','decoding','src','alt']);

function convert(node) {
  if (node.nodeName === '#text') return { text: node.value };
  if (!tags.has(node.tagName)) throw new Error(`Unexpected therapist biography node: ${node.nodeName}`);
  const attributes = {};
  for (const { name, value } of node.attrs) {
    if (!attrs.has(name) || Object.hasOwn(attributes, name)) throw new Error(`Unexpected therapist biography attribute: ${name}`);
    attributes[name] = value;
  }
  return { tag: node.tagName, attributes, children: (node.childNodes ?? []).map(convert) };
}
export function profileBody(html) {
  if (typeof html !== 'string') throw new Error('Missing therapist biography fragment');
  const seen = new Set();
  return parseFragment(html).childNodes.map(node => {
    if (node.nodeName === '#text') {
      if (node.value.trim()) throw new Error('Unexpected top-level biography text');
      return { text: node.value };
    }
    const id = node.attrs?.find(a => a.name === 'data-id')?.value;
    const name = sectionNames[id];
    if (!name || seen.has(id)) throw new Error(`Unexpected therapist biography section: ${id}`);
    seen.add(id);
    return { name, node: convert(node) };
  });
}
export function migrateProfileBodyData(data) {
  const result = { ...data, biographySections: profileBody(data.html_e92afb6) };
  delete result.html_e92afb6;
  return result;
}
export function migrateProfileBodyTemplate(name, source) {
  if (!['WpPage1437', 'WpPage2449'].includes(name)) return source;
  const marker = ' dangerouslySetInnerHTML={{ __html: p.html_e92afb6 }} />';
  const lines = source.split('\n').filter(line => line.includes('data-id={"e92afb6"}') && line.endsWith(marker));
  if (lines.length !== 1) throw new Error(`Unexpected therapist biography template ${name}`);
  return source.replace(lines[0], lines[0].slice(0, -marker.length) + '><TherapistBiography sections={p.biographySections} /></div>');
}
