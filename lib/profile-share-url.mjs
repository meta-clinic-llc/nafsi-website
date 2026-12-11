// The WordPress template's Open Graph URL points to the generic profile page,
// even when a specific therapist is displayed. Use the existing, profile-
// specific canonical URL for sharing, without trusting the request Host header.
export function fixProfileShareUrl(page) {
  if (!['WpPage1437', 'WpPage2449'].includes(page.template)) return page;
  const route = page.route;
  if (typeof route !== 'string' || !route.includes('?id=')) return page;

  const canonical = page.head.find(item => item.tag === 'link' && item.attrs?.rel === 'canonical')?.attrs?.href;
  let url, routeUrl, samePath;
  try {
    url = new URL(canonical);
    routeUrl = new URL(route, 'https://nafsihealth.com');
    samePath = decodeURIComponent(url.pathname) === decodeURIComponent(routeUrl.pathname);
  } catch { return page; }
  if (url.origin !== 'https://nafsihealth.com' || !samePath || !url.searchParams.get('id') ||
      url.searchParams.get('id') !== routeUrl.searchParams.get('id')) return page;

  for (const item of page.head) {
    if (item.tag === 'meta' && item.attrs?.property === 'og:url') item.attrs.content = canonical;
  }
  return page;
}
