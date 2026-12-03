// Parse a WordPress page into document attributes, head nodes and body nodes,
// with URLs localised and tracking removed.
import { parse } from "parse5";
import { isSeoNode, isTrackingScript, localizeText } from "./localize.mjs";
import { innerHTML } from "./jsx.mjs";

export const attr = (node, name) => node.attrs?.find(a => a.name === name)?.value;
export const children = node => (node.childNodes ?? []).filter(c => c.tagName);

function localizeNode(node) {
  if (node.nodeName === "#text") { node.value = localizeText(node.value); return; }
  if (!node.tagName) return;
  if (isSeoNode(node)) return;
  for (const a of node.attrs) a.value = localizeText(a.value);
  for (const c of node.childNodes ?? []) localizeNode(c);
  if (node.content) for (const c of node.content.childNodes ?? []) localizeNode(c);
}

function dropTracking(parent) {
  parent.childNodes = (parent.childNodes ?? []).filter(node => {
    if (node.nodeName === "#comment") return false;
    if (node.tagName === "script") {
      const text = (attr(node, "src") ?? "") + " " + (attr(node, "id") ?? "") + " " + innerHTML(node);
      if (isTrackingScript(text)) return false;
    }
    if (node.tagName === "noscript" && /facebook\.com\/tr\?|googletagmanager\.com\/ns\.html/i.test(innerHTML(node))) return false;
    if (node.tagName === "link" && /googletagmanager|google-analytics|connect\.facebook/.test(attr(node, "href") ?? "")) return false;
    dropTracking(node);
    return true;
  });
}

export function pageModel(html) {
  const document = parse(html);
  const root = document.childNodes.find(n => n.tagName === "html");
  dropTracking(root);
  localizeNode(root);
  const head = root.childNodes.find(n => n.tagName === "head");
  const body = root.childNodes.find(n => n.tagName === "body");
  const attrs = node => Object.fromEntries(node.attrs.map(a => [a.name, a.value]));
  return { htmlAttrs: attrs(root), bodyAttrs: attrs(body), head, body };
}
