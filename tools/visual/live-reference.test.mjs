import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import http from 'node:http';

const fixture = label => `<!doctype html><html><head><link rel="icon" href="data:,"><link rel="stylesheet" href="/fixture.css"><script src="/fixture.js"></script></head><body><h1>${label}</h1><img src="/fixture.png"><img src="/missing.png"></body></html>`;

async function runCompare(args) {
  const child = spawn(process.execPath, ['tools/visual/compare.mjs', ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
  let stdout = '', stderr = '';
  child.stdout.on('data', data => { stdout += data; });
  child.stderr.on('data', data => { stderr += data; });
  const [code] = await once(child, 'close');
  assert.equal(code, 0, `${stdout}\n${stderr}`);
  return { stdout, stderr };
}

test('live mode bypasses cached reference; default stays cached and requests remain serial', { timeout: 60000 }, async () => {
  let active = 0, maximum = 0;
  const requests = [];
  function makeServer(label) {
    return http.createServer((req, res) => {
      active++;
      maximum = Math.max(active, maximum);
      requests.push(`${label} ${req.url}`);
      res.once('close', () => active--);
      if (req.url === '/') res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      else if (req.url === '/fixture.css') res.writeHead(200, { 'content-type': 'text/css' });
      else if (req.url === '/fixture.js') res.writeHead(200, { 'content-type': 'text/javascript' });
      else res.writeHead(req.url === '/missing.png' ? 404 : 200, { 'content-type': 'image/png' });
      // Hold the connection briefly, so parallel resources would overlap.
      res.write(req.url === '/' ? fixture(label) : ' ');
      setTimeout(() => res.end(), 30);
    });
  }
  const scratch = await mkdtemp(join(tmpdir(), 'nafsi-visual-local-'));
  const reference = makeServer('reference');
  const candidate = makeServer('candidate');
  reference.listen(0, '127.0.0.1');
  candidate.listen(0, '127.0.0.1');
  await Promise.all([once(reference, 'listening'), once(candidate, 'listening')]);
  try {
    const refUrl = `http://127.0.0.1:${reference.address().port}`;
    const candidateUrl = `http://127.0.0.1:${candidate.address().port}`;
    const cache = join(scratch, 'cache');
    await mkdir(cache);
    const key = createHash('sha1').update(`${refUrl}/|`).digest('hex');
    await writeFile(join(cache, key), fixture('cached reference'));
    await writeFile(join(cache, `${key}.json`), JSON.stringify({ status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }));
    const common = ['--reference', refUrl, '--candidate', candidateUrl, '--viewports', 'desktop', '--cache', cache, '--out', join(scratch, 'output'), '/'];
    const normal = await runCompare(common);
    assert.equal(requests.filter(x => x === 'reference /').length, 0, 'default uses cached reference document');
    assert.ok(requests.includes('reference /fixture.css'), 'fixture resources were requested');
    assert.doesNotMatch(normal.stderr, /Live reference:/);
    const live = await runCompare(['--live-reference', ...common]);
    assert.equal(requests.filter(x => x === 'reference /').length, 1, 'live mode fetches the reference document');
    assert.equal(requests.filter(x => x === 'reference /fixture.css').length, 2, 'live mode bypasses the resource cache too');
    assert.match(live.stderr, /Live reference:/);
    const liveResult = JSON.parse(live.stdout.trim());
    assert.deepEqual(liveResult.resourceFailures.map(items => items.map(item => item.status)), [[404], [404]], 'failed resources are disclosed in results');
    assert.equal(maximum, 1, `maximum simultaneous requests was ${maximum}`);
    const output = await readFile(join(scratch, 'output', 'home', 'desktop-wordpress.png'));
    assert.ok(output.length > 0);
  } finally {
    reference.close();
    candidate.close();
    await Promise.all([once(reference, 'close'), once(candidate, 'close')]);
    await rm(scratch, { recursive: true, force: true });
  }
});

test('load timeout fails instead of writing a partial comparison', { timeout: 15000 }, async () => {
  const scratch = await mkdtemp(join(tmpdir(), 'nafsi-visual-timeout-'));
  const server = http.createServer((req, res) => {
    if (req.url === '/') {
      res.writeHead(200, { 'content-type': 'text/html' });
      res.end('<!doctype html><link rel="icon" href="data:,"><img src="/slow">');
    } else {
      setTimeout(() => res.end('asset'), 1800);
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const address = `http://127.0.0.1:${server.address().port}`;
    const out = join(scratch, 'out');
    const child = spawn(process.execPath, ['tools/visual/compare.mjs', '--live-reference', '--reference', address, '--candidate', address, '--viewports', 'desktop', '--load-timeout', '1000', '--out', out, '/'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', data => { stderr += data; });
    const [code] = await once(child, 'close');
    assert.notEqual(code, 0);
    assert.match(stderr, /Timeout 1000ms exceeded/);
    await assert.rejects(readFile(join(out, 'home', 'desktop-wordpress.png')), { code: 'ENOENT' });
  } finally {
    server.close();
    await once(server, 'close');
    await rm(scratch, { recursive: true, force: true });
  }
});
