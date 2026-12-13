import React from "react";
import { therapistHref } from "../../lib/therapist-urls.mjs";

const h = React.createElement;
const STAR = "/wp-content/uploads/2026/08/Vector-18.svg";
const EXPERIENCE_ICON = "/wp-content/uploads/2026/08/Icon-Stroke-12.svg";
const LANGUAGES_ICON = "/wp-content/uploads/2026/08/Icon-Stroke-13.svg";
const ARABIC_LANGUAGES = { AR: "العربية", EN: "الإنكليزية", FR: "الفرنسية", IT: "الإيطالية", UR: "الأردية", HI: "الهندية", TR: "التركية", TL: "التاغالوغية", RU: "الروسية" };

export function imageUrl(value) {
  if (typeof value !== "string" || /[\\\u0000-\u001f\u007f]/.test(value)) return null;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password ? value : null; } catch { return null; }
}

function rating(item, ar) {
  const count = item.reviewCount;
  const average = item.averageRating;
  return Number.isInteger(count) && count > 0 && typeof average === "number" && Number.isFinite(average) && average > 0 && average <= 5
    ? (ar ? String(Number(average.toFixed(1))) : average.toFixed(1)) + "/5" : null;
}

function Card({ item, ar }) {
  const name = ar && typeof item.name_ar === "string" && item.name_ar.trim() ? item.name_ar : item.name;
  const displayName = ar ? name : name.trim().split(/\s+/).slice(0, 2).join(" ");
  const title = ar && typeof item.title_ar === "string" && item.title_ar.trim() ? item.title_ar : typeof item.title === "string" ? item.title : "";
  const score = rating(item, ar);
  const photo = imageUrl(item.photoUrl);
  const experience = typeof item.yearsOfExperience === "number" && Number.isFinite(item.yearsOfExperience) && item.yearsOfExperience >= 0
    ? `${item.yearsOfExperience} ${ar ? "سنة" : "yrs"}` : null;
  const languages = Array.isArray(item.languages)
    ? item.languages.filter(language => typeof language === "string" && language.trim())
      .map(language => ar ? (ARABIC_LANGUAGES[language.toUpperCase()] ?? language) : language).join(ar ? "، " : ", ") : "";
  const profilePath = therapistHref(item.id, ar ? "ar" : "en");
  const hasProfile = item.profileAvailable === true && Boolean(profilePath);
  return h(hasProfile ? "a" : "div", { href: hasProfile ? profilePath : undefined, className: "therapist-card-link", "data-id": item.id,
    "data-name": name, "data-title": title || "", "data-name-ar": name, "data-title-ar": title || "" },
    h("div", { className: "therapist-card" },
      score && h("div", { className: "therapist-rating-badge" }, h("img", { loading: "lazy", src: STAR, alt: "", className: "rating-icon" }), h("span", null, score)),
      h("div", { className: "therapist-content-wrapper" },
        h("div", { className: "therapist-info" }, h("h3", { className: "therapist-name" }, displayName), title && h("p", { className: "therapist-title" }, title),
          !hasProfile && h("p", { className: "therapist-profile-unavailable", style: { fontSize: "13px", color: "#4d5154", margin: "6px 0" } }, ar ? "الملف غير متاح بعد" : "Profile coming soon"),
          (experience || languages) && h("div", { className: "therapist-meta" },
            experience && h("div", { className: "meta-item" }, h("img", { loading: "lazy", src: EXPERIENCE_ICON, alt: "" }), h("span", null, experience)),
            languages && h("div", { className: "meta-item" }, h("img", { loading: "lazy", src: LANGUAGES_ICON, alt: "" }), h("span", null, languages)))),
        h("div", { className: "therapist-image" }, photo && h("img", { loading: "lazy", decoding: "async", src: photo, alt: name, className: "therapist-card-image", width: 500, height: 500 }), h("div", { className: "therapist-image-overlay" }))),
      hasProfile && h("div", { className: "therapist-card-btn" }, h("span", null, ar ? "قراءة المزيد" : "Learn More"))));
}

function pageHref(base, page, ar, query) {
  const params = new URLSearchParams();
  if (query?.q) params.set("q", query.q);
  for (const [key, values] of Object.entries(query?.filters ?? {})) for (const value of values) params.append(key, value);
  if (query?.size === 10 || query?.size === 20) params.set("view_size", String(query.size));
  params.set("therapists_page", String(page));
  return `${base}?${params.toString()}#therapists-results${ar ? "-ar" : ""}`;
}

// Insert this component inside the existing results wrapper, so the existing
// WordPress-derived CSS still applies to the card grid and pagination.
export default function TherapistDirectory({ result, locale = "en", query }) {
  const ar = locale === "ar";
  const base = ar ? "/ar/المعالجون/" : "/therapists/";
  if (!result?.ok) return h("p", { role: "status" }, ar ? "تعذّر تحميل قائمة المعالجين. يرجى المحاولة لاحقاً." : "Unable to load therapists. Please try again later.");
  const { data, meta } = result;
  const links = [];
  const addLink = (p, label, className) => links.push(h("a", { key: `${label}-${p}`, href: pageHref(base, p, ar, query), className }, label));
  const outOfRange = meta.page > Math.max(1, meta.totalPages);
  if (outOfRange) addLink(1, ar ? "العودة إلى الصفحة الأولى" : "Back to page 1", "prev-next");
  else {
    if (meta.page > 1) addLink(meta.page - 1, ar ? "السابق" : "Previous", "prev-next");
    const first = Math.max(1, meta.page - 2), last = Math.min(meta.totalPages, meta.page + 2);
    for (let p = first; p <= last; p++) {
      if (p === meta.page) links.push(h("span", { key: p, className: "current", "aria-current": "page" }, p));
      else addLink(p, p);
    }
    if (meta.page < meta.totalPages) addLink(meta.page + 1, ar ? "التالي" : "Next", "prev-next");
  }
  return h(React.Fragment, null,
    result.stale && h("p", { role: "status" }, ar ? "تعذّر تحديث القائمة؛ تُعرض آخر بيانات متاحة مؤقتاً." : "Unable to refresh the directory; showing the last available results temporarily."),
    data.length ? h("div", { className: "therapists-grid" }, data.map(item => h(Card, { key: item.id, item, ar })))
      : h("p", { role: "status" }, ar ? "لا يوجد معالجون في هذه الصفحة." : "There are no therapists on this page."),
    (meta.totalPages > 1 || outOfRange) && h("nav", { className: "therapists-pagination", "aria-label": ar ? "صفحات المعالجين" : "Therapist pages" }, links));
}
