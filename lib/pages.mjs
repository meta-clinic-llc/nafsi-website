// Route resolution for the catch-all page, following WordPress behaviour:
// known pages render, a few URLs redirect, everything else is WordPress's
// "Page not found" page with status 404.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fixProfileShareUrl } from "./profile-share-url.mjs";
import { applyProfileMetadata } from "./profile-metadata.mjs";
import { fixArchiveShareUrl } from "./archive-share-url.mjs";
import { localizeArabicProfileYears } from "./profile-arabic-years.mjs";

const directory = join(process.cwd(), "content", "site");
const routes = JSON.parse(await readFile(join(directory, "routes.json"), "utf8"));
const arabicHome = "/ar/%d8%a7%d9%84%d8%b1%d8%a6%d9%8a%d8%b3%d9%8a%d8%a9/";
const redirects = { "/ar/": arabicHome, "/sitemap.xml": "/sitemap_index.xml", "/therapists": "/therapists/" };
const missing = { en: "/__nafsi-missing__/", ar: "/ar/__nafsi-missing__/" };
// QA explicitly requires these two WordPress test pages to be unavailable on
// the new site, even while their archived source remains in the route index.
const retiredTestPages = new Set(["/sample-page/", "/meta-pixel-test/"]);

const encodePath = path => path.split("/").map(s => encodeURIComponent(s).replace(/%[0-9A-F]{2}/g, m => m.toLowerCase())).join("/");

export function resolve(pathname, searchParams) {
  let path;
  try { path = decodeURIComponent(pathname); } catch { return { status: 400 }; }
  const raw = path;
  path = path.replace(/\/+$/, "") + "/";
  if (retiredTestPages.has(path)) {
    return { key: routes[missing.en], status: 410, path: encodePath(path) };
  }
  if (redirects[raw] || redirects[path]) return { redirect: redirects[raw] ?? redirects[path] };
  // Profile pages are keyed by ?id=; other query strings don't change the page.
  const id = searchParams.get("id");
  if (id && (path === "/therapist-profile/" || path === "/ar/المعالج/") && !routes[`${path}?id=${id}`]) {
    const locale = path.startsWith("/ar/") ? "ar" : "en";
    return { key: routes[missing[locale]], status: 404, path: encodePath(path) };
  }
  const key = (id && routes[`${path}?id=${id}`]) || routes[path];
  if (key) return { key, status: Object.values(missing).includes(path) ? 404 : 200 };
  const locale = path.startsWith("/ar/") ? "ar" : "en";
  return { key: routes[missing[locale]], status: 404, path: encodePath(path) };
}

export function hasTherapistProfile(id, locale) {
  const path = locale === 'ar' ? '/ar/المعالج/' : '/therapist-profile/';
  return Boolean(routes[`${path}?id=${id}`]);
}

export async function loadPage(key) {
  return localizeArabicProfileYears(applyProfileMetadata(fixProfileShareUrl(fixArchiveShareUrl(JSON.parse(await readFile(join(directory, "pages", `${key}.json`), "utf8"))))));
}
