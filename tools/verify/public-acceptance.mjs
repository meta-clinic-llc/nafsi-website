import { writeFile } from 'node:fs/promises';
import { inspectPublicDocument, localTarget } from './public-contract.mjs';

const base = process.env.NAFSI_LOCAL_URL;
if (!base || !['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) throw Error('Local preview required');
const report = { checkedAt: new Date().toISOString(), base, scope: 'Serial local HTTP checks; not browser accessibility, Lighthouse or visual parity certification', pages: [], destinations: [], assets: [], issues: [], externalLinksNotFetched: [] };
const sitemap = await (await fetch(base + '/sitemap.xml')).text();
const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname);
const documents = new Map();
async function readPage(path) {
  if (documents.has(path)) return documents.get(path);
  const response = await fetch(base + path, { redirect: 'manual', signal: AbortSignal.timeout(30000) });
  const html = await response.text();
  const record = { ...inspectPublicDocument(html, path), status: response.status, location: response.headers.get('location') };
  documents.set(path, record);
  return record;
}
for (const path of routes) {
  const page = await readPage(path);
  report.pages.push(page);
  if (page.status !== 200) report.issues.push({ path, code: 'sitemap-http', status: page.status });
  report.issues.push(...page.issues.map(issue => ({ path, ...issue })));
}
const destinations = new Map();
const assets = new Set();
const external = new Set();
for (const page of report.pages) {
  for (const link of page.links) {
    const target = localTarget(link.href, page.path, base);
    if (target) {
      const key = target.path + (target.fragment ? '#' + target.fragment : '');
      destinations.set(key, { ...target, referrers: [...(destinations.get(key)?.referrers || []), page.path] });
    } else external.add(link.href);
  }
  for (const asset of page.assets) {
    const target = localTarget(asset, page.path, base);
    if (target) assets.add(target.path);
  }
}
for (const [href, target] of destinations) {
  let page = await readPage(target.path);
  const chain = [target.path];
  while (page.location && page.status >= 300 && page.status < 400 && chain.length < 6) {
    const next = localTarget(page.location, page.path, base);
    if (!next || chain.includes(next.path)) break;
    chain.push(next.path);
    page = await readPage(next.path);
  }
  const fragmentFound = !target.fragment || page.ids.includes(target.fragment);
  report.destinations.push({ href, status: page.status, chain, fragmentFound });
  if (page.status !== 200 || !fragmentFound) report.issues.push({ code: page.status !== 200 ? 'broken-link' : 'missing-fragment', href, status: page.status, referrers: target.referrers });
}
for (const path of assets) {
  const response = await fetch(base + path, { signal: AbortSignal.timeout(30000), redirect: 'manual' });
  const bytes = (await response.arrayBuffer()).byteLength;
  const record = { path, status: response.status, decodedBytes: bytes, contentType: response.headers.get('content-type'), cache: response.headers.get('cache-control') };
  report.assets.push(record);
  if (response.status !== 200) report.issues.push({ code: 'broken-asset', path, status: response.status });
}
report.externalLinksNotFetched = [...external];
report.summary = { pages: report.pages.length, destinations: report.destinations.length, assets: report.assets.length, issues: report.issues.length };
await writeFile(process.argv[2], JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ...report.summary, issues: report.issues.slice(0, 25) }, null, 2));
process.exitCode = report.issues.length ? 1 : 0;
