// Converts parse5 nodes into JSX source that server-renders to equivalent markup.
// Strings may contain slot markers (\u0001name\u0001); they become prop expressions.
import { booleanAttributes, propName, styleObject } from "../../lib/html-attrs.mjs";

const voids = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const rawText = new Set(["script", "style", "noscript", "template", "textarea", "title", "xmp", "iframe"]);
export const MARK = "\u0001";

export const js = value => JSON.stringify(value).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

// A string literal, or a concatenation with prop references when it has slots.
export function literal(value, scope = "p") {
  if (!value.includes(MARK)) return js(value);
  const parts = value.split(MARK);
  const pieces = parts.map((part, i) => (i % 2 ? `${scope}.${part}` : part && js(part))).filter(Boolean);
  return pieces.length === 1 && parts.length === 3 && !parts[0] && !parts[2] ? `String(${pieces[0]})` : pieces.join(" + ");
}

const escapeText = value => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/ /g, "&nbsp;");
const escapeAttr = value => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/ /g, "&nbsp;");
const attrName = a => (a.prefix ? `${a.prefix}:` : "") + a.name;

export function innerHTML(node) {
  return (node.childNodes ?? []).map(outerHTML).join("");
}
export function outerHTML(node) {
  if (node.nodeName === "#text") {
    const parent = node.parentNode?.tagName;
    return parent && ["script", "style"].includes(parent) ? node.value : escapeText(node.value);
  }
  if (node.nodeName === "#comment") return `<!--${node.data}-->`;
  if (!node.tagName) return "";
  const attrs = node.attrs.map(a => ` ${attrName(a)}="${escapeAttr(a.value)}"`).join("");
  const content = node.tagName === "template" ? innerHTML(node.content) : innerHTML(node);
  return voids.has(node.tagName) ? `<${node.tagName}${attrs}>` : `<${node.tagName}${attrs}>${content}</${node.tagName}>`;
}

export function attributes(node, inSvg = false) {
  const parts = [];
  // A String object keeps React 19 from adding <link rel=preload> for images.
  const imageUrl = node.tagName === "img";
  for (const a of node.attrs) {
    const name = attrName(a);
    if (name === "style") {
      if (a.value.includes(MARK)) throw new Error("slot inside style attribute");
      parts.push(`style={${js(styleObject(a.value))}}`);
    } else if (booleanAttributes.has(name) && !inSvg) {
      parts.push(propName(name));
    } else if (imageUrl && (name === "src" || name === "srcset")) {
      parts.push(`${propName(name, inSvg)}={new String(${literal(a.value)})}`);
    } else {
      parts.push(`${propName(name, inSvg)}={${literal(a.value)}}`);
    }
  }
  return parts.length ? " " + parts.join(" ") : "";
}

// options.hook(node, ctx) may return replacement JSX for a node.
export function toJSX(node, options = {}, depth = 0, inSvg = false, preserve = false) {
  const pad = "  ".repeat(depth + (options.indent ?? 0));
  if (options.hook) {
    const replaced = options.hook(node, { depth, inSvg, pad });
    if (replaced !== undefined) return replaced;
  }
  if (node.nodeName === "#text") {
    if (!preserve && /^[ \t\n\r\f]+$/.test(node.value)) return `${pad}{" "}`;
    return `${pad}{${literal(node.value)}}`;
  }
  if (node.nodeName === "#comment" || !node.tagName) return "";
  const tag = node.tagName;
  const svg = inSvg || tag === "svg";
  if (rawText.has(tag)) {
    const html = tag === "template" ? innerHTML(node.content) : innerHTML(node);
    if (tag === "textarea") return `${pad}<textarea${attributes(node)} defaultValue={${literal(node.childNodes.map(c => c.value ?? "").join(""))}} />`;
    if (tag === "title") return `${pad}<title${attributes(node)}>{${literal(node.childNodes.map(c => c.value ?? "").join(""))}}</title>`;
    // React 19 hoists async scripts unless they carry an event handler.
    const keepInPlace = tag === "script" && node.attrs.some(a => a.name === "async") && node.attrs.some(a => a.name === "src") ? " onLoad={keep}" : "";
    if (!html) return `${pad}<${tag}${attributes(node)}${keepInPlace} />`;
    return `${pad}<${tag}${attributes(node)} dangerouslySetInnerHTML={{ __html: ${literal(html)} }} />`;
  }
  if (tag === "select") {
    const selected = [];
    const walk = n => { for (const c of n.childNodes ?? []) { if (c.tagName === "option" && c.attrs.some(a => a.name === "selected")) selected.push(c.attrs.find(a => a.name === "value")?.value ?? c.childNodes.map(t => t.value ?? "").join("")); walk(c); } };
    walk(node);
    const extra = selected.length ? ` defaultValue={${js(node.attrs.some(a => a.name === "multiple") ? selected : selected[0])}}` : "";
    const strip = c => c.tagName === "option" ? { ...c, attrs: c.attrs.filter(a => a.name !== "selected") } : c;
    const kids = node.childNodes.map(c => toJSX(strip(c), options, depth + 1, svg, preserve)).filter(Boolean).join("\n");
    return `${pad}<select${attributes(node)}${extra}>\n${kids}\n${pad}</select>`;
  }
  // React drops inline on* handlers; keep such children as markup.
  // React also hoists <meta>, <title> and non-stylesheet <link> out of the body.
  const hasHandler = n => n.attrs?.some(a => /^on[a-z]+$/i.test(a.name));
  const hoistable = n => n.tagName === "meta" || (n.tagName === "title" && !svg)
    || (n.tagName === "link" && !n.attrs.some(a => a.name === "rel" && a.value === "stylesheet"));
  if ((node.childNodes ?? []).some(n => hasHandler(n) || hoistable(n))) {
    return `${pad}<${tag}${attributes(node, svg)} dangerouslySetInnerHTML={{ __html: ${literal(innerHTML(node))} }} />`;
  }
  const attrs = attributes(node, svg);
  if (voids.has(tag) || !node.childNodes.length) return `${pad}<${tag}${attrs} />`;
  const keep = preserve || tag === "pre";
  const kids = node.childNodes.map(c => toJSX(c, options, depth + 1, svg && tag !== "foreignObject", keep)).filter(Boolean).join("\n");
  return `${pad}<${tag}${attrs}>\n${kids}\n${pad}</${tag}>`;
}
