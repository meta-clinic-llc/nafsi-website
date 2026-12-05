import { createSerialRequestQueue } from './serial-request-queue.mjs';
import { fetchTherapists } from './fetch-therapists.mjs';

// Next may compile the Pages and App Router separately. Store the queue on the
// process so both the SSR directory and the proxy share the same upstream limit.
const queueKey = Symbol.for('nafsi.therapist.upstream.queue');
const queue = globalThis[queueKey] ??= createSerialRequestQueue();
export function getTherapists(url) {
  return queue.enqueue(String(url), () => fetchTherapists(url));
}
