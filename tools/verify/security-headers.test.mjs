import test from 'node:test';
import assert from 'node:assert/strict';
import config from '../../next.config.mjs';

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
    process.env.NODE_ENV = 'development';
    const dev = (await config.headers()).find(rule => rule.source === '/:path*');
    assert.ok(!dev.headers.some(({ key }) => key.toLowerCase() === 'x-content-type-options'));
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});
