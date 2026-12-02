import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { restoreFooter } from "./footer.mjs";
import { liveProfileRatings, liveDirectoryRatings } from "./therapist-ratings.mjs";
import { addDirectoryQueue } from "./directory-queue.mjs";
import { allEnglishTherapists } from "./all-therapists-en.mjs";
import { allArabicTherapists } from "./all-therapists-ar.mjs";
import { rewriteProfilePresentation } from "./profile-presentation.mjs";
import profiles from "../content/therapists.json" with { type: "json" };
import {
  getTherapist, getTherapistById, legacyProfileLocales, legacyProfilePaths,
  therapistDirectories, therapistPath, therapistSlugs,
} from "./therapists.mjs";

const pagesDirectory = join(process.cwd(), "content");
const routes = await readFile(join(pagesDirectory, "routes.json"), "utf8").then(JSON.parse);
const vendor = await readFile(join(pagesDirectory, "vendor.json"), "utf8")
  .then(JSON.parse)
  .catch(error => {
    if (error.code !== "ENOENT") throw error;
    return {};
  });
const vendorEntries = Object.entries(vendor).sort(([a], [b]) => b.length - a.length);
const documents = new Map();
const arabicLegacyPath = encodeURI("/المعالج/").slice(1, -1);
const archivedProfileLinks = new RegExp(
  `https?://(?:www\\.)?nafsihealth\\.com(/(?:therapist-profile|(?:ar/)?(?:المعالج|${arabicLegacyPath}))/)\\?id=([0-9a-f]{24})(?![0-9a-f])`,
  "gi",
);
const archivedCard = 'return `<a href="https://nafsihealth.com/therapist-profile/?id=${t.id}"';
const serializedSlugs = JSON.stringify(therapistSlugs);
const iconPaths = {
  "/wp-content/uploads/2025/04/Icon-Stroke-7.png": "/wp-content/uploads/2026/09/Icon-Stroke-16.svg",
  "/wp-content/uploads/2025/04/Vector-22.png": "/wp-content/uploads/2026/09/Vector-33.svg",
  "/wp-content/uploads/2025/04/Icon-Stroke-8.png": "/wp-content/uploads/2026/09/Icon-Stroke-18.svg",
  "/wp-content/uploads/2025/04/Icon-Stroke-9.png": "/wp-content/uploads/2026/09/Icon-Stroke-19.svg",
};

export function localizeVendor(source) {
  for (const [remote, local] of vendorEntries) {
    source = source.replaceAll(remote, local)
      .replaceAll(remote.replaceAll("&", "&amp;"), local)
      .replaceAll(remote.replaceAll("/", "\\/"), local.replaceAll("/", "\\/"));
  }
  return source;
}

export function resolvePage(requestUrl) {
  const path = decodeURIComponent(requestUrl.pathname).replace(/\/+$/, "") + "/";
  if (path === "/sample-page/" || path === "/meta-pixel-test/") return { status: 410 };
  const legacyLocale = legacyProfileLocales.get(path);
  if (legacyLocale) {
    const id = requestUrl.searchParams.get("id");
    const profile = id && getTherapistById(id);
    if (id && !profile) return { status: 404 };
    return {
      redirect: profile ? therapistPath(legacyLocale, profile.slug) : therapistDirectories[legacyLocale],
      dropId: true,
    };
  }

  for (const [locale, directory] of Object.entries(therapistDirectories)) {
    if (!path.startsWith(directory)) continue;
    const slug = path.slice(directory.length, -1);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) continue;
    const profile = getTherapist(slug);
    const filename = profile && routes.pages[`${legacyProfilePaths[locale]}?id=${profile.id}`];
    if (!filename) return { status: 404 };
    if (!requestUrl.pathname.endsWith("/") || requestUrl.searchParams.has("id")) {
      return { redirect: therapistPath(locale, slug), dropId: true };
    }
    return { filename, profile, locale };
  }

  const query = new URLSearchParams();
  for (const name of ["p", "page_id"]) {
    if (requestUrl.searchParams.has(name)) query.set(name, requestUrl.searchParams.get(name));
  }
  const exact = path + (query.size ? `?${query}` : "");
  const redirect = routes.redirects[exact] || routes.redirects[path];
  if (redirect) return { redirect };
  if (routes.errors?.[path]) return routes.errors[path];
  return {
    filename: routes.pages[exact] || routes.pages[path],
    mobileFilename: routes.mobilePages?.[exact] || routes.mobilePages?.[path],
  };
}

async function getPage(filename) {
  if (!documents.has(filename)) {
    documents.set(filename, await readFile(join(pagesDirectory, "pages", filename), "utf8"));
  }
  return documents.get(filename);
}

function rewriteTherapistLinks(document, localOrigin) {
  const locale = /<html\b[^>]*\blang="ar(?:-[^"]+)?"[^>]*>/i.test(document) ? "ar" : "en";
  return document.replace(archivedProfileLinks, (link, path, id) => {
    const profile = getTherapistById(id);
    const targetLocale = legacyProfileLocales.get(decodeURIComponent(path));
    return profile && targetLocale ? localOrigin + therapistPath(targetLocale, profile.slug) : link;
  }).replace(archivedCard, () => {
    // The archived search code also rebuilds cards after filters or pagination.
    const directory = JSON.stringify(therapistDirectories[locale]);
    const fallback = JSON.stringify(legacyProfilePaths[locale] + "?id=");
    return `const profileSlugs = ${serializedSlugs};
            const profileUrl = Object.hasOwn(profileSlugs, t.id)
                ? ${directory} + profileSlugs[t.id] + "/"
                : ${fallback} + encodeURIComponent(t.id);
            return \`<a href="\${profileUrl}"`;
  });
}

function rewriteProfileMetadata(document, localOrigin, profile, locale) {
  const en = new URL(therapistPath("en", profile.slug), localOrigin).href;
  const ar = new URL(therapistPath("ar", profile.slug), localOrigin).href;
  const sameLanguage = locale === "ar" ? ar : en;
  const otherLanguage = locale === "ar" ? en : ar;

  return document
    .replace(/<link\b(?=[^>]*\b(?:rel="canonical"|hreflang=))[^>]*>/gi, "")
    .replace(/<meta\b(?=[^>]*\bproperty="og:url")[^>]*>/gi, "")
    .replace("</head>", () => `<link rel="canonical" href="${sameLanguage}">
<link rel="alternate" hreflang="en" href="${en}">
<link rel="alternate" hreflang="ar" href="${ar}">
<link rel="alternate" hreflang="x-default" href="${en}">
<meta property="og:url" content="${sameLanguage}">
</head>`)
    .replace(/<a\b(?=[^>]*\bhreflang="(?:ar|en-US)")[^>]*>/gi, tag =>
      tag.replace(/href="[^"]+"/i, `href="${otherLanguage}"`));
}

function localize(document, localOrigin, page) {
  document = rewriteTherapistLinks(restoreFooter(document), localOrigin);
  document = addDirectoryQueue(document);
  if (page.profile) {
    document = rewriteProfileMetadata(document, localOrigin, page.profile, page.locale);
    document = rewriteProfilePresentation(document, page.profile, page.locale);
    document = liveProfileRatings(document, page.profile, page.locale);
  }
  const locale = /<html\b[^>]*\blang="ar(?:-[^"]+)?"[^>]*>/i.test(document) ? "ar" : "en";
  document = liveDirectoryRatings(document, therapistSlugs, locale);
  if (page.filename === routes.pages["/therapists/"]) document = allEnglishTherapists(document);
  if (page.filename === routes.pages["/ar/المعالجون/"]) document = allArabicTherapists(document, profiles);
  // Elementor embeds the same origin in markup, CSS and JSON-escaped script settings.
  const seo = [];
  const preserved = document.replace(
    /<link\b(?=[^>]*\b(?:rel=["']canonical["']|hreflang=))[^>]*>|<meta\b(?=[^>]*\bproperty=["']og:url["'])[^>]*>|<script\b(?=[^>]*\btype=["']application\/ld\+json["'])[^>]*>[\s\S]*?<\/script>/gi,
    value => `<!--nafsi-seo-${seo.push(value) - 1}-->`,
  );
  const escapedOrigin = localOrigin.replaceAll("/", "\\/");
  let localized = preserved
    .replace(/https?:\\\/\\\/(?:www\.)?nafsihealth\.com(?=\\\/|["'])/gi, escapedOrigin)
    .replace(/(?:https?:)?\/\/(?:www\.)?nafsihealth\.com(?=[/"'<>\s]|$)/gi, localOrigin)
    .replaceAll("https://api.nafsihealth.com/api/public/therapists?", "/api/public/therapists?")
    .replace(/<!--nafsi-seo-(\d+)-->/g, (match, index) => seo[Number(index)] ?? match);
  for (const [oldPath, currentPath] of Object.entries(iconPaths)) {
    localized = localized.replaceAll(oldPath, currentPath);
  }
  localized = localized
    .replace(/(<script\b[^>]*\bid="wp-(?:hooks|i18n)-js"[^>]*?)\s+defer(?=\s*>)/gi, "$1")
    .replace(/'\.wpml-ls,\s*\.wpml-ls-item,[\s\S]*?\.translatepress-language-switcher'/g,
      selector => selector.replace(/\s+/g, " "));
  // Preview traffic stays out of analytics for the live site.
  localized = localized.replace(
    /<script\b[^>]*>[\s\S]*?<\/script>/gi,
    script => /googlesitekit-events-provider|googletagmanager\.com\/gtag\/js|connect\.facebook\.net[^"'\s]*\/fbevents\.js|googletagmanager\.com\/gtm\.js/i.test(script)
      ? "" : script,
  ).replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, block =>
    /facebook\.com\/tr\?|googletagmanager\.com\/ns\.html/i.test(block) ? "" : block);
  return localizeVendor(localized);
}

export async function renderPage(filename, localOrigin, page = {}) {
  return localize(await getPage(filename), localOrigin, page);
}

