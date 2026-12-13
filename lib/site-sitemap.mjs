import routes from '../content/site/routes.json' with { type: 'json' };
import { loadPage, resolve } from './pages.mjs';
import { canonicalSiteHref, siteOrigin } from './therapist-urls.mjs';
import { publishedCmsRoutes } from './cms-content.mjs';

export async function sitemapEntries() {
  const entries = new Map();
  for (const route of Object.keys(routes)) {
    const url = new URL(canonicalSiteHref(route), siteOrigin);
    const found = resolve(url.pathname, url.searchParams);
    if (found.status !== 200 || !found.key) continue;
    const page = await loadPage(found.key);
    const canonical = page.head.find(item => item.tag === 'link' && item.attrs?.rel === 'canonical')?.attrs.href;
    if (canonical !== url.href || url.origin !== siteOrigin || url.search || url.hash) throw new Error(`Invalid sitemap canonical: ${route}`);
    const alternates = page.head.filter(item => item.tag === 'link' && item.attrs?.rel === 'alternate' && item.attrs.hreflang).map(item => ({ language: item.attrs.hreflang, href: item.attrs.href }));
    for (const alternate of alternates) {
      const target = new URL(alternate.href);
      if (target.origin !== siteOrigin || target.search || target.hash || resolve(target.pathname, target.searchParams).status !== 200) throw new Error(`Invalid sitemap alternate: ${alternate.href}`);
    }
    entries.set(canonical, { url: canonical, alternates });
  }
  for (const document of await publishedCmsRoutes()) {
    const url = new URL(document.route, siteOrigin).href;
    if (!entries.has(url)) entries.set(url, { url, alternates: [{ language: document.locale, href: url }, ...(document.locale === 'en' ? [{ language: 'x-default', href: url }] : [])] });
  }
  return [...entries.values()].sort((first, second) => first.url.localeCompare(second.url));
}

const escapeXml = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll("'", '&apos;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export async function siteSitemap() {
  const entries = await sitemapEntries();
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + entries.map(entry => `  <url><loc>${escapeXml(entry.url)}</loc>${entry.alternates.map(alternate => `<xhtml:link rel="alternate" hreflang="${escapeXml(alternate.language)}" href="${escapeXml(alternate.href)}"/>`).join('')}</url>`).join('\n') + '\n</urlset>\n';
}
