import { readFile } from "node:fs/promises";
import { pageModel, attr } from "./page-model.mjs";
import { diffVariants } from "./templatize.mjs";
const index = JSON.parse(await readFile("source/wordpress/index.json", "utf8"));
const groups = {};
const walk = (n, f) => { for (const c of n.childNodes ?? []) { if (attr(c, "data-elementor-type") === "loop-item") f(c); else walk(c, f); } };
for (const [route, entry] of Object.entries(index)) {
  const model = pageModel(await readFile(`source/wordpress/${entry.desktop.file}`, "utf8"));
  walk(model.body, n => (groups[attr(n, "data-elementor-id")] ??= []).push({ route, n }));
}
for (const [id, items] of Object.entries(groups)) {
  const slots = diffVariants(items.map(i => i.n));
  console.log(`loop-item ${id}: ${items.length} cards on ${new Set(items.map(i => i.route)).size} pages`, slots ? `${slots.length} varying` : "STRUCTURE DIFFERS");
  for (const s of slots ?? []) {
    let p = s.nodes[0], w; while (p && !(w = attr(p, "data-widget_type"))) p = p.parentNode;
    console.log(`   ${(s.kind === "text" ? "text" : s.name).padEnd(10)} ${(w ?? "-").padEnd(28)} ${new Set(s.values).size} values  e.g. ${JSON.stringify(s.values[0]).slice(0, 80)}`);
  }
}
