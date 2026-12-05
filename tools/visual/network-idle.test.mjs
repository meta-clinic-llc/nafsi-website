import test from 'node:test';
import assert from 'node:assert/strict';
import { waitForSerialIdle } from './network-idle.mjs';

test('waits for queued and active requests before returning', async () => {
  let calls = 0;
  await waitForSerialIdle(() => (++calls < 3 ? {active: 1, queued: 1} : {active: 0, queued: 0}), {timeout: 1000, quiet: 5, interval: 2});
  assert.ok(calls >= 4);
});

test('fails rather than accepting an unfinished network queue', async () => {
  await assert.rejects(waitForSerialIdle(() => ({active: 1, queued: 2}), {timeout: 15, quiet: 5, interval: 2}), /Timed out waiting/);
});
