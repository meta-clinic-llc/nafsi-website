// Turn groups of pages that share an Elementor single template into one React
// template plus per-page data. Rich post content becomes an HTML field and loop
// items (post cards) become a list rendered by a card component.
import { attr } from "./page-model.mjs";
import { diffVariants } from "./templatize.mjs";
import { innerHTML, toJSX, MARK, js } from "./jsx.mjs";

const classes = n => (attr(n, "class") ?? "").split(/\s+/);
const isPostContent = n => classes(n).includes("elementor-widget-theme-post-content");
const isLoopItem = n => attr(n, "data-elementor-type") === "loop-item";
const isLoopWrapper = n => n.tagName && (n.childNodes ?? []).some(isLoopItem);
const pascal = v => v.replace(/[^a-zA-Z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : "")).replace(/^./, c => c.toUpperCase());
const camel = v => { const p = pascal(v); return p.charAt(0).toLowerCase() + p.slice(1); };

export function templateKey(content) {
  const find = n => {
    for (const c of n.childNodes ?? []) {
      const type = attr(c, "data-elementor-type");
      if (type && ["single-post", "single-page", "single", "wp-page", "archive"].includes(type)) return `${pascal(type)}${attr(c, "data-elementor-id")}`;
      const inner = c.tagName && find(c);
      if (inner) return inner;
    }
    return null;
  };
  return find(content);
}

const shape = n => n.tagName ? `${n.tagName}(${(n.childNodes ?? []).filter(c => c.tagName || c.nodeName === "#text").map(shape).join(",")})` : "#";
const isFlexible = (n, flexible) => flexible.has(attr(n, "data-id"));

// Elements (with an Elementor data-id) whose structure differs between pages
// are stored as HTML: the innermost differing elements first, repeated until
// everything else is a shared template.
function differingElements(nodes, done = new Set()) {
  const shapes = new Map();
  const walk = (n, i, trail) => {
    for (const c of n.childNodes ?? []) {
      if (!c.tagName) continue;
      const id = attr(c, "data-id");
      if (id) { const m = shapes.get(id) ?? { by: new Map(), parents: trail }; m.by.set(i, shape(c)); shapes.set(id, m); }
      walk(c, i, id ? [...trail, id] : trail);
    }
  };
  nodes.forEach((n, i) => walk(n, i, []));
  const differing = new Set([...shapes].filter(([id, m]) => !done.has(id) && (m.by.size !== nodes.length || new Set(m.by.values()).size > 1)).map(([id]) => id));
  // innermost: no other differing element has this one among its ancestors
  const ancestors = new Set([...differing].flatMap(id => shapes.get(id).parents));
  return [...differing].filter(id => !ancestors.has(id));
}

// Remove the data regions so only the template remains for comparison.
function strip(node, flexible = new Set()) {
  const copy = structuredClone(node);
  const walk = n => {
    if (isPostContent(n) || isFlexible(n, flexible)) { n.childNodes = []; return; }
    if (isLoopWrapper(n)) { n.childNodes = n.childNodes.filter(c => !isLoopItem(c) && !(c.nodeName === "#text" && !c.value.trim())); }
    for (const c of n.childNodes ?? []) walk(c);
  };
  walk(copy);
  return copy;
}

function slotName(slot, taken) {
  let p = slot.nodes[0], widget;
  while (p && !(widget = attr(p, "data-widget_type")) && !attr(p, "data-elementor-type")) p = p.parentNode;
  const base = widget ? camel(widget.replace(/\.default$/, "").replace(/^theme-/, "")) : "post";
  let name = base + pascal(slot.kind === "text" ? "text" : slot.name);
  for (let n = 2; taken.has(name); n++) name = base + pascal(slot.kind === "text" ? "text" : slot.name) + n;
  taken.add(name);
  return name;
}

// Card (loop item) templates: one component per loop template id.
export function buildCards(cardNodes) {
  const byId = new Map();
  for (const n of cardNodes) {
    const id = attr(n, "data-elementor-id");
    byId.set(id, [...(byId.get(id) ?? []), n]);
  }
  const cards = new Map();
  for (const [id, nodes] of byId) {
    let flexible = new Set();
    let clones = nodes.map(n => strip(n, flexible));
    let slots = diffVariants(clones);
    for (let round = 0; !slots && round < 8; round++) {
      const more = differingElements(clones, flexible);
      if (!more.length) break;
      more.forEach(x => flexible.add(x));
      clones = nodes.map(n => strip(n, flexible));
      slots = diffVariants(clones);
    }
    if (!slots || slots.some(s => s.kind === "attr" && s.values.some(v => v === undefined))) continue;
    const taken = new Set();
    const names = slots.map(s => slotName(s, taken));
    const values = clones.map((_, i) => Object.fromEntries(slots.map((s, j) => [names[j], s.values[i]])));
    // HTML of structurally varying parts, read from the original cards.
    nodes.forEach((n, i) => {
      const walk = x => { for (const c of x.childNodes ?? []) { if (isFlexible(c, flexible)) values[i][`html_${attr(c, "data-id")}`] = innerHTML(c); else walk(c); } };
      walk(n);
    });
    slots.forEach((s, j) => {
      const target = s.nodes[0];
      if (s.kind === "text") target.value = `${MARK}${names[j]}${MARK}`;
      else target.attrs.find(a => a.name === s.name).value = `${MARK}${names[j]}${MARK}`;
    });
    const name = `Card${id}`;
    const hook = (n, { pad }) => isFlexible(n, flexible)
      ? toJSX({ ...n, childNodes: [] }, { indent: 0 }, 0).replace(/^\s*<(\w+)(.*?) \/>$/s, `${pad}<$1$2 dangerouslySetInnerHTML={{ __html: p.html_${attr(n, "data-id")} }} />`)
      : undefined;
    cards.set(id, { name, jsx: toJSX(clones[0], { indent: 2, hook }), data: new Map(nodes.map((n, i) => [n, values[i]])) });
  }
  return cards;
}

// pages: [{ key, route, node }] sharing a template key. Returns null if the
// structure differs, else { jsx, data: Map(key -> data) }.
export function buildTemplate(name, pages, cards) {
  let flexible = new Set();
  let stripped = pages.map(p => strip(p.node, flexible));
  let slots = diffVariants(stripped);
  for (let round = 0; !slots && round < 8; round++) {
    const more = differingElements(stripped, flexible);
    if (!more.length) break;
    more.forEach(id => flexible.add(id));
    stripped = pages.map(p => strip(p.node, flexible));
    slots = diffVariants(stripped);
  }
  if (!slots) { buildTemplate.reason = "structure differs"; return null; }
  for (const s of slots) if (s.kind === "attr" && s.values.some(v => v === undefined)) { buildTemplate.reason = `attribute ${s.name} missing on some pages (${s.path})`; return null; }
  const taken = new Set(["body", "cards"]);
  const names = slots.map(s => slotName(s, taken));
  const data = new Map(pages.map((p, i) => [p.key, Object.fromEntries(slots.map((s, j) => [names[j], s.values[i]]))]));

  // Rich content and cards come from the original (unstripped) pages.
  for (const p of pages) {
    const d = data.get(p.key);
    const walk = n => {
      if (isPostContent(n)) d.body = innerHTML(n);
      else if (isFlexible(n, flexible)) { d[`html_${attr(n, "data-id")}`] = innerHTML(n); return; }
      else if (isLoopWrapper(n)) {
        d.cards = n.childNodes.filter(isLoopItem).map(c => { const card = cards.get(attr(c, "data-elementor-id")); return { card: card.name, ...card.data.get(c) }; });
      }
      for (const c of n.childNodes ?? []) walk(c);
    };
    walk(p.node);
  }

  // The template is the first stripped page with its slots marked.
  const template = stripped[0];
  slots.forEach((s, j) => {
    const target = s.nodes[0];
    if (s.kind === "text") target.value = `${MARK}${names[j]}${MARK}`;
    else target.attrs.find(a => a.name === s.name).value = `${MARK}${names[j]}${MARK}`;
  });
  const hook = (n, { pad }) => {
    if (isPostContent(n) || isFlexible(n, flexible)) {
      const field = isPostContent(n) ? "body" : `html_${attr(n, "data-id")}`;
      return toJSX({ ...n, childNodes: [] }, { indent: 0 }, 0).replace(/^\s*<(\w+)(.*?) \/>$/s, `${pad}<$1$2 dangerouslySetInnerHTML={{ __html: p.${field} }} />`);
    }
    if (n.tagName && n.childNodes?.some(c => attr(c, "id")?.startsWith("loop-") && c.tagName === "style") || (n.tagName && classes(n).includes("swiper-wrapper"))) {
      const lead = n.childNodes.map(c => toJSX(c, { indent: 0 }, 0).trim()).filter(Boolean);
      const open = toJSX({ ...n, childNodes: [] }, { indent: 0 }, 0).trim().replace(/ \/>$/, ">");
      return [`${pad}${open}`, `${pad}  {" "}`, ...lead.map(l => `${pad}  ${l}\n${pad}  {" "}`),
        `${pad}  {p.cards.map(({ card, ...c }, i) => { const Card = Cards[card]; return <Fragment key={i}><Card p={c} />{" "}</Fragment>; })}`,
        `${pad}</${n.tagName}>`].join("\n");
    }
  };
  return { jsx: toJSX(template, { indent: 2, hook }), data, names: [...names, ...[...flexible].map(id => `html_${id}`)] };
}
