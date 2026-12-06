import { readFile, writeFile } from 'node:fs/promises';
import { arabicAuthorSecondPage } from './arabic-author-second-page.mjs';

const second = 'components/content/ContentRe64d65c8.jsx';
const blog = 'components/content/ContentR0ad78c94.jsx';
await writeFile(second, arabicAuthorSecondPage(await readFile(second, 'utf8'), await readFile(blog, 'utf8')));
