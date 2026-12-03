import { readFile } from "node:fs/promises";
import { pageModel, attr } from "./page-model.mjs";
import { outerHTML } from "./jsx.mjs";
const index = JSON.parse(await readFile("source/wordpress/index.json", "utf8"));
const label = n => n.tagName + (attr(n, "id") ? "#" + attr(n, "id") : "") + (attr(n, "data-elementor-type") ? `[${attr(n, "data-elementor-type")}-${attr(n, "data-elementor-id")}]` : "") + (attr(n, "src") ? " src=" + attr(n, "src").split("?")[0].split("/").slice(-1) : "");
const stats = new Map();
let pages = 0;
for (const entry of Object.values(index)) {
  pages++;
  const model = pageModel(await readFile(`source/wordpress/${entry.desktop.file}`, "utf8"));
  const nodes = model.body.childNodes.filter(n => n.tagName);
  const page = nodes.find(n => attr(n, "id") === "page");
  for (const n of [...nodes.filter(n => n !== page), ...(page?.childNodes.filter(c => c.tagName) ?? [])]) {
    const key = label(n);
    const s = stats.get(key) ?? { pages: 0, variants: new Set() };
    s.pages++; s.variants.add(outerHTML(n).replace(/nonce[^,&"]{0,40}/gi, "").replace(/\b[0-9a-f]{10,13}\b/g, "")); stats.set(key, s);
  }
}
for (const [key, s] of stats) console.log(String(s.pages).padStart(3), String(s.variants.size).padStart(3), key.slice(0, 110));
