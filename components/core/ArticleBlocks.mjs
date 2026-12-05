import { createElement, Fragment } from "react";
import { reactProps } from "../../lib/html-attrs.mjs";
import { validateArticleBlocks } from "../../lib/article-block-schema.mjs";

function renderNode(node, key) {
  if (Object.hasOwn(node, "text")) return node.text;
  return createElement(node.tag, { ...reactProps(node.attrs), key },
    ...(node.children || []).map((child, index) => renderNode(child, index)));
}

export default function ArticleBlocks({ blocks }) {
  validateArticleBlocks(blocks);
  return createElement(Fragment, null, ...blocks.map((block, index) => renderNode(block, index)));
}
