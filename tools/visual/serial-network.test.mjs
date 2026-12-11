import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { createSerialNetwork } from './serial-network.mjs';
import { installVisualRoutes } from './routes.mjs';

test('both browser contexts serialize resources, redirects and failures', { timeout: 30000 }, async () => {
  let active = 0, maximum = 0;
  let upgrades = 0;
  const seen = [];
  const events = [];
  const server = http.createServer((req, res) => {
    active++;
    events.push(`start ${req.url} ${active}`);
    maximum = Math.max(maximum, active);
    seen.push(`${req.method} ${req.url}`);
    res.once('close', () => { active--; events.push(`end ${req.url} ${active}`); });
    if (req.url === '/broken') return setTimeout(() => res.destroy(), 20);
    if (req.url === '/redirect') {
      res.writeHead(302, { location: '/redirected' });
      return setTimeout(() => res.end('redirect'), 20);
    }
    if (req.url === '/failure') {
      res.writeHead(503, { 'content-type': 'text/plain' });
      return setTimeout(() => res.end('unavailable'), 20);
    }
    if (req.url.startsWith('/page')) {
      res.writeHead(200, { 'content-type': 'text/html' });
      return setTimeout(() => res.end(`<!doctype html><link rel="stylesheet" href="/style"><img src="/image"><img src="/redirect"><script src="/script"></script>`), 20);
    }
    if (req.url === '/style') res.writeHead(200, { 'content-type': 'text/css' });
    else if (req.url === '/script') res.writeHead(200, { 'content-type': 'text/javascript' });
    else res.writeHead(200, { 'content-type': 'application/octet-stream' });
    // A streaming response catches queue implementations that release after
    // headers but before the complete response has been consumed.
    res.write(' ');
    setTimeout(() => res.end(' '), 40);
  });
  server.on('upgrade', (_req, socket) => { upgrades++; socket.destroy(); });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true });
  const contexts = [];
  try {
    const fetchSerially = createSerialNetwork();
    for (let i = 0; i < 2; i++) {
      const context = await browser.newContext({ serviceWorkers: 'block' });
      await installVisualRoutes(context, { fetchSerially });
      contexts.push(context);
    }
    const pages = await Promise.all(contexts.map(c => c.newPage()));
    await Promise.all(pages.map((page, i) => page.goto(`${base}/page${i}`, { waitUntil: 'load' })));
    const outcomes = await Promise.all(pages.map(page => page.evaluate(async () => Promise.all([
      fetch('/failure').then(r => r.status),
      fetch('/broken').then(() => 'unexpected', () => 'failed'),
      fetch('/after-error').then(r => r.status),
      fetch('/must-not-post', { method: 'POST' }).then(() => 'unexpected', () => 'blocked'),
    ]))));
    await pages[0].evaluate(async () => new Promise(resolve => {
      const ws = new WebSocket(`ws://${location.host}/socket`);
      ws.onclose = resolve;
      ws.onerror = () => {};
    }));
    assert.deepEqual(outcomes, [[503, 'failed', 200, 'blocked'], [503, 'failed', 200, 'blocked']]);
    assert.equal(maximum, 1, `maximum simultaneous server requests was ${maximum}: ${events.join(', ')}`);
    assert.equal(seen.filter(x => x === 'GET /failure').length, 2, 'no 5xx retry');
    assert.ok(seen.includes('GET /redirected'), 'redirect followed while holding the queue');
    assert.ok(!seen.some(x => x.includes('must-not-post')), 'non-GET requests are blocked');
    assert.equal(upgrades, 0, 'WebSockets cannot bypass the queue');
  } finally {
    await browser.close();
    server.close();
    await once(server, 'close');
  }
});
