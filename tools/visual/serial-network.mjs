// Serialize every browser network request through one queue shared by both
// comparison contexts. Consume the entire response before starting another
// request. This protects both sites even when pages load resources in parallel.
export function createSerialNetwork() {
  let tail = Promise.resolve();
  const stats = { queued: 0, active: 0, completed: 0, failed: 0 };
  const run = (task) => {
    const result = tail.then(task, task);
    tail = result.then(() => undefined, () => undefined);
    return result;
  };

  async function fetchSerially(route) {
    stats.queued++;
    return run(async () => {
      stats.queued--;
      stats.active++;
      try {
      // A browser may follow a fulfilled 3xx without re-entering the route
      // handler. Follow redirects within route.fetch while holding the queue.
      const response = await route.fetch({ timeout: 30000, maxRedirects: 20, maxRetries: 0 });
      const body = await response.body();
      const headers = { ...response.headers() };
      // Playwright has already decoded the body. The original transfer length
      // and encoding would corrupt the replayed response.
      delete headers['content-encoding'];
      delete headers['content-length'];
      delete headers['transfer-encoding'];
        return { status: response.status(), headers, body };
      } catch (error) {
        stats.failed++;
        throw error;
      } finally {
        stats.active--;
        stats.completed++;
      }
    });
  }
  fetchSerially.stats = () => ({ ...stats });
  return fetchSerially;
}
