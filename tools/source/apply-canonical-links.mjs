import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { canonicalLinks } from './canonical-links.mjs';
import { seoHeadings } from './seo-headings.mjs';

async function updateDirectory(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const filename = join(directory, entry.name);
    if (entry.isDirectory()) await updateDirectory(filename);
    else if (entry.name.endsWith('.jsx')) {
      const source = await readFile(filename, 'utf8');
      const updated = seoHeadings(canonicalLinks(source), entry.name.slice(0, -4));
      if (updated !== source) await writeFile(filename, updated);
    }
  }
}

for (const directory of ['components/content', 'components/site', 'components/templates']) await updateDirectory(directory);
