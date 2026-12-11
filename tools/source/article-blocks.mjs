// Convert the supported WordPress article markup into structured, editable data.
// Unknown markup is rejected rather than silently losing content.
import { parseFragment } from "parse5";

import { articleAttributes as allowed, validateArticleBlocks } from "../../lib/article-block-schema.mjs";

export function articleBlocks(html) {
  function convert(node) {
    if (node.nodeName === "#text") return { text: node.value };
    if (!Object.hasOwn(allowed, node.tagName)) throw new Error(`Unsupported article node: ${node.nodeName}`);
    const attrs = {};
    for (const { name, value } of node.attrs) {
      if (!allowed[node.tagName].has(name)) throw new Error(`Unsupported article attribute: ${node.tagName}.${name}`);
      attrs[name] = value;
    }
    if (node.tagName === "span" && attrs.style && attrs.style !== "box-sizing: border-box; margin: 0px; padding: 0px;") {
      throw new Error("Unsupported article span style");
    }
    return { tag: node.tagName, attrs, children: (node.childNodes || []).map(convert) };
  }
  const blocks = parseFragment(html).childNodes.map(convert);
  validateArticleBlocks(blocks);
  return blocks;
}
