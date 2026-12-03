import { parse } from "parse5";
import { readFileSync } from "node:fs";
const [file, depth = "5"] = process.argv.slice(2);
const doc = parse(readFileSync(file, "utf8"));
const attr = (n, k) => n.attrs?.find(a => a.name === k)?.value;
const size = n => n.nodeName === "#text" ? n.value.length : (n.childNodes ?? []).reduce((s, c) => s + size(c), 0) + 20;
const walk = (n, d) => {
  for (const c of n.childNodes ?? []) {
    if (!c.tagName) continue;
    const label = [c.tagName, attr(c, "id") && "#" + attr(c, "id"), attr(c, "data-elementor-type") && `[${attr(c, "data-elementor-type")}:${attr(c, "data-elementor-id")}]`, attr(c, "data-id") && `@${attr(c, "data-id")}`, attr(c, "data-widget_type") && `{${attr(c, "data-widget_type")}}`, (attr(c, "class") ?? "").split(" ").slice(0, 3).join(".")].filter(Boolean).join(" ");
    console.log("  ".repeat(d) + label + "  ~" + size(c));
    if (d < +depth) walk(c, d + 1);
  }
};
walk(doc.childNodes.find(n => n.tagName === "html").childNodes.find(n => n.tagName === "body"), 0);
