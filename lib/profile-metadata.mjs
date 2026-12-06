// Make share metadata specific without parsing HTML at request time.
// The data is taken from the visible heading and job title during generation.
import vendor from '../content/vendor.json' with { type: 'json' };

// Use only the original public HTTPS image URLs recorded in the existing asset
// manifest. Never construct an image URL under WordPress's host for /vendor/:
// that path belongs to the Next application, not the current live site.
const sourceByLocal = new Map();
for (const [source, local] of Object.entries(vendor)) {
  let url;
  try { url = new URL(source); } catch { continue; }
  if (url.protocol !== 'https:' || url.hostname !== 'nafsihealth-files-eu.s3.eu-central-1.amazonaws.com' || url.port || url.username || url.password || url.search || url.hash || !/^\/vendor\/[a-f0-9]{20}\.png$/.test(local) || !url.pathname.endsWith('.png')) continue;
  // Ambiguous source mapping is not safe for a profile photo.
  if (sourceByLocal.has(local) && sourceByLocal.get(local) !== source) sourceByLocal.set(local, null);
  else if (!sourceByLocal.has(local)) sourceByLocal.set(local, source);
}

function profileImage(page) {
  const desktop = page.data?.portraitDesktop?.children?.filter(node => node.type === 'image') || [];
  const mobile = page.data?.portraitMobile?.children?.filter(node => node.type === 'image') || [];
  if (desktop.length !== 1 || mobile.length !== 1 || desktop[0].src !== mobile[0].src || !desktop[0].alt || desktop[0].alt !== mobile[0].alt) return null;
  return sourceByLocal.get(desktop[0].src) || null;
}

// The English site is the default entry point. Reuse its existing alternate
// only when both profile translations and the canonical agree on the id and
// public origin; never manufacture an audit-domain canonical or a new route.
function addDefaultProfileAlternate(page) {
  if (!['en', 'ar'].includes(page.locale)) return;
  const links = page.head.filter(item => item.tag === 'link' && item.attrs?.rel === 'alternate');
  if (links.some(item => item.attrs?.hreflang === 'x-default')) return;
  const en = links.filter(item => item.attrs?.hreflang === 'en');
  const ar = links.filter(item => item.attrs?.hreflang === 'ar');
  const canonical = page.head.filter(item => item.tag === 'link' && item.attrs?.rel === 'canonical');
  if (en.length !== 1 || ar.length !== 1 || canonical.length !== 1) return;
  try {
    const route = new URL(page.route, 'https://nafsihealth.com');
    const english = new URL(en[0].attrs.href);
    const arabic = new URL(ar[0].attrs.href);
    const current = new URL(canonical[0].attrs.href);
    const id = route.searchParams.get('id');
    const onlyId = url => !url.hash && [...url.searchParams].length === 1 && url.searchParams.getAll('id').length === 1;
    if (!id || route.origin !== 'https://nafsihealth.com' ||
        english.origin !== route.origin || arabic.origin !== route.origin || current.origin !== route.origin ||
        ![route, english, arabic, current].every(onlyId) ||
        decodeURIComponent(english.pathname) !== '/therapist-profile/' ||
        decodeURIComponent(arabic.pathname) !== '/ar/المعالج/' ||
        [english, arabic, current].some(url => url.searchParams.get('id') !== id) ||
        current.href !== (page.locale === 'en' ? english.href : arabic.href) ||
        decodeURIComponent(route.pathname) !== decodeURIComponent(current.pathname)) return;
    page.head.push({ tag: 'link', attrs: { rel: 'alternate', hreflang: 'x-default', href: en[0].attrs.href } });
  } catch { /* Preserve existing metadata if its URLs cannot be verified. */ }
}

export function applyProfileMetadata(page) {
  const name = page.profileMetadata?.name;
  const role = page.profileMetadata?.role;
  if (!['WpPage1437', 'WpPage2449'].includes(page.template) ||
      typeof name !== 'string' || !name.trim() || typeof role !== 'string' || !role.trim() || !Array.isArray(page.head)) return page;
  const titleText = `${name.trim()} | Nafsi Health`;
  const description = `${name.trim()} — ${role.trim()} | Nafsi Health`;
  const title = page.head.find(item => item.tag === 'title');
  if (title) title.html = titleText;
  const upsert = (attr, key, value) => {
    const matches = page.head.filter(item => item.tag === 'meta' && item.attrs?.[attr] === key);
    if (matches.length) for (const item of matches) item.attrs.content = value;
    else page.head.push({ tag: 'meta', attrs: { [attr]: key, content: value } });
  };
  upsert('name', 'description', description);
  upsert('property', 'og:title', titleText);
  upsert('property', 'og:description', description);
  upsert('name', 'twitter:title', titleText);
  upsert('name', 'twitter:description', description);
  const image = profileImage(page);
  if (image) {
    upsert('property', 'og:image', image);
    upsert('name', 'twitter:image', image);
    // Remove dimensions/type belonging to WordPress's old generic image. Social
    // crawlers can inspect the selected portrait directly for its dimensions.
    page.head = page.head.filter(item => item.tag !== 'meta' || !['og:image:width', 'og:image:height', 'og:image:type', 'og:image:secure_url'].includes(item.attrs?.property));
    upsert('property', 'og:image:alt', name.trim());
    upsert('name', 'twitter:image:alt', name.trim());
  }
  addDefaultProfileAlternate(page);
  return page;
}
