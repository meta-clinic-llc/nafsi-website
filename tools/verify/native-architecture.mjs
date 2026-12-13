import { writeFile } from 'node:fs/promises';
import { parse } from 'parse5';
import { sitemapEntries } from '../../lib/site-sitemap.mjs';

const base = process.env.NAFSI_LOCAL_URL;
if (!base || !['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) throw Error('NAFSI_LOCAL_URL must be local');
const report = { base, checkedAt: new Date().toISOString(), native: [], legacy: [], errors: [] };
const attribute = (node, key) => node.attrs?.find(entry => entry.name === key)?.value;
const descendants = node => [node, ...(node.childNodes || []).flatMap(descendants)];
const text = node => node.value || (node.childNodes || []).map(text).join('');
for (const entry of await sitemapEntries()) {
  const path = decodeURIComponent(new URL(entry.url).pathname);
  const response = await fetch(base + path, { redirect: 'manual', signal: AbortSignal.timeout(30000) });
  const html = await response.text();
  const nodes = descendants(parse(html));
  const native = nodes.some(node => attribute(node, 'data-nafsi-renderer') === 'next-app-router-native');
  const record = { path, status: response.status, htmlBytes: Buffer.byteLength(html) };
  if (native) {
    const assets = nodes.filter(node => node.tagName === 'script' && attribute(node, 'src') || node.tagName === 'link' && attribute(node, 'rel') === 'stylesheet').map(node => attribute(node, 'src') || attribute(node, 'href'));
    const oldAssets = assets.filter(asset => !asset.startsWith('/_next/'));
    const oldWidgets = nodes.filter(node => attribute(node, 'data-elementor-type') || attribute(node, 'data-widget_type') || /(?:^|\s)elementor(?:-|\s)/.test(attribute(node, 'class') || ''));
    const schemas = nodes.filter(node => node.tagName === 'script' && attribute(node, 'type') === 'application/ld+json').map(node => JSON.parse(text(node)));
    const organization = schemas.some(schema => schema['@type'] === 'MedicalOrganization');
    const headings = nodes.filter(node => node.tagName === 'h1');
    Object.assign(record, { oldAssets, legacyWidgets: oldWidgets.length, medicalOrganization: organization, h1Count: headings.length });
    if (oldAssets.length || oldWidgets.length || !organization || headings.length !== 1) report.errors.push(path + ': native architecture contract failed');
    report.native.push(record);
  } else report.legacy.push(record);
  if (response.status !== 200 || !native) report.errors.push(path + ': route migration coverage mismatch');
}
if (report.native.length !== 104 || report.legacy.length) report.errors.push('Expected all 104 sitemap URLs to use native Next components');
await writeFile(process.argv[2], JSON.stringify(report, null, 2));
console.log(JSON.stringify({ native: report.native.length, legacy: report.legacy.length, errors: report.errors }));
process.exitCode = report.errors.length ? 1 : 0;
