// Preserve the therapist id when navigating between existing profile translations.
export function profileLanguageHref(href, pathname, id, hasProfile) {
  let path;
  try { path = decodeURIComponent(pathname).replace(/\/+$/, '') + '/'; }
  catch { return href; }
  const target = path === '/therapist-profile/' ? 'ar' : path === '/ar/المعالج/' ? 'en' : null;
  if (!target || !id || !href || !hasProfile(id, target)) return href;
  const link = new URL(href, 'http://local');
  if (link.origin !== 'http://local') return href;
  link.searchParams.set('id', id);
  return link.pathname + link.search + link.hash;
}
