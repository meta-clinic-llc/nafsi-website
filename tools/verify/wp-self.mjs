// How does WordPress's mobile HTML differ from its desktop HTML for the same page?
import { readFile } from "node:fs/promises";
import { pageModel } from "../source/page-model.mjs";
const index = JSON.parse(await readFile("source/wordpress/index.json", "utf8"));
const flat = m => {
  const out = [];
  const walk = (n, path) => { for (const c of n.childNodes ?? []) { if (c.tagName) { out.push(`${path}/${c.tagName} ${c.attrs.map(a => a.name + "=" + (a.name === "class" ? a.value.split(/\s+/).sort().join(" ") : a.value)).sort().join(" ")}`); walk(c, path + "/" + c.tagName); } else if (c.nodeName === "#text" && c.value.trim()) out.push(c.value.trim()); } };
  walk(m.head, "head"); walk(m.body, "body"); return out;
};
const kinds = {};
for (const [route, e] of Object.entries(index)) {
  const a = flat(pageModel(await readFile(`source/wordpress/${e.desktop.file}`, "utf8")));
  const b = flat(pageModel(await readFile(`source/wordpress/${e.mobile.file}`, "utf8")));
  const diffs = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) diffs.push(i);
  const classify = i => {
    const x = (a[i] ?? "") + " ||| " + (b[i] ?? "");
    if (/ast-desktop|ast-header-break-point/.test(x)) return "body device class";
    if (/e-loop-item-\d+|post-\d+ /.test(x) || /^\/?[a-z0-9-]+\/?$/.test(a[i] ?? "")) return "random recommended/loop order";
    if (/counter_[0-9a-f]+|data-uid|forminator-field|_[0-9a-f]{13}/.test(x)) return "random id";
    if (/nonce|[0-9a-f]{10}/.test(x)) return "token";
    return "OTHER: " + x.slice(0, 200);
  };
  for (const k of new Set(diffs.map(classify))) (kinds[k] ??= []).push(route);
}
for (const [k, v] of Object.entries(kinds)) console.log(String(v.length).padStart(4), k, k.startsWith("OTHER") ? v.slice(0, 3) : "");
