// Extract only the name and professional title already visible on each page.
// This runs when generating site data, not in the request path.
import { parseFragment } from 'parse5';

const descendants = node => [node, ...(node.childNodes || []).flatMap(descendants)];
const textContent = node => node.nodeName === '#text' ? node.value : (node.childNodes || []).map(textContent).join('');
const attribute = (node, name) => node.attrs?.find(attr => attr.name === name)?.value;
const structuredText = node => typeof node?.text === 'string' ? node.text : (node?.children || []).map(structuredText).join('');
const clean = value => typeof value === 'string' ? value.replace(/\s+/gu, ' ').trim() : '';

export function extractProfileMetadata(page) {
  if (!['WpPage1437', 'WpPage2449'].includes(page.template) || typeof page.route !== 'string') return null;
  let route;
  try { route = new URL(page.route, 'https://nafsihealth.com'); } catch { return null; }
  if (!route.searchParams.get('id')) return null;
  let name, role;
  if (page.locale === 'ar') {
    name = clean(page.data?.nameDesktop?.text);
    role = clean(page.data?.roleDesktop?.text);
  } else if (page.locale === 'en' && Array.isArray(page.data?.heroDesktop)) {
    name = clean(structuredText(page.data.heroDesktop.find(section => section.name === 'name')?.node));
    role = clean(structuredText(page.data.heroDesktop.find(section => section.name === 'title')?.node));
  } else if (page.locale === 'en' && typeof page.data?.html_8ce21c8 === 'string') {
    const nodes = descendants(parseFragment(page.data.html_8ce21c8));
    const heading = nodes.find(node => node.tagName === 'h1');
    const roleNode = nodes.find(node => attribute(node, 'data-id') === '6538bde');
    name = heading && clean(textContent(heading));
    role = roleNode && clean(textContent(roleNode));
  }
  return name && role ? { name, role } : null;
}
