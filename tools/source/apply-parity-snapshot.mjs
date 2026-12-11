import {readFile, writeFile} from 'node:fs/promises';
import {snapshotComponent} from './parity-snapshot.mjs';

const snapshot = JSON.parse(await readFile('source/parity-2026-12-10.json', 'utf8'));
for (const record of snapshot.pages) {
  await writeFile(`components/content/${record.component}.jsx`, snapshotComponent(record));
}
const faq = JSON.parse(await readFile('content/site/home-faq.json', 'utf8'));
faq.ar = snapshot.arabicFaq;
await writeFile('content/site/home-faq.json', JSON.stringify(faq, null, 2) + '\n');
