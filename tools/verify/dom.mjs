// Compare the markup Next renders with the (localised) WordPress source, node by node.
// Usage: node tools/verify/dom.mjs [--base http://127.0.0.1:3207] [--mobile] [route...]
import { readFile } from "node:fs/promises";
import { parse } from "parse5";
import { pageModel, attr } from "../source/page-model.mjs";

const args = process.argv.slice(2);
const flag = name => { const i = args.indexOf(name); if (i === -1) return false; args.splice(i, 1); return true; };
const option = (name, fallback) => { const i = args.indexOf(name); if (i === -1) return fallback; return args.splice(i, 2)[1]; };
const base = option("--base", "http://127.0.0.1:3207");
const mobile = flag("--mobile");
const verbose = flag("--verbose");
const index = JSON.parse(await readFile("source/wordpress/index.json", "utf8"));
const routes = args.length ? args : Object.keys(index);
const agent = mobile
  ? "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
  : "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0 Safari/537.36";

const ignoredHead = node => (node.tagName === "meta" && (attr(node, "name") === "viewport" || node.attrs.some(a => a.name === "charset")))
  || attr(node, "data-n-css") !== undefined || attr(node, "data-next-head") !== undefined;

// Flatten into comparable tokens.
function tokens(node, out = [], path = "") {
  for (const child of node.childNodes ?? []) {
    if (child.nodeName === "#comment") continue;
    if (child.nodeName === "#text") {
      const parent = node.tagName;
      const raw = ["script", "style", "pre", "textarea", "title"].includes(parent);
      const value = raw ? child.value : child.value.replace(/[ \t\n\r\f]+/g, " ");
      const blockParent = ["html", "head", "body"].includes(parent) || (parent === "div" && attr(node, "id") === "page");
      if (value === " " && blockParent) continue;
      if (value === " " && !raw) { if (out.at(-1)?.text !== " ") out.push({ path, text: " " }); continue; }
      if (value) out.push({ path, text: value });
      continue;
    }
    if (!child.tagName) continue;
    if (path === "/html/head" && ignoredHead(child)) continue;
    if (child.tagName === "div" && attr(child, "id") === "__next") { tokens(child, out, path); continue; }
    const attrs = child.attrs.map(a => {
      let value = a.value;
      if (["itemscope", "async", "defer", "hidden", "autoplay", "muted", "loop", "playsinline", "disabled", "checked", "required", "readonly", "novalidate", "multiple", "selected", "allowfullscreen", "nomodule", "open"].includes(a.name)) value = "";
      if (a.name === "class") value = value.split(/\s+/).filter(Boolean).sort().join(" ");
      if (a.name === "style") value = value.split(";").map(s => s.trim().replace(/\s*:\s*/, ":")).filter(Boolean).join(";");
      return `${a.name.toLowerCase()}=${value}`;
    }).sort();
    const here = `${path}/${child.tagName}`;
    out.push({ path: here, open: child.tagName, attrs });
    tokens(child.tagName === "template" ? child.content : child, out, here);
    out.push({ path: here, close: child.tagName });
  }
  return out;
}
const show = t => t.text !== undefined ? `text ${JSON.stringify(t.text.slice(0, 140))}` : t.open ? `<${t.open} ${t.attrs.join(" ").slice(0, 300)}>` : `</${t.close}>`;

// React hoists <meta>/<link>/<title> in the head; their order has no effect.
// Scripts, styles and stylesheets keep a strict order.
function normalizeHead(list) {
  const start = list.findIndex(t => t.path === "/html/head" && t.open === "head");
  const end = list.findIndex(t => t.path === "/html/head" && t.close === "head");
  if (start === -1 || end === -1) return list;
  const groups = [];
  for (let i = start + 1; i < end; i++) {
    const t = list[i];
    if (t.path === "/html/head/" + t.open && t.open) groups.push([t]);
    else groups.at(-1)?.push(t);
  }
  const ordered = g => ["script", "style", "noscript"].includes(g[0].open) || (g[0].open === "link" && g[0].attrs.some(a => a === "rel=stylesheet"));
  const key = g => g.map(show).join("|");
  const strict = groups.filter(ordered);
  const loose = groups.filter(g => !ordered(g)).sort((a, b) => key(a).localeCompare(key(b)));
  return [...list.slice(0, start + 1), ...strict.flat(), ...loose.flat(), ...list.slice(end)];
}

let failures = 0;
for (const route of routes) {
  const entry = index[route];
  // WordPress's mobile markup equals desktop apart from random loop order and the
  // device body class, so the desktop capture with the phone class is the reference.
  const reference = pageModel(await readFile(`source/wordpress/${entry.desktop.file}`, "utf8"));
  if (mobile && reference.bodyAttrs.class) reference.body.attrs.find(a => a.name === "class").value = reference.bodyAttrs.class.replace("ast-desktop", "ast-header-break-point");
  const expected = normalizeHead(tokens({ childNodes: [{ tagName: "html", attrs: Object.entries(reference.htmlAttrs).map(([name, value]) => ({ name, value })), childNodes: [reference.head, reference.body] }] }));
  const response = await fetch(base + encodeURI(route).replace(/%25/g, "%"), { headers: { "user-agent": agent } });
  const actual = normalizeHead(tokens(parse(await response.text())));
  let first = -1;
  const length = Math.max(expected.length, actual.length);
  const differences = [];
  for (let i = 0; i < length; i++) {
    if (show(expected[i] ?? {}) !== show(actual[i] ?? {})) {
      if (first === -1) first = i;
      differences.push(i);
      if (differences.length > 5) break;
    }
  }
  if (first === -1 && response.status === (entry.desktop.status ?? 200)) { if (verbose) console.log("OK  ", route); continue; }
  failures++;
  console.log(`DIFF ${response.status} ${route} (${expected.length} vs ${actual.length} tokens)`);
  for (const i of differences.slice(0, verbose ? 6 : 2)) {
    console.log(`   at ${expected[i]?.path ?? actual[i]?.path}`);
    console.log(`     wp:   ${show(expected[i] ?? {})}`);
    console.log(`     next: ${show(actual[i] ?? {})}`);
  }
}
console.log(`${routes.length - failures}/${routes.length} pages identical${mobile ? " (mobile)" : ""}`);
