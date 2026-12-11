// Process-local queue. Identical pending work shares one result; it does not
// coordinate separate Node processes or other clients of the upstream service.
export function createSerialRequestQueue({ maxQueued = 64, maxWaitMs = 15000 } = {}) {
  const pending = new Map();
  const waiting = [];
  let active = false;

  function drain() {
    if (active || waiting.length === 0) return;
    const job = waiting.shift();
    clearTimeout(job.timer);
    active = true;
    function finished() {
      pending.delete(job.key);
      active = false;
      drain();
    }
    Promise.resolve().then(job.task).then(
      value => { finished(); job.resolve(value); },
      error => { finished(); job.reject(error); },
    );
  }

  function enqueue(key, task) {
    const existing = pending.get(key);
    if (existing) return existing.promise;
    if (active && waiting.length >= maxQueued) {
      return Promise.reject(new Error("Therapist request queue is full"));
    }
    let resolve, reject;
    const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
    const job = { key, task, promise, resolve, reject };
    job.timer = setTimeout(() => {
      const index = waiting.indexOf(job);
      if (index === -1) return;
      waiting.splice(index, 1);
      pending.delete(key);
      reject(new Error("Therapist request queue wait expired"));
    }, maxWaitMs);
    pending.set(key, job);
    waiting.push(job);
    drain();
    return promise;
  }

  return { enqueue };
}
