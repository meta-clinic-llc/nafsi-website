// Route resolution for the catch-all page, following WordPress behaviour:
// known pages render, a few URLs redirect, everything else is WordPress's
// "Page not found" page with status 404.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fixProfileShareUrl } from "./profile-share-url.mjs";
import { applyProfileMetadata } from "./profile-metadata.mjs";
import { fixArchiveShareUrl } from "./archive-share-url.mjs";
import { localizeArabicProfileYears } from "./profile-arabic-years.mjs";
import { therapistHref, profileForPath, therapistDirectories, legacyProfilePaths, legacyProfileLocale } from "./therapist-urls.mjs";
import { applySiteSeo } from "./site-seo.mjs";

const directory = join(process.cwd(), "content", "site");
const routes = JSON.parse(await readFile(join(directory, "routes.json"), "utf8"));
const redirects = { "/ar/الرئيسية/": "/ar/", "/therapists": "/therapists/" };
const sitemapAliases = new Set(['/sitemap_index.xml', '/page-sitemap.xml', '/post-sitemap.xml', '/news-sitemap.xml', '/category-sitemap.xml', '/author-sitemap.xml']);
const missing = { en: "/__nafsi-missing__/", ar: "/ar/__nafsi-missing__/" };
// QA explicitly requires these two WordPress test pages to be unavailable on
// the new site, even while their archived source remains in the route index.
const retiredTestPages = new Set(["/sample-page/", "/meta-pixel-test/"]);

const encodePath = path => path.split("/").map(s => encodeURIComponent(s).replace(/%[0-9A-F]{2}/g, m => m.toLowerCase())).join("/");

export function resolve(pathname, searchParams) {
  let path;
  try { path = decodeURIComponent(pathname); } catch { return { status: 400 }; }
  const raw = path;
  if (sitemapAliases.has(path.replace(/\/$/, ''))) return { redirect: '/sitemap.xml' };
  path = path.replace(/\/+$/, "") + "/";
  if (retiredTestPages.has(path)) {
    return { key: routes[missing.en], status: 410, path: encodePath(path) };
  }
  if (redirects[raw] || redirects[path]) return { redirect: redirects[raw] ?? redirects[path] };
  if (path === '/ar/') return raw === '/ar' ? { redirect: '/ar/' } : { key: routes['/ar/الرئيسية/'], status: 200 };
  const legacyLocale = legacyProfileLocale(path);
  if (legacyLocale) {
    const ids = searchParams.getAll('id');
    if (ids.length > 1) return { status: 404 };
    const id = ids[0];
    if (!id) return { redirect: therapistDirectories[legacyLocale], dropId: true };
    const href = therapistHref(id, legacyLocale);
    return href && hasTherapistProfile(id.toLowerCase(), legacyLocale)
      ? { redirect: href, dropId: true }
      : { status: 404 };
  }
  const profile = profileForPath(path);
  if (profile) {
    const key = routes[legacyProfilePaths[profile.locale] + '?id=' + profile.id];
    if (!key) return { status: 404 };
    if (!raw.endsWith('/') || searchParams.has('id')) return { redirect: therapistHref(profile.id, profile.locale), dropId: true };
    return { key, status: 200, profileId: profile.id };
  }
  const key = routes[path];
  if (key) return { key, status: Object.values(missing).includes(path) ? 404 : 200 };
  const locale = path.startsWith("/ar/") ? "ar" : "en";
  return { key: routes[missing[locale]], status: 404, path: encodePath(path) };
}

export function hasTherapistProfile(id, locale) {
  const path = locale === 'ar' ? '/ar/المعالج/' : '/therapist-profile/';
  return Boolean(routes[`${path}?id=${id}`]);
}

export async function loadPage(key) {
  return applySiteSeo(localizeArabicProfileYears(applyProfileMetadata(fixProfileShareUrl(fixArchiveShareUrl(JSON.parse(await readFile(join(directory, "pages", `${key}.json`), "utf8")))))));
}
