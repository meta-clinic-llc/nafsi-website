// Build-time URL localisation of WordPress markup/JSON/CSS text.
// Links and assets become root-relative so the site works on any domain;
// third-party assets point at the local mirror; SEO tags keep the public origin.
import vendor from "../../content/vendor.json" with { type: "json" };

const vendorEntries = Object.entries(vendor).sort(([a], [b]) => b.length - a.length);
const tracking = /googlesitekit-events-provider|googletagmanager\.com\/gtag\/js|connect\.facebook\.net[^"'\s]*\/fbevents\.js|googletagmanager\.com\/gtm\.js|gtag\(|fbq\(/i;

export function isTrackingScript(text) {
  return tracking.test(text);
}

export function localizeText(text) {
  for (const [remote, local] of vendorEntries) {
    text = text.split(remote).join(local)
      .split(remote.replaceAll("&", "&amp;")).join(local)
      .split(remote.replaceAll("&", "&#038;")).join(local)
      .split(remote.replaceAll("/", "\\/")).join(local.replaceAll("/", "\\/"));
  }
  return text
    .replace(/https?:\\\/\\\/(?:www\.)?nafsihealth\.com(?=\\\/)/gi, "")
    .replace(/https?:\\\/\\\/(?:www\.)?nafsihealth\.com(?=["'])/gi, "\\/")
    .replace(/https?:\/\/(?:www\.)?nafsihealth\.com(?=\/)/gi, "")
    .replace(/https?:\/\/(?:www\.)?nafsihealth\.com(?=["'<>\s]|$)/gi, "/")
    .replaceAll("https://api.nafsihealth.com/api/public/therapists?", "/api/public/therapists?");
}

// Elements whose URLs must stay absolute on the public origin.
export function isSeoNode(node) {
  const attr = name => node.attrs?.find(a => a.name === name)?.value;
  if (node.tagName === "link" && (attr("rel") === "canonical" || attr("hreflang") || attr("rel") === "shortlink" || attr("rel") === "alternate")) return true;
  if (node.tagName === "meta" && /^(og:|twitter:|article:)/.test(attr("property") ?? attr("name") ?? "")) return true;
  if (node.tagName === "script" && attr("type") === "application/ld+json") return true;
  return false;
}
