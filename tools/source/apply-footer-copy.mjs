// Optional post-generation step; does not modify build-site.mjs.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { applyFooterCopy } from './footer-copy.mjs';
const dir = 'components/site/';
const files = (await readdir(dir)).filter(f => /^Footer(?:317|2310)(?:V\d+)?\.jsx$/.test(f));
if (files.length !== 20) throw new Error(`Expected 20 footer variants, found ${files.length}`);
const outputs = [];
for (const file of files) outputs.push([file, applyFooterCopy(file.slice(0,-4), await readFile(dir+file, 'utf8'))]);
for (const [file, text] of outputs) await writeFile(dir+file,text);
console.log(`Normalized labels in ${files.length} footer variants`);
