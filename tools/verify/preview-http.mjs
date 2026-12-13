import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';

const report = { checkedAt: new Date().toISOString(), localOnly: true, checks: [] };
async function runServer(port, password, verify) {
  const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', String(port)], { env: { ...process.env, NEXT_DIST_DIR: process.env.NEXT_DIST_DIR || '.next', NAFSI_CMS_ENABLED: 'false', NAFSI_PREVIEW_AUTH_REQUIRED: 'true', NAFSI_PREVIEW_USERNAME: 'qa-reviewer', NAFSI_PREVIEW_PASSWORD: password }, stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Preview test server did not start')), 30000);
      let output = '';
      const capture = chunk => { output = (output + chunk.toString()).slice(-4000); if (output.includes('Ready in')) { clearTimeout(timeout); resolve(); } };
      child.stdout.on('data', capture);
      child.stderr.on('data', capture);
      child.once('error', error => { clearTimeout(timeout); reject(error); });
      child.once('exit', code => { clearTimeout(timeout); reject(new Error('Preview server exited before readiness: ' + code)); });
    });
    await verify('http://127.0.0.1:' + port);
  } finally {
    if (child.exitCode === null) { child.kill('SIGTERM'); await new Promise(resolve => child.once('exit', resolve)); }
  }
}

const password = randomBytes(32).toString('hex');
await runServer(3240, password, async base => {
  for (const path of ['/', '/ar/', '/admin/', '/api/cms/pages', '/api/newsletter', '/api/public/therapists', '/robots.txt', '/sitemap.xml', '/_next/image', '/media/home-hero-desktop.webp']) {
    const response = await fetch(base + path, { redirect: 'manual' });
    await response.arrayBuffer();
    assert.equal(response.status, 401, path);
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
    assert.match(response.headers.get('www-authenticate'), /^Basic/);
    report.checks.push({ path, anonymousStatus: response.status });
  }
  const valid = await fetch(base + '/robots.txt', { headers: { authorization: 'Basic ' + Buffer.from('qa-reviewer:' + password).toString('base64') } });
  assert.equal(valid.status, 200);
  assert.match(await valid.text(), /Disallow: \//);
  report.checks.push({ authorizedRobotsStatus: valid.status, indexingStillDisabled: true });
});
await runServer(3241, '', async base => {
  const response = await fetch(base + '/');
  await response.arrayBuffer();
  assert.equal(response.status, 503);
  report.checks.push({ missingPasswordStatus: response.status });
});
report.passed = report.checks.length;
if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
