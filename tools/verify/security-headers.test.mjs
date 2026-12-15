import test from 'node:test';
import assert from 'node:assert/strict';
import config from '../../next.config.mjs';
import routes from '../../content/site/routes.json' with { type: 'json' };

test('audit security headers apply in production without changing indexing policy', async () => {
  const previous = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'production';
    const rules = await config.headers();
    const global = rules.find(rule => rule.source === '/:path*');
    assert.ok(global);
    const values = Object.fromEntries(global.headers.map(({ key, value }) => [key.toLowerCase(), value]));
    assert.equal(values['x-robots-tag'], 'noindex, nofollow');
    assert.equal(values['x-content-type-options'], 'nosniff');
    assert.equal(values['referrer-policy'], 'strict-origin-when-cross-origin');
    assert.equal(values['x-frame-options'], 'SAMEORIGIN');
    assert.equal(values['permissions-policy'], 'camera=(), microphone=(), geolocation=()');
    process.env.NODE_ENV = 'development';
    const dev = (await config.headers()).find(rule => rule.source === '/:path*');
    assert.ok(!dev.headers.some(({ key }) => key.toLowerCase() === 'x-content-type-options'));
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});

test('HSTS is opt-in for an HTTPS deployment and does not affect subdomains', async () => {
  const previous = process.env.NAFSI_HTTPS_DEPLOYMENT;
  try {
    delete process.env.NAFSI_HTTPS_DEPLOYMENT;
    assert.ok(!(await config.headers())[0].headers.some(header => header.key === 'Strict-Transport-Security'));
    process.env.NAFSI_HTTPS_DEPLOYMENT = 'true';
    assert.equal((await config.headers())[0].headers.find(header => header.key === 'Strict-Transport-Security').value, 'max-age=31536000');
  } finally {
    if (previous === undefined) delete process.env.NAFSI_HTTPS_DEPLOYMENT;
    else process.env.NAFSI_HTTPS_DEPLOYMENT = previous;
  }
});

test('long caching applies to public static assets, never to API or HTML routes', async () => {
  const rules = (await config.headers()).filter(rule => rule.headers.some(header => header.key === 'Cache-Control'));
  assert.deepEqual(rules.map(rule => rule.source), ['/vendor/:path*', '/media/:path*', '/wp-content/:path*']);
  // The Next media aliases serve files from the local WordPress upload archive.
  // Keep public caching disjoint from every imported page and service endpoint.
  const pages = [...Object.keys(routes), '/api/', '/admin/', '/robots.txt', '/sitemap.xml'];
  for (const rule of rules) {
    const prefix = rule.source.slice(0, -':path*'.length);
    assert.ok(!pages.some(path => path.startsWith(prefix)), 'Shared cache overlaps ' + prefix);
    assert.equal(rule.headers[0].value, 'public, max-age=86400, stale-while-revalidate=604800');
  }
  const { beforeFiles } = await config.rewrites();
  const media = beforeFiles.filter(rule => rule.source.startsWith('/media/'));
  assert.equal(media.length, 1);
  assert.match(media[0].source, /^\/media\/uploads\//);
  assert.equal(media[0].destination, '/wp-content/uploads/:year/:month/:asset');
});
