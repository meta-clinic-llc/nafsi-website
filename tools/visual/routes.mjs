import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const blocked = /google-analytics\.com|googletagmanager\.com|facebook\.(net|com)|doubleclick|clarity\.ms|hotjar/;

// Browser contexts must also use serviceWorkers: 'block'; otherwise a service
// worker could bypass Playwright's request interception.
export async function installVisualRoutes(context, { fetchSerially, cacheDir, snapshot = {}, mobile = false, useCache = false, offline = false, onFailure = () => {} }) {
  // Never open a real WebSocket, which would bypass HTTP route interception.
  await context.routeWebSocket('**/*', socket => socket.close());
  await context.route('**/*', async route => {
    const request = route.request();
    const url = request.url();
    if (blocked.test(url) || request.method() !== 'GET') return route.abort();
    if (useCache && request.resourceType() === 'document' && /^https:\/\/nafsihealth\.com\//.test(url)) {
      const address = new URL(url);
      const id = address.searchParams.get('id');
      const entry = snapshot[decodeURIComponent(address.pathname) + (id ? `?id=${id}` : '')];
      if (entry) {
        const captured = mobile && entry.mobile?.file ? entry.mobile : entry.desktop;
        let html = await readFile(`source/wordpress/${captured.file}`, 'utf8');
        if (mobile && !entry.mobile?.file) html = html.replace(/(<body[^>]*class="[^"]*)\bast-desktop\b/, '$1ast-header-break-point');
        return route.fulfill({ status: 200, headers: { 'content-type': 'text/html; charset=UTF-8' }, body: html });
      }
    }
    const key = createHash('sha1').update(`${url}|${request.headers()['user-agent']?.includes('iPhone') && request.resourceType() === 'document' ? 'm' : ''}`).digest('hex');
    const file = cacheDir && join(cacheDir, key);
    if (useCache && file) {
      try {
        const meta = JSON.parse(await readFile(file + '.json', 'utf8'));
        // Old caches could contain a redirect that the browser follows without
        // interception; treat those entries as misses.
        if (!(meta.status >= 300 && meta.status < 400 && meta.headers.location)) {
          if (meta.status >= 400) onFailure({ url, kind: 'http', status: meta.status, cached: true });
          return route.fulfill({ status: meta.status, headers: meta.headers, body: await readFile(file) });
        }
      } catch { /* cache miss */ }
    }
    if (offline && !['127.0.0.1', 'localhost', '::1'].includes(new URL(url).hostname)) {
      onFailure({ url, kind: 'offline-cache-miss' });
      return route.abort();
    }
    let result;
    try {
      result = await fetchSerially(route);
    } catch (error) {
      // A failed request releases the queue and does not cause retries/load.
      onFailure({ url, kind: 'network', message: String(error.message || error) });
      return route.abort().catch(() => {});
    }
    if (result.status >= 300 && result.status < 400 && result.headers.location) return route.abort();
    if (result.status >= 400) onFailure({ url, kind: 'http', status: result.status });
    if (useCache && file && result.status < 500) {
      await mkdir(cacheDir, { recursive: true });
      await writeFile(file, result.body);
      await writeFile(file + '.json', JSON.stringify({ url, status: result.status, headers: result.headers }));
    }
    return route.fulfill(result);
  });
}
