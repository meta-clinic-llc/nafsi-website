import React from "react";
import ShareButton from "./ShareButton.mjs";

const h = React.createElement;
const maxText = 12000;
function text(value, field, max = maxText) {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new Error(`Invalid ${field}`);
  return value;
}
function localPath(value, field) {
  text(value, field, 2048);
  if (!value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(value)) throw new Error(`Invalid ${field}`);
  const parsed = new URL(value, "https://local.invalid");
  if (parsed.origin !== "https://local.invalid") throw new Error(`Invalid ${field}`);
  return value;
}
function link(value) {
  text(value, "link", 2048);
  if (value.startsWith("/")) return localPath(value, "link");
  let parsed;
  try { parsed = new URL(value); } catch { throw new Error("Invalid link"); }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || /[\\\u0000-\u001f\u007f]/.test(value)) throw new Error("Invalid link");
  return parsed.href;
}
function image(data, field) {
  if (!data || typeof data !== "object") throw new Error(`Invalid ${field}`);
  localPath(data.src, `${field} image`);
  text(data.alt, `${field} alt`, 500);
  if (!Number.isInteger(data.width) || !Number.isInteger(data.height) || data.width < 1 || data.height < 1 || data.width > 10000 || data.height > 10000) throw new Error(`Invalid ${field} dimensions`);
}
function inline(part, key) {
  if (typeof part === "string") { if (part.length > maxText) throw new Error("Invalid inline text"); return part; }
  if (!part || typeof part !== "object") throw new Error("Invalid inline text");
  switch (part.type) {
    case "link": return h("a", { key, href: link(part.href) }, text(part.text, "link text"));
    case "strong": return h("strong", { key }, text(part.text, "emphasis"));
    default: throw new Error("Unsupported inline type");
  }
}
function paragraph(block, key) {
  const parts = typeof block.text === "string" ? [block.text] : block.parts;
  if (!Array.isArray(parts) || parts.length === 0 || parts.length > 200) throw new Error("Invalid paragraph");
  return h("p", { key }, parts.map((part, i) => inline(part, i)));
}
function body(block, key) {
  if (!block || typeof block !== "object") throw new Error("Invalid block");
  switch (block.type) {
    case "paragraph": return paragraph(block, key);
    case "heading":
      if (block.level !== undefined && ![2, 3].includes(block.level)) throw new Error("Invalid heading level");
      return h(block.level === 3 ? "h3" : "h2", { key }, text(block.text, "heading"));
    case "list":
      if (!Array.isArray(block.items) || !block.items.length || block.items.length > 100) throw new Error("Invalid list");
      return h(block.ordered ? "ol" : "ul", { key }, block.items.map((item, i) => h("li", { key: i }, text(item, "list item"))));
    case "image":
      image(block, "body");
      return h("figure", { key }, h("img", { src: block.src, alt: block.alt, width: block.width, height: block.height, loading: "lazy" }), block.caption ? h("figcaption", null, text(block.caption, "caption", 500)) : null);
    default: throw new Error("Unsupported article block");
  }
}

/** Server component; receives an already-approved structured article for one locale. */
export default function Article({ article }) {
  if (!article || !["en", "ar"].includes(article.locale)) throw new Error("Unsupported locale");
  const title = text(article.title, "title", 300);
  if (article.hero) image(article.hero, "hero");
  if (!Array.isArray(article.blocks) || article.blocks.length > 500) throw new Error("Invalid article body");
  const recommended = article.recommended ?? [];
  if (!Array.isArray(recommended) || recommended.length > 20) throw new Error("Invalid recommended articles");
  const ar = article.locale === "ar";
  return h("main", { className: "nafsi-article", lang: article.locale, dir: ar ? "rtl" : "ltr" },
    h("article", { className: "nafsi-article__body" },
      h("nav", { className: "nafsi-article__nav", "aria-label": ar ? "تنقل المقال" : "Article navigation" },
        h("a", { href: ar ? "/ar/المدونات/" : "/articles/" }, h("span", { "aria-hidden": true }, ar ? "→" : "←"), " ", ar ? "العودة إلى المقالات" : "Back to Articles"),
        h(ShareButton, { locale: article.locale, title })),
      article.hero ? h("img", { className: "nafsi-article__hero", src: article.hero.src, alt: article.hero.alt, width: article.hero.width, height: article.hero.height, fetchPriority: "high" }) : null,
      h("h1", null, title),
      article.author ? h("p", { className: "nafsi-article__byline" }, `${ar ? "الكاتب" : "By"}: ${text(article.author, "author", 200)}`) : null,
      // Do not display a reviewer until the name is bound to the approved revision.
      h("div", { className: "nafsi-article__content" }, article.blocks.map(body))),
    recommended.length ? h("section", { className: "nafsi-article__recommendations", "aria-labelledby": "article-recommended" },
      h("p", { className: "nafsi-article__tagline" }, ar ? "في أي مكان، وفي أي وقت مع نفسي هيلث" : "Anywhere, Anytime with Nafsi Health"),
      h("h2", { id: "article-recommended" }, ar ? "مقالات مقترحة" : "Recommended"),
      h("div", { className: "nafsi-article__cards" }, recommended.map((card, index) => {
        if (!card || typeof card !== "object") throw new Error("Invalid recommended article");
        image(card.image, "recommended");
        return h("article", { key: index, className: "nafsi-article__card" },
          h("a", { href: link(card.href) }, h("img", { src: card.image.src, alt: card.image.alt, width: card.image.width, height: card.image.height, loading: "lazy" }),
            h("h3", null, text(card.title, "recommended title", 300)), h("span", null, ar ? "اقرأ" : "Read")));
      })),
      h("a", { className: "nafsi-article__more", href: ar ? "/ar/المدونات/" : "/articles/" }, ar ? "المزيد من المقالات" : "See More Articles")) : null);
}
