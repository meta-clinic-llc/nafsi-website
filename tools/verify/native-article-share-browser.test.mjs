import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { chromium } from 'playwright';

// Start a local production server and supply BASE_URL. Never test a real
// clipboard or call public websites.
const base = process.env.BASE_URL;
if (!base || !['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) throw Error('BASE_URL must be a local server');
const pages = readdirSync('content/site/pages').map(f => JSON.parse(readFileSync(`content/site/pages/${f}`, 'utf8')));
const english = pages.find(p => p.template === 'SinglePost1802').route;
const arabic = pages.find(p => p.template === 'SinglePost2384').route;

test('English sharing copies the current URL, resets, handles repeated clicks and failure, and back navigates', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await context.route('**/*', r => ['localhost', '127.0.0.1'].includes(new URL(r.request().url()).hostname) ? r.continue() : r.abort());
    await context.addInitScript(() => {
      window.__copies = []; window.__failClipboard = false;
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => {
        if (window.__failClipboard) throw new Error('clipboard denied');
        window.__copies.push(value);
      } } });
    });
    const page = await context.newPage();
    let scriptStatus;
    page.on('response', r => { if (new URL(r.url()).pathname === '/nafsi-article-share.js') scriptStatus = r.status(); });
    await page.goto(base + english, { waitUntil: 'load' });
    assert.equal(scriptStatus, 200);
    const share = page.locator('#share-button');
    const label = share.locator('.elementor-button-text');
    assert.equal((await label.textContent()).trim(), 'share');
    await share.click();
    await page.waitForFunction(() => document.querySelector('#share-button .elementor-button-text')?.textContent === 'Copied!');
    assert.deepEqual(await page.evaluate(() => window.__copies), [base + english]);
    await share.click();
    assert.deepEqual(await page.evaluate(() => window.__copies), [base + english, base + english]);
    await page.waitForFunction(() => document.querySelector('#share-button .elementor-button-text')?.textContent === 'share', null, {timeout: 4000});
    await page.evaluate(() => { window.__failClipboard = true; });
    await share.click();
    await page.waitForTimeout(100);
    assert.equal(await label.textContent(), 'share');
    assert.equal(await page.evaluate(() => window.__copies.length), 2);

    // The delegated handler must ignore similarly named controls outside this
    // English template, including a control that appears after installation.
    await page.evaluate(() => {
      window.__failClipboard = false;
      const div = document.createElement('div'); div.dataset.elementorId = '2384'; div.id = 'other-root';
      div.innerHTML = '<button id="share-button"><span class="elementor-button-text">Other</span></button>';
      document.body.append(div);
    });
    await page.locator('#other-root #share-button').click();
    assert.equal(await page.evaluate(() => window.__copies.length), 2);

    await page.locator('.elementor-element-e4ee62f a[href="/articles/"]').first().click();
    await page.waitForURL('**/articles/');
    await page.waitForFunction(() => document.title === 'Mental Health Articles & Tips | Nafsi Health');
    await context.close();
  } finally { await browser.close(); }
});

test('Arabic article keeps its original share control without loading the English script', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await context.route('**/*', r => ['localhost', '127.0.0.1'].includes(new URL(r.request().url()).hostname) ? r.continue() : r.abort());
    await context.addInitScript(() => {
      window.__copies = [];
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => window.__copies.push(value) } });
    });
    const page = await context.newPage();
    let shareScriptRequests = 0;
    page.on('request', r => { if (new URL(r.url()).pathname === '/nafsi-article-share.js') shareScriptRequests++; });
    await page.goto(base + arabic, { waitUntil: 'load' });
    await page.locator('#share-button').click();
    await page.waitForFunction(() => window.__copies.length > 0);
    assert.deepEqual(await page.evaluate(() => window.__copies), [page.url()]);
    assert.equal(shareScriptRequests, 0);
    await context.close();
  } finally { await browser.close(); }
});
