import test from "node:test";
import assert from "node:assert/strict";
import { createSerialRequestQueue } from "./serial-request-queue.mjs";

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

test("different requests run one at a time, including after failure", async () => {
  const queue = createSerialRequestQueue();
  let active = 0;
  let peak = 0;
  const order = [];
  const task = (name, fail = false) => async () => {
    active++;
    peak = Math.max(peak, active);
    order.push(`start:${name}`);
    try {
      await delay(10);
      if (fail) throw new Error("upstream failed");
      return name;
    } finally {
      order.push(`end:${name}`);
      active--;
    }
  };
  const results = await Promise.allSettled([
    queue.enqueue("a", task("a")),
    queue.enqueue("b", task("b", true)),
    queue.enqueue("c", task("c")),
  ]);
  assert.equal(peak, 1);
  assert.deepEqual(order, ["start:a", "end:a", "start:b", "end:b", "start:c", "end:c"]);
  assert.deepEqual(results.map(r => r.status), ["fulfilled", "rejected", "fulfilled"]);
  assert.equal(await queue.enqueue("b", task("retry")), "retry");
});

test("identical in-flight and waiting URLs share work", async () => {
  const queue = createSerialRequestQueue();
  let calls = 0;
  const task = async () => { calls++; await delay(10); return "body"; };
  const a = queue.enqueue("same", task);
  const b = queue.enqueue("same", task);
  const c = queue.enqueue("other", task);
  const d = queue.enqueue("other", task);
  assert.equal(a, b);
  assert.equal(c, d);
  assert.deepEqual(await Promise.all([a, b, c, d]), ["body", "body", "body", "body"]);
  assert.equal(calls, 2);
});

test("queued work expires and is never started", async () => {
  const queue = createSerialRequestQueue({ maxWaitMs: 20 });
  let release;
  const blocker = queue.enqueue("active", () => new Promise(resolve => { release = resolve; }));
  let ran = false;
  const expired = queue.enqueue("waiting", () => { ran = true; });
  await assert.rejects(expired, /wait expired/);
  release();
  await blocker;
  await delay(5);
  assert.equal(ran, false);
  assert.equal(await queue.enqueue("waiting", () => "retry"), "retry");
});

test("queue bounds waiting work and still deduplicates at capacity", async () => {
  const queue = createSerialRequestQueue({ maxQueued: 1 });
  let release;
  const blocker = queue.enqueue("active", () => new Promise(resolve => { release = resolve; }));
  const queued = queue.enqueue("queued", () => "ok");
  assert.equal(queue.enqueue("queued", () => "duplicate"), queued);
  await assert.rejects(queue.enqueue("extra", () => "never"), /queue is full/);
  release();
  await blocker;
  assert.equal(await queued, "ok");
});
