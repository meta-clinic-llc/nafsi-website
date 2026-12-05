import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BodyTooLargeError, readLimitedBody } from '../lib/limited-body.mjs';

function streamRequest(chunks, headers = {}) {
  let i = 0;
  const body = new ReadableStream({ pull(controller) {
    if (i === chunks.length) controller.close();
    else controller.enqueue(new Uint8Array(chunks[i++]));
  }});
  return new Request('http://localhost/', { method: 'POST', body, duplex: 'half', headers });
}

test('accepts exactly the byte limit, including multiple chunks', async () => {
  const body = await readLimitedBody(streamRequest([4000, 4192]), 8192);
  assert.equal(body.byteLength, 8192);
});

test('rejects an oversized request without a content-length header', async () => {
  await assert.rejects(readLimitedBody(streamRequest([4096, 4097, 4000000]), 8192), BodyTooLargeError);
});

test('does not trust an understated content-length', async () => {
  await assert.rejects(readLimitedBody(streamRequest([8193], { 'content-length': '10' }), 8192), BodyTooLargeError);
});

test('rejects a declared oversized request before reading the stream', async () => {
  let read = false;
  const request = { headers: new Headers({ 'content-length': '8193' }), get body() { read = true; return null; } };
  await assert.rejects(readLimitedBody(request, 8192), BodyTooLargeError);
  assert.equal(read, false);
});
