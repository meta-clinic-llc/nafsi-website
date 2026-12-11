// Which values differ between the #content of pages that share a template,
// once rich-content regions and repeated loop items are treated as data.
// Usage: node tools/source/analyze-template.mjs <body-class-regex> [elementor-template-id]
import { readFile } from "node:fs/promises";
import { pageModel, attr } from "./page-model.mjs";
import { diffVariants } from "./templatize.mjs";
import { outerHTML } from "./jsx.mjs";

const [pattern, templateId] = process.argv.slice(2);
const index = JSON.parse(await readFile("source/wordpress/index.json", "utf8"));
const classes = n => (attr(n, "class") ?? "").split(/\s+/);
export const opaque = n => classes(n).includes("elementor-widget-theme-post-content")
  || (classes(n).includes("swiper-wrapper")) || classes(n).includes("elementor-loop-container") && !classes(n).includes("swiper");

const find = (n, test) => { if (test(n)) return n; for (const c of n.childNodes ?? []) { const f = find(c, test); if (f) return f; } return null; };
const strip = n => {
  if (!n.tagName) return n;
  if (opaque(n)) { n.childNodes = []; n.attrs.push({ name: "data-opaque", value: "1" }); return n; }
  for (const c of n.childNodes ?? []) strip(c);
  return n;
};
const groups = {};
for (const [route, entry] of Object.entries(index)) {
  const model = pageModel(await readFile(`source/wordpress/${entry.desktop.file}`, "utf8"));
  if (!new RegExp(pattern).test(model.bodyAttrs.class ?? "")) continue;
  const root = templateId ? find(model.body, n => attr(n, "data-elementor-id") === templateId) : find(model.body, n => attr(n, "id") === "content");
  if (!root) continue;
  const id = attr(find(model.body, n => attr(n, "data-elementor-type") === "single-post" || attr(n, "data-elementor-type") === "single-page") ?? root, "data-elementor-id") ?? "?";
  (groups[id] ??= []).push({ route, node: strip(structuredClone(root)) });
}
for (const [id, items] of Object.entries(groups)) {
  const slots = diffVariants(items.map(i => i.node));
  console.log(`template ${id}: ${items.length} pages`, slots ? `${slots.length} varying values` : "STRUCTURE DIFFERS");
  if (!slots) {
    const shapes = new Map();
    for (const i of items) { const k = outerHTML(i.node).replace(/>[^<]*</g, "><").replace(/ [a-z-]+="[^"]*"/g, "").length; shapes.set(k, [...(shapes.get(k) ?? []), decodeURI(i.route)]); }
    for (const [k, v] of shapes) console.log("   shape", k, v.slice(0, 3));
    continue;
  }
  for (const s of slots) {
    const owner = s.kind === "text" ? "text" : s.name;
    let p = s.nodes[0]; const trail = [];
    while (p && trail.length < 4) { const d = attr(p, "data-id"); const w = attr(p, "data-widget_type"); if (d || w) trail.push(`${w ?? ""}@${d ?? ""}`); p = p.parentNode; }
    console.log(`   ${owner.padEnd(10)} ${trail.slice(0, 2).join(" < ").padEnd(60)} ${JSON.stringify(s.values[0]).slice(0, 70)}`);
  }
}
