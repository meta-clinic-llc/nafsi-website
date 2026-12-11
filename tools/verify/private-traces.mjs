import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

async function files(directory) {
  return (await Promise.all((await readdir(directory, { withFileTypes: true })).map(entry => entry.isDirectory() ? files(join(directory, entry.name)) : join(directory, entry.name)))).flat();
}
const report = { checkedAt: new Date().toISOString(), traces: 0, privateFiles: [] };
for (const file of await files(join(process.env.NEXT_DIST_DIR || '.next', 'server'))) {
  if (!file.endsWith('.nft.json')) continue;
  report.traces++;
  for (const item of JSON.parse(await readFile(file, 'utf8')).files || []) {
    if (/(?:^|\/)\.env(?:\.|$)|(?:^|\/)(?:\.cms|\.migration|\.git)\/|\.sqlite(?:3)?(?:-wal|-shm)?$/.test(item)) report.privateFiles.push({ file, item });
  }
}
if (!report.traces) throw new Error('No production file traces were found.');
if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(report, null, 2));
console.log(JSON.stringify(report));
if (report.privateFiles.length) process.exitCode = 1;
