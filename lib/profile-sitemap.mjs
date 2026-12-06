// Add only profile URLs whose saved canonical exactly matches a known route.
// The current index already references page-sitemap.xml on the public origin;
// it does not need a new, potentially nonexistent public sitemap URL.
const ORIGIN = 'https://nafsihealth.com';
const PATHS = ['/therapist-profile/', '/ar/المعالج/'];
const START = '\t<!-- BEGIN NEXT THERAPIST PROFILES -->';
const END = '\t<!-- END NEXT THERAPIST PROFILES -->';
// These were explicitly retired in the QA plan; retain every other entry.
const RETIRED = new Set(['https://nafsihealth.com/sample-page/', 'https://nafsihealth.com/meta-pixel-test/']);

function removeRetiredEntries(xml) {
  return xml.replace(/^[\t ]*<url>\s*<loc>([^<]+)<\/loc>(?:(?!<url>|<\/url>)[\s\S])*<\/url>\r?\n/gm,
    (entry, loc) => RETIRED.has(loc) ? '' : entry);
}

const escapeXml = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');

export async function updateProfileSitemap(xml, routes, readPage) {
  if (typeof xml !== 'string' || typeof readPage !== 'function' || !routes || typeof routes !== 'object') throw new TypeError('Invalid sitemap input');
  const start = xml.indexOf(START), end = xml.indexOf(END);
  if ((start === -1) !== (end === -1) || (start !== -1 && (end < start || xml.indexOf(START, start + START.length) !== -1 || xml.indexOf(END, end + END.length) !== -1))) throw new Error('Invalid generated sitemap markers');
  const base = removeRetiredEntries(start === -1 ? xml : xml.slice(0, start) + xml.slice(end + END.length + (xml[end + END.length] === '\n' ? 1 : 0)));
  const close = '</urlset>';
  const closeIndex = base.indexOf(close);
  if (!base.includes('<urlset ') || closeIndex === -1 || base.indexOf(close, closeIndex + close.length) !== -1) throw new Error('Unexpected page sitemap');
  const entries = Object.entries(routes).filter(([route]) => PATHS.some(path => route.startsWith(`${path}?`)));
  if (!entries.length) throw new Error('No saved therapist profiles');
  const locations = [];
  for (const [route, key] of entries) {
    const [path, query] = route.split('?');
    if (!PATHS.includes(path) || !/^id=[A-Za-z0-9_-]{1,128}$/.test(query) || route !== `${path}?${query}`) throw new Error(`Invalid profile route: ${route}`);
    const page = await readPage(key);
    const canonicals = page.head?.filter(item => item.tag === 'link' && item.attrs?.rel === 'canonical');
    if (canonicals?.length !== 1 || typeof canonicals[0].attrs.href !== 'string') throw new Error(`Missing or ambiguous canonical: ${route}`);
    const location = canonicals[0].attrs.href;
    let url;
    try { url = new URL(location); } catch { throw new Error(`Invalid canonical: ${route}`); }
    if (url.origin !== ORIGIN || url.username || url.password || url.hash || decodeURIComponent(url.pathname) !== path || url.search !== `?${query}`) throw new Error(`Mismatched canonical: ${route}`);
    locations.push(location);
  }
  locations.sort();
  if (new Set(locations).size !== locations.length || locations.some(location => base.includes(`<loc>${escapeXml(location)}</loc>`))) throw new Error('Duplicate therapist canonical');
  const generated = `${START}\n${locations.map(location => `\t<url><loc>${escapeXml(location)}</loc></url>`).join('\n')}\n${END}\n`;
  return base.slice(0, closeIndex) + generated + base.slice(closeIndex);
}
