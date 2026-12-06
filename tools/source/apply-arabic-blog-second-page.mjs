import { readFile, writeFile } from 'node:fs/promises';
import { arabicBlogSecondPage } from './arabic-blog-second-page.mjs';

const second = 'components/content/ContentR0ad78c94.jsx';
const first = 'components/content/ContentR26c1187f.jsx';
await writeFile(second, arabicBlogSecondPage(await readFile(second, 'utf8'), await readFile(first, 'utf8')));
