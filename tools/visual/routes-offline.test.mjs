import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { installVisualRoutes } from './routes.mjs';

test('offline comparison blocks external cache misses but permits local preview', async () => {
  let handle, requests = 0;
  const failures = [];
  const context = { routeWebSocket: async () => {}, route: async (_pattern, handler) => { handle = handler; } };
  await installVisualRoutes(context, {
    offline: true,
    fetchSerially: async () => { requests++; return {status: 200, headers: {}, body: Buffer.from('ok')}; },
    onFailure: failure => failures.push(failure),
  });
  const makeRoute = url => ({
    request: () => ({url: () => url, method: () => 'GET', resourceType: () => 'image', headers: () => ({})}),
    abort: async function () { this.aborted = true; },
    fulfill: async function (result) { this.result = result; },
  });
  const external = makeRoute('https://nafsihealth.com/missing.png');
  await handle(external);
  assert.equal(external.aborted, true);
  assert.equal(requests, 0);
  assert.equal(failures[0].kind, 'offline-cache-miss');
  const local = makeRoute('http://127.0.0.1:43110/image.png');
  await handle(local);
  assert.equal(requests, 1);
  assert.equal(local.result.status, 200);
});

test('mobile reference serves the captured mobile document, not desktop markup', async () => {
  const snapshot = JSON.parse(await readFile('source/wordpress/index.json', 'utf8'));
  const expected = await readFile(`source/wordpress/${snapshot['/'].mobile.file}`, 'utf8');
  let handle;
  const context = { routeWebSocket: async () => {}, route: async (_pattern, handler) => { handle = handler; } };
  await installVisualRoutes(context, { snapshot, mobile: true, useCache: true, offline: true, fetchSerially: () => { throw Error('unexpected fetch'); } });
  const route = {
    request: () => ({ url: () => 'https://nafsihealth.com/', method: () => 'GET', resourceType: () => 'document' }),
    fulfill: async function (result) { this.result = result; },
  };
  await handle(route);
  assert.equal(route.result.body, expected);
});
