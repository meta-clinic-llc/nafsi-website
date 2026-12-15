// Use separate production directories so a running preview can be compared with a new build.
import { spawn } from 'node:child_process';
import { mkdir, readdir } from 'node:fs/promises';
import { dirname } from 'node:path';

const [mode, id = '1', port = '3351'] = process.argv.slice(2);
if (!/^\d{1,3}$/.test(id) || !/^\d{4,5}$/.test(port) || +port > 65535) throw Error('Expected build number and local port');
const out = 'verification/home-review/v' + id;
const env = {
  ...process.env,
  PATH: dirname(process.execPath) + ':' + process.env.PATH,
  NEXT_DIST_DIR: '.next-home-v' + id,
  NEXT_TELEMETRY_DISABLED: '1',
  NAFSI_LOCAL_URL: 'http://127.0.0.1:' + port,
};
await mkdir(out, { recursive: true });
async function run(cmd, args) {
  const proc = spawn(cmd, args, { stdio: 'inherit', env });
  let stopped = false;
  const stop = () => { stopped = true; proc.kill('SIGTERM'); };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
  const code = await new Promise((resolve, reject) => {
    proc.on('exit', resolve);
    proc.on('error', reject);
  });
  process.off('SIGTERM', stop);
  process.off('SIGINT', stop);
  if (stopped) process.exit(0);
  if (code !== 0) throw Error(cmd + ' ' + args[0] + ' failed ' + code);
}
const node = (...args) => run(process.execPath, args);
if (mode === 'build' || mode === 'preview') await run('npm', ['run', 'build']);
if (mode === 'serve' || mode === 'preview') {
  await node('node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', port);
}
if (mode === 'verify') {
  for (const check of ['native-architecture', 'public-acceptance', 'seo-http']) {
    try { await node('tools/verify/' + check + '.mjs', out + '/' + check + '.json'); }
    catch (error) { console.error(error); process.exitCode = 1; }
  }
}
if (mode === 'unit') {
  const files = (await readdir('tests')).filter(name => name.endsWith('.test.mjs')).map(name => 'tests/' + name);
  await node('--test', '--test-concurrency=3', ...files);
}
if (mode === 'browser') {
  const files = (await readdir('tools/verify')).filter(name => /^native-.*-browser\.test\.mjs$/.test(name));
  await node('--test', '--test-concurrency=1', ...files.map(name => 'tools/verify/' + name));
}
if (mode === 'profiles') await node('tools/verify/native-profile-browser.mjs', out);
