// Backfill existing generated data after adding profile metadata extraction.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { extractProfileMetadata } from './profile-metadata-data.mjs';
const root = 'content/site/pages';
for (const file of await readdir(root)) {
  if (!file.endsWith('.json')) continue;
  const path = `${root}/${file}`;
  const page = JSON.parse(await readFile(path, 'utf8'));
  const metadata = extractProfileMetadata(page);
  if (metadata) page.profileMetadata = metadata;
  else delete page.profileMetadata;
  await writeFile(path, JSON.stringify(page, null, 2));
}
