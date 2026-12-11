import test from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { newsShareScript } from '../source/news-share-script.mjs';

function fixture({ reject = false } = {}) {
  let ready, click, copied, timeout, prevented = false, reported;
  const text = { innerText: 'share' };
  const button = { querySelector: () => text, addEventListener: (event, cb) => { assert.equal(event, 'click'); click = cb; } };
  const context = {
    document: { addEventListener: (event, cb) => { assert.equal(event, 'DOMContentLoaded'); ready = cb; }, getElementById: () => button },
    navigator: { clipboard: { writeText: value => { copied = value; return reject ? Promise.reject(new Error('denied')) : Promise.resolve(); } } },
    window: { location: { href: 'https://audit.example/news/item/?x=1' } },
    setTimeout: (cb, delay) => { assert.equal(delay, 2000); timeout = cb; },
    console: { error: (...args) => { reported = args; } }
  };
  runInNewContext(newsShareScript, context);
  ready();
  return { click: () => click({ preventDefault: () => { prevented = true; } }), text,
    copied: () => copied, prevented: () => prevented, timeout: () => timeout(), reported: () => reported };
}

test('news share copies current URL and temporarily displays confirmation', async () => {
  const f = fixture(); f.click(); await Promise.resolve();
  assert.equal(f.prevented(), true);
  assert.equal(f.copied(), 'https://audit.example/news/item/?x=1');
  assert.equal(f.text.innerText, 'Copied!'); f.timeout(); assert.equal(f.text.innerText, 'share');
});

test('clipboard failure leaves the original label in place', async () => {
  const f = fixture({ reject: true }); f.click(); await Promise.resolve(); await Promise.resolve();
  assert.equal(f.text.innerText, 'share'); assert.equal(f.reported()[0], 'Could not copy text: ');
});
