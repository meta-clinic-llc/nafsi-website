// Mirror every static asset the WordPress pages reference, so the Next site
// renders from local files. One request at a time, with retries on 5xx.
//   nafsihealth.com/<path>  -> public/<path>
//   other hosts             -> public/vendor/<hash>.<ext>  (mapping in content/vendor.json)
import { mkdir, readFile, writeFile, readdir, stat } from "node:fs/promises";
import { dirname, extname, join } from "node:path";
import { createHash } from "node:crypto";
import { patchLegacyAsset } from "./patch-legacy-assets.mjs";

const origin = "https://nafsihealth.com";
const chrome = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0 Safari/537.36";
const assetExt = /\.(css|js|mjs|png|jpe?g|gif|svg|webp|avif|ico|woff2?|ttf|otf|eot|mp4|webm|json|pdf|xml|txt)$/i;
const vendorHosts = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|nafsihealth-files-eu\.s3\.eu-central-1\.amazonaws\.com|s\.w\.org|secure\.gravatar\.com)\//;
const refresh = process.argv.includes("--refresh");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const vendor = JSON.parse(await readFile("content/vendor.json", "utf8").catch(() => "{}"));
const done = new Map();
let fetched = 0, kept = 0, failed = [];

const decode = value => value.replace(/\\\//g, "/").replace(/&amp;/g, "&").replace(/&#0?38;/g, "&").replace(/\\u0026/g, "&");

export function extract(text) {
  const urls = new Set();
  const pattern = /(?:https?:)?(?:\\?\/){2}[a-z0-9.-]+\.[a-z]{2,}(?:\\?\/[^\s"'()<>,]*)?/gi;
  for (const match of decode(text).matchAll(pattern)) {
    let url = match[0].replace(/\\$/, "").replace(/[).;]+$/, "");
    if (url.startsWith("//")) url = "https:" + url;
    urls.add(url);
  }
  // Google Fonts URLs carry comma-separated weights.
  for (const match of decode(text).matchAll(/https:\/\/fonts\.googleapis\.com\/css2?\?[^\s"'<>()]+/g)) urls.add(match[0]);
  return urls;
}

const isOwn = url => /^https?:\/\/(www\.)?nafsihealth\.com\//.test(url);
function localPath(url) {
  const address = new URL(url);
  if (isOwn(url)) return decodeURIComponent(address.pathname);
  const hash = createHash("sha1").update(url).digest("hex").slice(0, 20);
  let ext = extname(address.pathname);
  if (address.hostname === "fonts.googleapis.com") ext = ".css";
  return `/vendor/${hash}${ext}`;
}

async function download(url) {
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const response = await fetch(url, { headers: { "user-agent": chrome, accept: "*/*" } });
      if (response.status === 404 || response.status === 410 || response.status === 403) return { status: response.status };
      if (response.ok) return { status: 200, body: Buffer.from(await response.arrayBuffer()), type: response.headers.get("content-type") ?? "" };
    } catch {}
    await sleep(1500 * (attempt + 1));
  }
  return { status: 0 };
}

async function mirror(url) {
  url = url.replace(/#.*$/, "");
  if (done.has(url)) return done.get(url);
  const path = localPath(url);
  done.set(url, path);
  const file = join("public", path);
  const existing = await stat(file).catch(() => null);
  const isText = /\.(css|js|json|svg)$/i.test(path) || new URL(url).hostname === "fonts.googleapis.com";
  let body;
  if (existing && !(refresh && isText)) {
    kept++;
    if (!isText) return path;
    body = await readFile(file);
  } else {
    const result = await download(url);
    await sleep(250);
    if (result.status !== 200) { failed.push(`${result.status} ${url}`); done.set(url, null); return null; }
    body = /\.js$/i.test(path) ? Buffer.from(patchLegacyAsset(path, result.body.toString("utf8"))) : result.body;
    fetched++;
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, body);
  }
  if (!isOwn(url)) vendor[url] = path;
  if (/\.css$/i.test(path)) await mirrorStylesheet(url, file, body.toString("utf8"));
  return path;
}

// Stylesheets reference fonts and images relative to their own URL.
async function mirrorStylesheet(url, file, css) {
  let changed = false;
  const rewritten = [];
  for (const match of css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) {
    const reference = match[2].trim();
    if (reference.startsWith("data:") || reference.startsWith("#") || reference.startsWith("/vendor/")) continue;
    const absolute = new URL(reference, url).href;
    const local = (isOwn(absolute) || vendorHosts.test(absolute)) ? await mirror(absolute) : null;
    if (local && (!isOwn(url) || /^(https?:)?\/\//.test(reference))) rewritten.push([match[0], `url(${match[1]}${local}${match[1]})`]);
  }
  for (const [from, to] of rewritten) { css = css.split(from).join(to); changed = true; }
  if (changed) await writeFile(file, css);
}

const sources = [];
for (const name of await readdir("source/wordpress")) {
  if (name.endsWith(".html")) sources.push(await readFile(join("source/wordpress", name), "utf8"));
}
const candidates = new Set();
for (const html of sources) for (const url of extract(html)) candidates.add(url.replace(/^http:\/\//, "https://"));
const queue = [...candidates].filter(url => {
  try {
    const { pathname, hostname } = new URL(url);
    if (isOwn(url)) return assetExt.test(pathname) && !/\/(wp-json|feed|xmlrpc)\b/.test(pathname);
    if (hostname === "fonts.googleapis.com") return pathname.startsWith("/css");
    return vendorHosts.test(url) && (assetExt.test(pathname) || /\/avatar\//.test(pathname));
  } catch { return false; }
});
console.log(`assets referenced: ${queue.length}`);
for (const url of queue) await mirror(url);
await writeFile("content/vendor.json", JSON.stringify(Object.fromEntries(Object.entries(vendor).sort()), null, 2));
console.log({ fetched, kept, failed: failed.length });
if (failed.length) console.log(failed.slice(0, 40).join("\n"));
