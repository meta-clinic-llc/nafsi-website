import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectPublicDocument, localTarget } from './public-contract.mjs';

test('public contract catches duplicate IDs, unnamed controls and missing alt', () => {
  const report = inspectPublicDocument('<main id="main"><h1 id="main">Title</h1><img src="/missing.png"><a href="/empty/"></a><button></button></main>', '/');
  assert.deepEqual(report.issues.map(issue => issue.code), ['duplicate-id', 'missing-alt', 'unnamed-link', 'unnamed-button']);
});

test('decorative images and accessible control names do not produce false failures', () => {
  const report = inspectPublicDocument('<img alt="" src="/decoration.svg"><a href="/"><img alt="Home" src="/logo.svg"></a><button aria-label="Open menu"><svg></svg></button><span id="label">More</span><button aria-labelledby="label"></button>', '/');
  assert.deepEqual(report.issues, []);
});

test('production internal URLs are checked locally and external actions are not fetched', () => {
  assert.deepEqual(localTarget('https://nafsihealth.com/ar/#download', '/', 'http://127.0.0.1:3256'), { path: '/ar/', fragment: 'download' });
  assert.deepEqual(localTarget('#main', '/articles/', 'http://127.0.0.1:3256'), { path: '/articles/', fragment: 'main' });
  for (const href of ['mailto:support@nafsihealth.com', 'tel:+97143930096', 'https://api.nafsihealth.com/', 'https://business.nafsihealth.com/']) assert.equal(localTarget(href, '/', 'http://127.0.0.1:3256'), null);
});
