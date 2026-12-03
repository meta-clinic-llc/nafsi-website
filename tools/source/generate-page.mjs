// Validation step: convert complete WordPress pages into React components.
// Usage: node tools/source/generate-page.mjs <route> [route...]
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { pageModel, attr } from "./page-model.mjs";
import { toJSX, js } from "./jsx.mjs";

const index = JSON.parse(await readFile("source/wordpress/index.json", "utf8"));
const registryFile = "components/generated/registry.json";
const registry = JSON.parse(await readFile(registryFile, "utf8").catch(() => "{}"));
await mkdir("components/generated", { recursive: true });

for (const route of process.argv.slice(2)) {
  const entry = index[route];
  if (!entry) throw new Error(`unknown route ${route}`);
  const model = pageModel(await readFile(`source/wordpress/${entry.desktop.file}`, "utf8"));
  const key = "P" + createHash("sha1").update(route).digest("hex").slice(0, 10);
  let viewport;
  const headNodes = model.head.childNodes.filter(n => {
    if (n.tagName === "meta" && attr(n, "name") === "viewport") { viewport = attr(n, "content"); return false; }
    if (n.tagName === "meta" && n.attrs.some(a => a.name === "charset")) return false;
    return n.tagName || (n.nodeName === "#text" && n.value.trim());
  });
  const head = headNodes.map(n => toJSX(n, { indent: 3 })).join("\n");
  const body = model.body.childNodes.map(n => toJSX(n, { indent: 3 })).filter(Boolean).join("\n");
  await writeFile(`components/generated/${key}.jsx`, `// Generated from ${route}
export const document = ${js({ html: model.htmlAttrs, body: model.bodyAttrs, viewport })};

export function Head() {
  return (
    <>
${head}
    </>
  );
}

export function Body() {
  return (
    <>
${body}
    </>
  );
}
`);
  registry[route] = key;
  console.log(key, route);
}
await writeFile(registryFile, JSON.stringify(registry, null, 2));
const modules = Object.values(registry);
await writeFile("components/generated/index.js", modules.map(k => `import * as ${k} from "./${k}.jsx";`).join("\n")
  + `\nimport registry from "./registry.json";\nconst modules = { ${modules.join(", ")} };\nexport const pages = Object.fromEntries(Object.entries(registry).map(([route, key]) => [route, modules[key]]));\n`);
