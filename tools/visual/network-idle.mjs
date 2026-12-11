// Require a short quiet period: lazy-loaded assets may be queued after scroll.
export async function waitForSerialIdle(stats, { timeout = 180000, quiet = 500, interval = 100 } = {}) {
  const deadline = Date.now() + timeout;
  let idleSince;
  while (Date.now() < deadline) {
    const current = stats();
    if (current.active === 0 && current.queued === 0) {
      idleSince ??= Date.now();
      if (Date.now() - idleSince >= quiet) return;
    } else idleSince = undefined;
    await new Promise(resolve => setTimeout(resolve, interval));
  }
  throw new Error(`Timed out waiting for serialized network requests: ${JSON.stringify(stats())}`);
}
