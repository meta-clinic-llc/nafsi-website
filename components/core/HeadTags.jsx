// Renders <head> entries stored as data (SEO, stylesheets, inline config).
import { createElement } from "react";
import { reactProps } from "../../lib/html-attrs.mjs";
import { keep } from "./keep.mjs";

export default function HeadTags({ items }) {
  return items.map(({ tag, attrs, html }, i) => {
    const props = { key: i, ...reactProps(attrs) };
    if (tag === "title") return createElement("title", props, html ?? "");
    if (html) props.dangerouslySetInnerHTML = { __html: html };
    if (tag === "script" && props.async && props.src) props.onLoad = keep;
    return createElement(tag, props);
  });
}
