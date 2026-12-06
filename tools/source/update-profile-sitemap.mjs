// Refresh the saved sitemap whenever profile routes or canonicals change.
import { readFile, writeFile } from 'node:fs/promises';
import { updateProfileSitemap } from '../../lib/profile-sitemap.mjs';

const routes = JSON.parse(await readFile('content/site/routes.json', 'utf8'));
const xml = await readFile('public/page-sitemap.xml', 'utf8');
const updated = await updateProfileSitemap(xml, routes, async key => JSON.parse(await readFile(`content/site/pages/${key}.json`, 'utf8')));
await writeFile('public/page-sitemap.xml', updated);
