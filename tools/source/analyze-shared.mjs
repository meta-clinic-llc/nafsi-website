// For each shared Elementor template (header/footer/popup), check that every
// difference between pages can be derived from page facts.
import { readFile } from "node:fs/promises";
import { pageModel, attr } from "./page-model.mjs";
import { diffVariants, describe } from "./templatize.mjs";

const index = JSON.parse(await readFile("source/wordpress/index.json", "utf8"));
export const sharedTypes = new Set(["header", "footer", "popup"]);

export function findShared(node, out = []) {
  for (const c of node.childNodes ?? []) {
    const type = attr(c, "data-elementor-type");
    if (type && sharedTypes.has(type)) out.push({ key: `${type}-${attr(c, "data-elementor-id")}`, node: c });
    else if (c.tagName) findShared(c, out);
  }
  return out;
}

export function pageFacts(route, model, html) {
  const encoded = route.split("?")[0].split("/").map(s => encodeURIComponent(s).toLowerCase().replace(/%[0-9a-f]{2}/g, m => m)).join("/");
  const bodyClass = model.bodyAttrs.class ?? "";
  const postId = bodyClass.match(/\b(?:postid|page-id)-(\d+)/)?.[1] ?? html.match(/"post_id":"?(\d+)/)?.[1];
  const formUid = html.match(/forminator-field-email-1_([0-9a-f]+)/)?.[1];
  const alternates = [...html.matchAll(/<link rel="alternate" href="https:\/\/nafsihealth\.com([^"]+)" hreflang="(en|ar)"/g)];
  const locale = /lang="ar/.test(html.slice(0, 300)) ? "ar" : "en";
  const alternate = alternates.find(([, , lang]) => lang !== locale)?.[1];
  const query = route.includes("?") ? "?" + route.split("?")[1] : "";
  return { formUid, alternate, path: encoded + query, postId, locale };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const groups = {};
  for (const [route, entry] of Object.entries(index)) {
    const html = await readFile(`source/wordpress/${entry.desktop.file}`, "utf8");
    const model = pageModel(html);
    const facts = pageFacts(route, model, html);
    for (const { key, node } of findShared(model.body)) (groups[key] ??= []).push({ route, node, facts });
  }
  for (const [key, items] of Object.entries(groups)) {
    const slots = diffVariants(items.map(i => i.node));
    if (!slots) { console.log(`${key}: ${items.length} pages, STRUCTURE DIFFERS`); continue; }
    const report = slots.map(slot => {
      const templates = new Set(slot.values.map((v, i) => describe(v, items[i].facts)));
      return `${slot.kind}${slot.name ? ":" + slot.name : ""} -> ${[...templates].slice(0, 3).join(" | ")}${templates.size > 3 ? ` (+${templates.size - 3})` : ""}`;
    });
    console.log(`${key}: ${items.length} pages, ${slots.length} varying values`);
    for (const line of [...new Set(report)]) console.log("   ", line.slice(0, 220));
  }
}
