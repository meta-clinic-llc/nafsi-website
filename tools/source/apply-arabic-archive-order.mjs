import {readFile, writeFile} from 'node:fs/promises';
import {archiveOrder, uncategorizedExcerptEndings} from './arabic-archive-order.mjs';
const order = JSON.parse(await readFile('content/arabic-archive-orders.json', 'utf8'));
const files = ['components/content/ContentR26c1187f.jsx', 'components/content/ContentR2190330f.jsx'];
const [blogs, uncategorized] = await Promise.all(files.map(file => readFile(file, 'utf8')));
const output = [archiveOrder(blogs, uncategorized, order.blogs), uncategorizedExcerptEndings(archiveOrder(uncategorized, blogs, order.uncategorizedDesktop, order.uncategorizedMobile))];
for (let i=0; i<files.length; i++) await writeFile(files[i], output[i]);
