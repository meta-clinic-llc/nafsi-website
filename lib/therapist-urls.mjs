import profiles from '../content/therapist-slugs.json' with { type: 'json' };

export const siteOrigin = 'https://nafsihealth.com';
export const therapistDirectories = { en: '/therapists/', ar: '/ar/المعالجون/' };
export const legacyProfilePaths = { en: '/therapist-profile/', ar: '/ar/المعالج/' };
// Arabic WordPress cards also link to the profile without the language prefix.
export function legacyProfileLocale(path) {
  const normalized = path.replace(/\/+$/, '') + '/';
  if (normalized === '/المعالج/' || normalized === legacyProfilePaths.ar) return 'ar';
  return normalized === legacyProfilePaths.en ? 'en' : null;
}
const byId = new Map(profiles.map(profile => [profile.id, profile]));
const bySlug = new Map(profiles.map(profile => [profile.slug, profile]));
if (byId.size !== profiles.length || bySlug.size !== profiles.length ||
    profiles.some(profile => !/^[0-9a-f]{24}$/.test(profile.id) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(profile.slug))) {
  throw new Error('Invalid or duplicate therapist slug registry');
}

export function therapistHref(id, locale = 'en') {
  const profile = typeof id === 'string' && byId.get(id.toLowerCase());
  return profile && therapistDirectories[locale] ? therapistDirectories[locale] + profile.slug + '/' : null;
}

export function profileForPath(path) {
  for (const [locale, directory] of Object.entries(therapistDirectories)) {
    if (!path.startsWith(directory)) continue;
    const slug = path.slice(directory.length).replace(/\/$/, '');
    if (bySlug.has(slug)) return { ...bySlug.get(slug), locale };
  }
  return null;
}

export function canonicalSiteHref(href) {
  if (typeof href !== 'string' || !/^(?:\/|https?:\/\/)/.test(href)) return href;
  let url, path;
  try { url = new URL(href, siteOrigin); path = decodeURIComponent(url.pathname); } catch { return href; }
  if (url.origin !== siteOrigin || url.username || url.password) return href;
  let destination;
  if (path.replace(/\/+$/, '') === '/ar/الرئيسية') destination = '/ar/';
  const locale = legacyProfileLocale(path);
  if (locale) {
    if (url.searchParams.getAll('id').length !== 1) return href;
    destination = therapistHref(url.searchParams.get('id'), locale);
    if (destination) url.searchParams.delete('id');
  }
  if (!destination) return href;
  return (href.startsWith('/') ? '' : siteOrigin) + destination + url.search + url.hash;
}
