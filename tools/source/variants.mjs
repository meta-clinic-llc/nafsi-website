// How many distinct versions of each shared Elementor template exist across pages.
import { readFile } from "node:fs/promises";
import { parse } from "parse5";
import { outerHTML } from "./jsx.mjs";
const index = JSON.parse(await readFile("source/wordpress/index.json", "utf8"));
const groups = {};
const find = (n, out) => { for (const c of n.childNodes ?? []) { const t = c.attrs?.find(a => a.name === "data-elementor-type")?.value; if (t && ["header", "footer", "popup"].includes(t)) out.push([`${t}:${c.attrs.find(a => a.name === "data-elementor-id").value}`, outerHTML(c)]); else find(c, out); } return out; };
for (const [route, entry] of Object.entries(index)) {
  const html = await readFile(`source/wordpress/${entry.desktop.file}`, "utf8");
  for (const [key, markup] of find(parse(html), [])) {
    const norm = markup.replace(/nonce[^,&"]{0,40}/gi, "");
    (groups[key] ??= new Map()).set(norm, [...(groups[key].get(norm) ?? []), route]);
  }
}
for (const [key, variants] of Object.entries(groups)) console.log(key, "variants:", variants.size, [...variants.values()].map(v => v.length).join(","));
if (process.argv[2]) {
  const variants = [...groups[process.argv[2]].keys()];
  const tokens = s => s.split(/(?=[<"\s])/);
  const a = tokens(variants[0]), b = new Set(tokens(variants[1]));
  const sa = new Set(a);
  console.log("A only:", a.filter(t => !b.has(t)).slice(0, 12));
  console.log("B only:", tokens(variants[1]).filter(t => !sa.has(t)).slice(0, 12));
}
