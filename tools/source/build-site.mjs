// Generates the Next.js site from the fetched WordPress pages:
//   content/site/pages/<key>.json   per-page data (document attrs, head, layout, facts)
//   content/site/menus.json         navigation menus
//   content/site/routes.json        route -> page key
//   components/site/*.jsx           shared parts (header, footer, popups, scripts...)
//   components/content/*.jsx        page bodies (#content)
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import { pageModel, attr } from "./page-model.mjs";
import { toJSX, outerHTML, innerHTML, MARK, js } from "./jsx.mjs";
import { pageFacts } from "./analyze-shared.mjs";
import { templateKey, buildCards, buildTemplate } from "./templates.mjs";
import { fixGeneratedSearchRatings } from "./search-rating-fix.mjs";
import { articleBlocks } from "./article-blocks.mjs";
import { newsContent } from "./news-content.mjs";
import { convertHomeHero } from "./home-hero.mjs";
import { deduplicateHomeMoodGifs } from "./home-mood-gif.mjs";
import { directoryContent } from "./directory-content.mjs";
import { legalContent } from "./legal-content.mjs";
import { homeWorks } from "./home-works.mjs";
import { homeCounters } from "./home-counters.mjs";
import { homeFaq } from "./home-faq.mjs";
import { homeArticleCards } from "./home-article-cards.mjs";
import { homeNewsCards } from "./home-news-cards.mjs";
import { homeReviewCards } from "./home-review-cards.mjs";
import { homeBusiness, convertBusinessLinks } from "./home-business.mjs";
import { homeSectionCopy } from "./home-section-copy.mjs";
import { homeCareCopy } from "./home-care-copy.mjs";
import { homeTherapists } from "./home-therapists.mjs";
import { migrateNewsCards } from "./news-card-logo.mjs";
import { arabicBlogListing } from "./arabic-blog-listing.mjs";
import { migrateArticleListingIntro } from "./article-listing-intro.mjs";
import { fixLegacyScripts } from "./fix-legacy-scripts.mjs";
import { labelHeaderLinks } from "./header-a11y.mjs";
import { fixArabicFilterIcons } from "./arabic-filter-icons.mjs";
import { fixArabicHomeProfileLinks } from "./arabic-home-profile-links.mjs";
import { migrateArticleTemplate } from "./article-template.mjs";
import { migrateNewsShareAnchor } from "./news-share-anchor.mjs";
import { migrateNativeArticleBody } from "./native-article-body.mjs";
import { migrateNewsSpotlight } from "./news-spotlight.mjs";
import { migrateArticleSectionHeadings } from "./article-section-headings.mjs";
import { migrateArticleBackLink } from "./article-back-link.mjs";
import { migrateProfileBodyData, migrateProfileBodyTemplate } from "./profile-body.mjs";
import { migrateEnglishProfileHeroData, migrateEnglishProfileHeroTemplate } from "./profile-english-hero.mjs";
import { migratePortraitData, migratePortraitTemplate } from "./profile-portrait.mjs";
import { migrateArabicProfileHeadings, migrateArabicProfileHeadingTemplate } from "./profile-arabic-heading.mjs";
import { extractProfileMetadata } from "./profile-metadata-data.mjs";
import { replaceAuthorArchive, replaceAuthorArchiveSecondPage } from "./author-archive.mjs";
import { recommendationCardHeading } from "./recommendations.mjs";

const index = JSON.parse(await readFile("source/wordpress/index.json", "utf8"));
const authorArchive = JSON.parse(await readFile("source/wordpress/author-nareman-cards.json", "utf8"));
const hash = value => createHash("sha1").update(value).digest("hex").slice(0, 8);
const classes = node => (attr(node, "class") ?? "").split(/\s+/).filter(Boolean);
const setAttr = (node, name, value) => {
  const existing = node.attrs.find(a => a.name === name);
  if (value === undefined) node.attrs = node.attrs.filter(a => a.name !== name);
  else if (existing) existing.value = value;
  else node.attrs.push({ name, value });
};
const pascal = value => value.replace(/[^a-zA-Z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : "")).replace(/^./, c => c.toUpperCase());

// ---- facts ---------------------------------------------------------------
function collectFacts(route, model, html) {
  const base = pageFacts(route, model, html);
  const facts = { path: base.path, postId: base.postId, alternate: base.alternate };
  facts.pathUpper = base.path.replace(/%[0-9a-f]{2}/g, m => m.toUpperCase());
  [...new Set([...html.matchAll(/data-uid="([0-9a-f]{10,16})"/g)].map(m => m[1]))].forEach((uid, i) => { facts[`formUid${i}`] = uid; });
  const nonces = new Set();
  for (const m of html.matchAll(/nonce[a-z_]*(?:\\?["'])?\s*(?::|value=|=)\s*\\?["']([0-9a-f]{10})\\?["']/gi)) nonces.add(m[1]);
  for (const m of html.matchAll(/name="[^"]*nonce[^"]*" value="([0-9a-f]{10})"/gi)) nonces.add(m[1]);
  [...nonces].forEach((n, i) => { facts[`nonce${i}`] = n; });
  const config = html.match(/"post":\{"id":(\d+),"title":"([^"]*)","excerpt":"([^"]*)","featuredImage":([^}]*)\}/);
  if (config) { facts.configTitle = config[2]; facts.configExcerpt = config[3]; facts.configImage = config[4]; }
  const lang = html.match(/<li class="(lang-item [^"]*)"><a [^>]*?href="([^"]*)"/);
  if (lang) {
    facts.langHref = lang[2].replace(/^https?:\/\/(?:www\.)?nafsihealth\.com(?=\/)/, "");
    if (/\bno-translation\b/.test(lang[1])) facts.langMissing = true;
  }
  for (const key of Object.keys(facts)) if (facts[key] === undefined) delete facts[key];
  return facts;
}

// Replace occurrences of fact values with slot markers (longest first).
function substitute(text, facts) {
  const entries = Object.entries(facts).filter(([name]) => name !== "langMissing").filter(([, v]) => String(v).length >= 4 || /^\d{2,}$/.test(String(v)))
    .sort(([, a], [, b]) => String(b).length - String(a).length);
  for (const [name, value] of entries) {
    const v = String(value);
    if (/^\d+$/.test(v)) text = text.replace(new RegExp(`(?<![0-9])${v}(?![0-9])`, "g"), `${MARK}${name}${MARK}`);
    else text = text.split(v).join(`${MARK}${name}${MARK}`);
  }
  return text;
}
function substituteTree(node, facts) {
  if (node.nodeName === "#text") node.value = substitute(node.value, facts);
  if (!node.tagName) return node;
  for (const a of node.attrs) a.value = substitute(a.value, facts);
  for (const c of node.childNodes ?? []) substituteTree(c, facts);
  if (node.content) for (const c of node.content.childNodes ?? []) substituteTree(c, facts);
  return node;
}

// ---- menus ---------------------------------------------------------------
const menus = {};
const currentLi = /^(current-menu-item|current_page_item|page_item|page-item-\d+|current-menu-ancestor|current-menu-parent|current_page_parent|current_page_ancestor|no-translation)$/;
function menuItem(li) {
  const a = li.childNodes.find(c => c.tagName === "a");
  const sub = li.childNodes.find(c => c.tagName === "ul");
  const liClass = classes(li).filter(c => !currentLi.test(c));
  const aAttrs = Object.fromEntries(a.attrs.filter(x => x.name !== "aria-current").map(x => [x.name, x.name === "class" ? x.value.split(/\s+/).filter(c => c !== "elementor-item-active").join(" ") : x.value]));
  if (a.childNodes.some(node => node.nodeName !== "#text")) throw new Error("Navigation label contains unsupported markup");
  const label = a.childNodes.map(node => node.value).join("");
  const item = { li: { ...Object.fromEntries(li.attrs.map(x => [x.name, x.value])), class: liClass.join(" ") }, a: aAttrs, label };
  if (liClass.includes("lang-item")) {
    item.lang = true;
    if (classes(li).includes("no-translation")) item.fallbackHref = aAttrs.href;
    delete item.a.href;
  }
  if (sub) item.sub = { attrs: Object.fromEntries(sub.attrs.map(x => [x.name, x.value])), items: sub.childNodes.filter(c => c.tagName === "li").map(menuItem) };
  return item;
}
function registerMenu(key, ul) {
  const menu = { attrs: Object.fromEntries(ul.attrs.map(x => [x.name, x.value])), items: ul.childNodes.filter(c => c.tagName === "li").map(menuItem), gaps: ul.childNodes.map(c => (c.tagName ? null : c.value ?? null)) };
  const comparable = m => JSON.stringify(m, (k, v) => (k === "fallbackHref" ? undefined : v));
  if (menus[key] && comparable(menus[key]) !== comparable(menu)) throw new Error(`menu ${key} differs between pages`);
  if (menus[key]) {
    // Keep the no-translation fallback link wherever a page revealed it.
    const merge = (a, b) => a.forEach((item, i) => { item.fallbackHref ??= b[i].fallbackHref; if (item.sub) merge(item.sub.items, b[i].sub.items); });
    merge(menus[key].items, menu.items);
  } else menus[key] = menu;
}

// ---- chunks --------------------------------------------------------------
const chunks = new Map(); // name -> { source, signature }
function chunkLabel(node, context) {
  const type = attr(node, "data-elementor-type");
  if (type) return `${type}-${attr(node, "data-elementor-id")}`;
  const id = attr(node, "id");
  if (id) return id.replace(/-js$|-css$/, "");
  if (node.tagName === "a" && classes(node).includes("skip-link")) return "skip-link";
  return `${context}-${node.tagName}`;
}
function makeChunk(node, facts, context, templateId) {
  const copy = structuredClone(node);
  substituteTree(copy, facts);
  const menuKeys = [];
  const hook = n => {
    if (n.tagName === "ul" && classes(n).includes("elementor-nav-menu") && attr(n, "id")) {
      const key = `${templateId ?? "site"}/${attr(n, "id")}`;
      menuKeys.push([key, n]);
      return `<NavMenu menu={menus[${js(key)}]} p={p} />`;
    }
  };
  const body = fixArabicFilterIcons(fixGeneratedSearchRatings(toJSX(copy, { hook, indent: 2 })));
  const signature = hash(body);
  const label = pascal(chunkLabel(node, context));
  let name = label;
  for (let n = 2; chunks.has(name) && chunks.get(name).signature !== signature; n++) name = `${label}V${n}`;
  if (!chunks.has(name)) chunks.set(name, { signature, body, usesMenu: menuKeys.length > 0 });
  // Menus are registered from the original (unsubstituted) markup.
  const originals = [];
  const find = n => { for (const c of n.childNodes ?? []) { if (c.tagName === "ul" && classes(c).includes("elementor-nav-menu") && attr(c, "id")) originals.push(c); else find(c); } };
  find(node);
  originals.forEach((ul, i) => registerMenu(menuKeys[i][0], ul));
  return name;
}

// ---- head ----------------------------------------------------------------
function headItem(node) {
  if (node.nodeName === "#text") return null;
  if (!node.tagName) return null;
  const item = { tag: node.tagName, attrs: Object.fromEntries(node.attrs.map(a => [a.name, a.value])) };
  if (["script", "style", "noscript", "title"].includes(node.tagName)) {
    const html = innerHTML(node);
    if (html) item.html = node.tagName === "title" ? node.childNodes.map(c => c.value ?? "").join("") : html;
  }
  return item;
}

// ---- pages ---------------------------------------------------------------
await rm("components/site", { recursive: true, force: true });
await rm("components/content", { recursive: true, force: true });
await rm("content/site", { recursive: true, force: true });
await mkdir("components/site", { recursive: true });
await mkdir("components/content", { recursive: true });
await mkdir("content/site/pages", { recursive: true });

const routes = {};
const contents = [];
const pagesData = new Map();
const keys = new Set();
for (const [route, entry] of Object.entries(index)) {
  const html = await readFile(`source/wordpress/${entry.desktop.file}`, "utf8");
  const model = pageModel(html);
  const facts = collectFacts(route, model, html);
  let viewport;
  const head = model.head.childNodes.filter(n => {
    if (n.tagName === "meta" && attr(n, "name") === "viewport") { viewport = attr(n, "content"); return false; }
    if (n.tagName === "meta" && n.attrs.some(a => a.name === "charset")) return false;
    return true;
  }).map(headItem).filter(Boolean);

  let key = facts.postId && !route.includes("?") ? `P${facts.postId}` : `R${hash(route)}`;
  if (keys.has(key)) key = `${key}_${hash(route)}`;
  keys.add(key);

  const templateOf = n => attr(n, "data-elementor-id");
  const layout = [];
  let content = null;
  for (const node of model.body.childNodes) {
    if (!node.tagName) continue;
    if (attr(node, "id") === "page") {
      const items = [];
      for (const child of node.childNodes) {
        if (!child.tagName) continue;
        if (attr(child, "id") === "content") {
          content = `Content${key}`;
          contents.push({ name: content, route, key, node: child });
          items.push({ content: true });
        } else {
          items.push({ chunk: makeChunk(child, facts, "page", templateOf(child)) });
        }
      }
      layout.push({ wrap: Object.fromEntries(node.attrs.map(a => [a.name, a.value])), items });
    } else {
      layout.push({ chunk: makeChunk(node, facts, "body", templateOf(node)) });
    }
  }
  routes[route] = key;
  pagesData.set(key, {
    route, key, locale: /^ar/.test(model.htmlAttrs.lang ?? "") ? "ar" : "en",
    document: { html: model.htmlAttrs, body: model.bodyAttrs, viewport },
    facts, head, layout, content,
  });
}

// ---- templates -----------------------------------------------------------
const groups = new Map();
for (const c of contents) {
  const t = templateKey(c.node);
  if (t) groups.set(t, [...(groups.get(t) ?? []), c]);
}
const loopItems = [];
const collect = n => { for (const c of n.childNodes ?? []) { if (attr(c, "data-elementor-type") === "loop-item") loopItems.push(c); else collect(c); } };
for (const [, group] of groups) if (group.length > 1) group.forEach(c => collect(c.node));
const cards = migrateNewsCards(buildCards(loopItems));
const templates = [];
for (const [name, group] of groups) {
  if (group.length < 2) continue;
  const usesUnknownCard = group.some(c => { const found = []; const f = n => { for (const x of n.childNodes ?? []) { if (attr(x, "data-elementor-type") === "loop-item") found.push(attr(x, "data-elementor-id")); else f(x); } }; f(c.node); return found.some(id => !cards.has(id)); });
  const built = !usesUnknownCard && buildTemplate(name, group, cards);
  if (!built) { console.log(`template ${name}: kept as page components (${group.length} pages): ${usesUnknownCard ? "cards differ" : buildTemplate.reason}`); continue; }
  templates.push({ name, jsx: built.jsx });
  for (const c of group) {
    const page = pagesData.get(c.key);
    page.template = name;
    page.data = built.data.get(c.key);
    if (["SinglePost1802", "SinglePost2384"].includes(name)) {
      page.data.bodyBlocks = articleBlocks(page.data.body);
      delete page.data.body;
    }
    if (["SinglePost3164", "SinglePost3172"].includes(name)) {
      const field = name === "SinglePost3164" ? "html_71b79ea" : "html_1d588dc";
      page.data.newsContent = newsContent(page.data[field], page.locale);
      delete page.data[field];
      delete page.data[name === "SinglePost3164" ? "html_14089da" : "html_025028f"];
    }
    if (["WpPage1437", "WpPage2449"].includes(name)) page.data = migrateProfileBodyData(migratePortraitData(page.data));
    if (name === "WpPage2449") page.data = migrateArabicProfileHeadings(page.data);
    if (name === "WpPage1437") page.data = migrateEnglishProfileHeroData(page.data);
    const profileMetadata = extractProfileMetadata(page);
    if (profileMetadata) page.profileMetadata = profileMetadata;
    delete page.content;
    contents.splice(contents.indexOf(c), 1);
  }
  console.log(`template ${name}: ${group.length} pages, fields: ${built.names.join(", ")}`);
}
for (const [key, page] of pagesData) await writeFile(`content/site/pages/${key}.json`, JSON.stringify(page, null, 2));

// ---- write components --------------------------------------------------------
for (const [name, chunk] of chunks) {
  const keep = chunk.body.includes("onLoad={keep}") ? `import { keep } from "../core/keep.mjs";\n` : "";
  const imports = keep + (chunk.usesMenu ? `import NavMenu from "../core/NavMenu.jsx";\nimport menus from "../../content/site/menus.json";\n\n` : (keep ? "\n" : ""));
  await writeFile(`components/site/${name}.jsx`, labelHeaderLinks(name, fixLegacyScripts(`${imports}export default function ${name}({ p }) {\n  return (\n${chunk.body}\n  );\n}\n`, name)));
}
const legal = {};
const works = {};
const counters = {};
const faq = {};
const articles = {};
const news = {};
const reviews = {};
const business = {};
const sectionCopy = {};
const careCopy = {};
const therapists = {};
for (const { name, route, node } of contents) {
  if (route === '/author/nareman/') replaceAuthorArchive(node, authorArchive.cards);
  // Observed on WordPress on 2026-12-06; it can change independently later.
  if (route === '/author/nareman/page/2/') replaceAuthorArchiveSecondPage(node, authorArchive.cards, 'post-883', 'If you have booked your first session with an online therapy platform, or even thinking about scheduling a consultation with […]');
  const migrated = legalContent(node, name);
  if (migrated) legal[name] = migrated.widgets;
  const locale = name === "ContentP11" ? "en" : name === "ContentP1910" ? "ar" : null;
  const home = locale && homeWorks(node, locale);
  if (home) works[locale] = home.copy;
  const homeStats = locale && homeCounters(node, locale);
  if (homeStats) counters[locale] = homeStats.copy;
  const homeQuestions = locale && homeFaq(node, locale);
  if (homeQuestions) faq[locale] = homeQuestions.copy;
  const homeArticles = locale && homeArticleCards(node, locale);
  const listing = name === 'ContentP1813' && homeArticleCards(node, 'en', 9);
  if (homeArticles) articles[locale] = homeArticles.copy;
  const homeNews = locale && homeNewsCards(node, locale);
  if (homeNews) news[locale] = homeNews.copy;
  const homeReviews = locale && homeReviewCards(node,locale);
  if (homeReviews) reviews[locale] = homeReviews.copy;
  const homeBusinessSection = locale && homeBusiness(node,locale);
  if (homeBusinessSection) business[locale] = homeBusinessSection.copy;
  const homeCare = locale && homeCareCopy(node,locale);
  if (homeCare) careCopy[locale] = homeCare.copy;
  const homeSections = locale && homeSectionCopy(node,locale);
  if (homeSections) sectionCopy[locale] = homeSections.copy;
  const homeTherapistCards = locale && homeTherapists(node,locale);
  if (homeTherapistCards) therapists[locale] = homeTherapistCards.copy;
  const imports = migrated ? 'import LegalWidget from "../core/LegalWidget.mjs";\nimport legal from "../../content/site/legal.json";\n\n' : home ? 'import HomeCareCopy from "../core/HomeCareCopy.mjs";\nimport homeCareContent from "../../content/site/home-care-copy.json";\nimport { HomeTherapistText, HomeTherapistPortrait } from "../core/HomeTherapistFields.mjs";\nimport homeTherapistsContent from "../../content/site/home-therapists.json";\nimport HomeSectionCopy from "../core/HomeSectionCopy.mjs";\nimport homeSectionCopyContent from "../../content/site/home-section-copy.json";\nimport HomeBusinessText from "../core/HomeBusinessText.mjs";\nimport homeBusinessContent from "../../content/site/home-business.json";\nimport HomeReviewCard from "../core/HomeReviewCard.mjs";\nimport homeReviewCardsContent from "../../content/site/home-review-cards.json";\nimport HomeNewsCard from "../core/HomeNewsCard.mjs";\nimport homeNewsCardsContent from "../../content/site/home-news-cards.json";\nimport HomeArticleCard from "../core/HomeArticleCard.mjs";\nimport homeArticleCardsContent from "../../content/site/home-article-cards.json";\nimport HomeFaq from "../core/HomeFaq.mjs";\nimport homeFaqContent from "../../content/site/home-faq.json";\nimport HomeWorksStep from "../core/HomeWorksStep.mjs";\nimport homeWorksContent from "../../content/site/home-works.json";\nimport HomeCounter from "../core/HomeCounter.mjs";\nimport homeCountersContent from "../../content/site/home-counters.json";\n\n' : listing ? 'import HomeArticleCard from "../core/HomeArticleCard.mjs";\nimport listingArticleCards from "../../content/articles-live-en.json";\n\n' : "";
  const hook = migrated?.hook ?? (home ? ((node, context) => homeCare.hook(node, context) ?? home.hook(node, context) ?? homeStats.hook(node, context) ?? homeQuestions.hook(node, context) ?? homeArticles.hook(node, context) ?? homeNews.hook(node, context) ?? homeReviews.hook(node, context) ?? homeBusinessSection.hook(node, context) ?? homeSections.hook(node, context) ?? homeTherapistCards.hook(node, context)) : listing ? ((node, context) => listing.hook(node, context)?.replace('homeArticleCardsContent["en"]','listingArticleCards[mobile ? "mobile" : "desktop"]')) : undefined);
  let source = `// ${route}\n${imports}export default function ${name}(${listing ? '{ mobile }' : ''}) {\n  return (\n${toJSX(node, { indent: 2, hook })}\n  );\n}\n`;
  if (homeBusinessSection) source = convertBusinessLinks(source,locale,homeBusinessSection.copy.links);
  if (name === "ContentP11" || name === "ContentP1910") source = convertHomeHero(source, name === "ContentP11" ? "en" : "ar");
  source = deduplicateHomeMoodGifs(source, name);
  source = arabicBlogListing(fixArabicHomeProfileLinks(directoryContent(source, name), name), name);
  await writeFile(`components/content/${name}.jsx`, migrateArticleListingIntro(source, name));
}
await writeFile("content/site/legal.json", JSON.stringify(legal, null, 2) + "\n");
await writeFile("content/site/home-works.json", JSON.stringify(works, null, 2) + "\n");
await writeFile("content/site/home-counters.json", JSON.stringify(counters, null, 2) + "\n");
await writeFile("content/site/home-faq.json", JSON.stringify(faq, null, 2) + "\n");
await writeFile("content/site/home-article-cards.json", JSON.stringify(articles, null, 2) + "\n");
await writeFile("content/site/home-news-cards.json", JSON.stringify(news, null, 2) + "\n");
await writeFile("content/site/home-review-cards.json", JSON.stringify(reviews, null, 2) + "\n");
await writeFile("content/site/home-business.json", JSON.stringify(business, null, 2) + "\n");
await writeFile("content/site/home-care-copy.json", JSON.stringify(careCopy, null, 2) + "\n");
await writeFile("content/site/home-section-copy.json", JSON.stringify(sectionCopy, null, 2) + "\n");
await writeFile("content/site/home-therapists.json", JSON.stringify(therapists, null, 2) + "\n");
await writeFile("components/site/index.js", [...chunks.keys()].map(n => `export { default as ${n} } from "./${n}.jsx";`).join("\n") + "\n");
await rm("components/templates", { recursive: true, force: true });
await mkdir("components/templates/cards", { recursive: true });
for (const card of cards.values()) {
  const logoImport = ["Card961", "Card2371"].includes(card.name) ? 'import NewsCardLogo from "../../core/NewsCardLogo.mjs";\n' : "";
  await writeFile(`components/templates/cards/${card.name}.jsx`, `${logoImport}export default function ${card.name}({ p }) {\n  return (\n${recommendationCardHeading(card.name, card.jsx)}\n  );\n}\n`);
}
await writeFile("components/templates/cards/index.js", [...cards.values()].map(c => `export { default as ${c.name} } from "./${c.name}.jsx";`).join("\n") + "\n");
for (const t of templates) {
  const hasArticleBlocks = ["SinglePost1802", "SinglePost2384"].includes(t.name);
  const hasNewsContent = ["SinglePost3164", "SinglePost3172"].includes(t.name);
  const jsx = migrateArticleBackLink(migrateArticleSectionHeadings(migrateNewsSpotlight(migrateEnglishProfileHeroTemplate(t.name, migrateProfileBodyTemplate(t.name, migrateArabicProfileHeadingTemplate(t.name, migratePortraitTemplate(t.name, migrateArticleTemplate(t.name, t.jsx))))), t.name), t.name), t.name);
  const withNewsShare = migrateNativeArticleBody(migrateNewsShareAnchor(jsx, t.name), t.name);
  const articleImport = t.name === "SinglePost1802" ? 'import NativeArticleBody from "../core/NativeArticleBody.jsx";\nimport ArticleSectionHeading from "../core/ArticleSectionHeading.jsx";\n' : hasArticleBlocks ? 'import ArticleBlocks from "../core/ArticleBlocks.mjs";\nimport ArticleSectionHeading from "../core/ArticleSectionHeading.jsx";\nimport ArticleBackLink from "../core/ArticleBackLink.jsx";\n' : "";
  const heroImport = t.name === "WpPage1437" ? 'import TherapistHero from "../therapists/TherapistHero.mjs";\n' : "";
  const biographyImport = ["WpPage1437", "WpPage2449"].includes(t.name) ? 'import TherapistBiography from "../therapists/TherapistBiography.mjs";\n' : "";
  const portraitImport = ["WpPage1437", "WpPage2449"].includes(t.name) ? 'import TherapistPortrait from "../therapists/TherapistPortrait.mjs";\n' : "";
  const arabicHeadingImport = t.name === "WpPage2449" ? 'import ArabicProfileHeading from "../therapists/ArabicProfileHeading.mjs";\n' : "";
  const newsImport = hasNewsContent ? 'import NewsContent from "../core/NewsContent.mjs";\nimport NewsSpotlightIntro from "../core/NewsSpotlightIntro.jsx";\nimport NewsShareAnchor from "../core/NewsShareAnchor.jsx";\n' : "";
  await writeFile(`components/templates/${t.name}.jsx`, `import { Fragment } from "react";\n${articleImport}${newsImport}${portraitImport}${biographyImport}${arabicHeadingImport}${heroImport}import * as Cards from "./cards/index.js";\n\nexport default function ${t.name}({ p }) {\n  return (\n${withNewsShare}\n  );\n}\n`);
}
await writeFile("components/templates/index.js", templates.map(t => `export { default as ${t.name} } from "./${t.name}.jsx";`).join("\n") + "\n");
await writeFile("components/content/index.js", contents.map(c => `export { default as ${c.name} } from "./${c.name}.jsx";`).join("\n") + "\n");
await writeFile("content/site/menus.json", JSON.stringify(menus, null, 2));
await writeFile("content/site/routes.json", JSON.stringify(routes, null, 2));
await import("./apply-recommendations.mjs");
await import("./apply-arabic-archive-order.mjs");
await import("./apply-arabic-blog-second-page.mjs");
await import("./apply-arabic-author-second-page.mjs");
await import("./apply-uncategorized-en-order.mjs");
await import("./apply-footer-copy.mjs");
await import("./apply-home-headline.mjs");
await import("./apply-home-article-order.mjs");
await import("./apply-parity-snapshot.mjs");
await import("./apply-canonical-links.mjs");
console.log({ pages: Object.keys(routes).length, chunks: chunks.size, menus: Object.keys(menus).length });
