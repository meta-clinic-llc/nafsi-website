import { createHash, timingSafeEqual } from 'node:crypto';

const fingerprint = value => createHash('sha256').update(value).digest();

export function previewAccess(request, environment = process.env) {
  if (environment.NAFSI_PREVIEW_AUTH_REQUIRED !== 'true') return null;
  const username = environment.NAFSI_PREVIEW_USERNAME;
  const password = environment.NAFSI_PREVIEW_PASSWORD;
  const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', Vary: 'Authorization' };
  if (!username || !password || password.length < 20 || username.includes(':')) return new Response('Preview access is not configured.', { status: 503, headers });
  const authorization = request.headers.get('authorization') || '';
  const match = authorization.match(/^Basic ([A-Za-z0-9+/]+={0,2})$/i);
  const credentials = match ? Buffer.from(match[1], 'base64').toString('utf8') : '';
  if (timingSafeEqual(fingerprint(credentials), fingerprint(`${username}:${password}`))) return null;
  return new Response('Authentication required.', { status: 401, headers: { ...headers, 'WWW-Authenticate': 'Basic realm="Nafsi preview", charset="UTF-8"' } });
}
