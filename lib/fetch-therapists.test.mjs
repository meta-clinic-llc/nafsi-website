import test from "node:test";
import assert from "node:assert/strict";
import { createSerialRequestQueue } from "./serial-request-queue.mjs";
import { fetchTherapists } from "./fetch-therapists.mjs";

test("error response is drained before next queued request starts", async () => {
  const queue = createSerialRequestQueue();
  let open = 0, peak = 0;
  const events = [];
  const mock = status => async (_url, options) => {
    assert.equal(options.cache, "no-store");
    open++;
    peak = Math.max(peak, open);
    events.push(`open:${status}`);
    return new Response(new ReadableStream({
      start(c) {
        setTimeout(() => { c.enqueue(new TextEncoder().encode("body")); c.close(); open--; events.push(`close:${status}`); }, 10);
      },
    }), { status });
  };
  const results = await Promise.allSettled([
    queue.enqueue("bad", () => fetchTherapists("bad", { fetchImpl: mock(503) })),
    queue.enqueue("good", () => fetchTherapists("good", { fetchImpl: mock(200) })),
  ]);
  assert.deepEqual(results.map(x => x.status), ["rejected", "fulfilled"]);
  assert.equal(results[1].value, "body");
  assert.equal(peak, 1);
  assert.deepEqual(events, ["open:503", "close:503", "open:200", "close:200"]);
});

test("oversized response aborts and cancels the stream", async () => {
  let canceled = false, signal;
  const fetchImpl = async (_url, options) => {
    signal = options.signal;
    return new Response(new ReadableStream({
      start(c) { c.enqueue(new Uint8Array(9)); },
      cancel() { canceled = true; },
    }));
  };
  await assert.rejects(fetchTherapists("large", { fetchImpl, maxBytes: 8 }), /too large/);
  assert.equal(signal.aborted, true);
  assert.equal(canceled, true);
});

test("timeout aborts slow streaming bodies and subsequent work can proceed", async () => {
  const queue = createSerialRequestQueue();
  const slow = async (_url, { signal }) => new Response(new ReadableStream({
    start(c) { signal.addEventListener("abort", () => c.error(signal.reason), { once: true }); },
  }));
  const fast = async () => new Response("ok");
  const results = await Promise.allSettled([
    queue.enqueue("slow", () => fetchTherapists("slow", { fetchImpl: slow, timeoutMs: 20 })),
    queue.enqueue("fast", () => fetchTherapists("fast", { fetchImpl: fast })),
  ]);
  assert.equal(results[0].status, "rejected");
  assert.equal(results[1].value, "ok");
});
