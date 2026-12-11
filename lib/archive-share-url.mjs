// These saved archive pages have a page-specific canonical but an Open Graph
// URL for page one. Only correct the four verified saved routes, and only when
// both URLs match the expected public WordPress addresses.
const origin = 'https://nafsihealth.com';
const archiveRoutes = new Set([
  '/author/nareman/page/2/',
  '/ar/author/nareman/page/2/',
  '/category/blogs/page/2/',
  '/ar/category/المدونات/page/2/',
]);

export function fixArchiveShareUrl(page) {
  if (!page || !archiveRoutes.has(page.route) || !Array.isArray(page.head)) return page;
  const canonical = page.head.filter(item => item.tag === 'link' && item.attrs?.rel === 'canonical');
  const shares = page.head.filter(item => item.tag === 'meta' && item.attrs?.property === 'og:url');
  if (canonical.length !== 1 || shares.length !== 1) return page;
  try {
    const expectedPage = new URL(page.route, origin).href;
    const expectedFirst = new URL(page.route.replace(/page\/2\/$/, ''), origin).href;
    if (new URL(canonical[0].attrs.href).href === expectedPage &&
        new URL(shares[0].attrs.content).href === expectedFirst) {
      shares[0].attrs.content = canonical[0].attrs.href;
    }
  } catch { /* Keep metadata unchanged when it cannot be verified. */ }
  return page;
}
