import assert from 'node:assert/strict';
import { test } from 'node:test';
import config from '../../next.config.mjs';
import { readFile } from 'node:fs/promises';

test('audit applies noindex to all routes and disallows crawling', async () => {
  const rules = await config.headers();
  const global = rules.find(rule => rule.source === '/:path*');
  assert.ok(global?.headers.some(header => header.key.toLowerCase() === 'x-robots-tag' && header.value === 'noindex, nofollow'));
  const handler = await readFile('app/robots.txt/route.js', 'utf8');
  assert.match(handler, /User-agent: \*\\nDisallow: \/\\n/);
});
