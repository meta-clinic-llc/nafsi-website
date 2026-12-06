import {readFile,writeFile} from 'node:fs/promises';
import {uncategorizedOrder} from './uncategorized-en-order.mjs';
const file='components/content/ContentRc0db3a13.jsx';
const order=JSON.parse(await readFile('content/uncategorized-en-orders.json','utf8'));
await writeFile(file,uncategorizedOrder(await readFile(file,'utf8'),order));
