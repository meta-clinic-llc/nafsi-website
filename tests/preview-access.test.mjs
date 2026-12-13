import test from 'node:test';
import assert from 'node:assert/strict';
import { previewAccess } from '../lib/preview-access.mjs';

const environment = { NAFSI_PREVIEW_AUTH_REQUIRED: 'true', NAFSI_PREVIEW_USERNAME: 'reviewer', NAFSI_PREVIEW_PASSWORD: 'test-only-random-password-123456789' };
const request = (path = '/', credentials) => new Request('https://preview.example' + path, { headers: credentials ? { authorization: 'Basic ' + Buffer.from(credentials).toString('base64') } : {} });

test('preview denies anonymous access to pages, APIs, images, files and Next data', () => {
  for (const path of ['/', '/ar/', '/api/newsletter', '/admin/', '/sitemap.xml', '/robots.txt', '/media/home.webp', '/_next/image', '/_next/static/app.js']) {
    const response = previewAccess(request(path), environment);
    assert.equal(response.status, 401, path);
    assert.match(response.headers.get('www-authenticate'), /^Basic/);
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
    assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
  }
});

test('preview credentials are runtime-only and both username and password must match', () => {
  assert.equal(previewAccess(request('/', 'reviewer:' + environment.NAFSI_PREVIEW_PASSWORD), environment), null);
  for (const credentials of ['wrong:' + environment.NAFSI_PREVIEW_PASSWORD, 'reviewer:wrong', 'reviewer:', '']) assert.equal(previewAccess(request('/', credentials), environment).status, 401);
  assert.equal(previewAccess(request(), {}), null);
});

test('enabled preview fails closed if configuration is incomplete or weak', () => {
  for (const overrides of [{ NAFSI_PREVIEW_PASSWORD: '' }, { NAFSI_PREVIEW_USERNAME: '' }, { NAFSI_PREVIEW_PASSWORD: 'short' }, { NAFSI_PREVIEW_USERNAME: 'user:name' }]) assert.equal(previewAccess(request(), { ...environment, ...overrides }).status, 503);
});
