import {readFile,writeFile} from 'node:fs/promises';
import {convertHomeArticleOrder} from './home-article-order.mjs';
for(const [file,locale] of [['components/content/ContentP11.jsx','en'],['components/content/ContentP1910.jsx','ar']])
  await writeFile(file,convertHomeArticleOrder(await readFile(file,'utf8'),locale));
