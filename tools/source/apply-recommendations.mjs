// Run after build-site.mjs. This tool touches only the two article templates,
// their page data, and the catalogue; it makes no network requests.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { normalizeRecommendations, recommendationTemplate } from './recommendations.mjs';

const pageDir = 'content/site/pages/';
const pages = {};
for (const file of await readdir(pageDir)) {
  if (!file.endsWith('.json')) continue;
  pages[file] = JSON.parse(await readFile(pageDir + file, 'utf8'));
}
const result = normalizeRecommendations(pages);
if (Object.keys(result.pages).length === 0) throw new Error('No article pages found');
const templates = {};
for (const name of ['SinglePost1802', 'SinglePost2384']) {
  const file = `components/templates/${name}.jsx`;
  templates[file] = recommendationTemplate(await readFile(file, 'utf8'));
}
// Validate all outputs before writing anything.
for (const [file, page] of Object.entries(result.pages)) await writeFile(pageDir + file, JSON.stringify(page, null, 2));
await writeFile('content/site/recommendations.json', JSON.stringify(result.catalogue, null, 2));
for (const [file, jsx] of Object.entries(templates)) await writeFile(file, jsx);
console.log(`Normalized ${Object.keys(result.pages).length} articles and ${Object.keys(result.catalogue).length} recommended cards`);
