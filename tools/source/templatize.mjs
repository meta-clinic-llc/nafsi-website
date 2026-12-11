// Find the values that differ between several renders of the same Elementor
// template, and describe each one in terms of page facts so it can become a prop.
import { attr } from "./page-model.mjs";

const shape = node => node.tagName
  ? `${node.tagName}(${(node.childNodes ?? []).filter(c => c.tagName || c.nodeName === "#text").map(shape).join(",")})`
  : "#";

// Returns null when the variants are not structurally identical.
export function diffVariants(roots) {
  const shapes = new Set(roots.map(shape));
  if (shapes.size !== 1) return null;
  const slots = [];
  const walk = (nodes, path) => {
    const first = nodes[0];
    if (first.nodeName === "#text") {
      const values = nodes.map(n => n.value);
      if (new Set(values).size > 1) slots.push({ path, kind: "text", nodes, values });
      return;
    }
    if (!first.tagName) return;
    const names = new Set(nodes.flatMap(n => n.attrs.map(a => a.name)));
    for (const name of names) {
      const values = nodes.map(n => attr(n, name));
      if (new Set(values).size > 1) slots.push({ path, kind: "attr", name, nodes, values });
    }
    const lists = nodes.map(n => (n.childNodes ?? []).filter(c => c.tagName || c.nodeName === "#text"));
    lists[0].forEach((_, i) => walk(lists.map(l => l[i]), `${path}/${i}`));
  };
  walk(roots, "");
  return slots;
}

// Express a value as a template over page facts, e.g. "{path}" or "forminator-field-email-1_{formUid}".
export function describe(value, facts) {
  if (value === undefined) return null;
  const entries = Object.entries(facts).filter(([, v]) => v !== undefined && v !== null && String(v).length > 0)
    .sort(([, a], [, b]) => String(b).length - String(a).length);
  let template = value;
  for (const [name, fact] of entries) template = template.split(String(fact)).join(`{${name}}`);
  return template;
}
