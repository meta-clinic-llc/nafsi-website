import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const arguments_ = process.argv.slice(2);
const reportName = arguments_.find(value => !value.startsWith("--")) ?? "homepage";
assert(/^[a-z0-9-]+$/.test(reportName));
const target = new URL(process.env.NAFSI_PREVIEW_URL ?? "https://audit.nafsihealth.com");
assert(["audit.nafsihealth.com", "127.0.0.1", "localhost"].includes(target.hostname));
const throttled = arguments_.includes("--throttled");
const budget = arguments_.includes("--budget");
const profile = { width: 390, height: 844 };
const reports = new URL("../verification/", import.meta.url);
const secret = new URL("../.migration/audit-access.json", import.meta.url);
let credentials;
if (target.hostname === "audit.nafsihealth.com") {
  try {
    credentials = { ...JSON.parse(await readFile(secret, "utf8")), origin: target.origin };
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

const browser = await chromium.launch({ channel: "chrome" });
const results = [];
try {
  for (const path of ["/", "/ar/"]) {
    const context = await browser.newContext({
      viewport: profile, deviceScaleFactor: 2, isMobile: true, hasTouch: true, httpCredentials: credentials,
    });
    try {
      // Keep this audit confined to the preview, including any requests from legacy scripts.
      await context.route(/^https?:\/\/(?:www\.)?nafsihealth\.com(?:[:/]|$)/i, route => route.abort());
      const page = await context.newPage();
      await page.addInitScript(() => {
        window.nafsilcp = null;
        new PerformanceObserver(list => {
          window.nafsilcp = list.getEntries().at(-1)?.startTime ?? window.nafsilcp;
        }).observe({ type: "largest-contentful-paint", buffered: true });
      });
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
      if (throttled) {
        await cdp.send("Network.emulateNetworkConditions", {
          offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750,
        });
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      }
      const requests = new Map();
      cdp.on("Network.requestWillBeSent", ({ requestId, request }) => {
        if (request.url.startsWith("http")) requests.set(requestId, { url: request.url, bytes: 0 });
      });
      cdp.on("Network.dataReceived", ({ requestId, encodedDataLength }) => {
        const request = requests.get(requestId);
        if (request) request.bytes += encodedDataLength;
      });
      cdp.on("Network.loadingFinished", ({ requestId, encodedDataLength }) => {
        const request = requests.get(requestId);
        if (request) {
          request.bytes = encodedDataLength;
          request.complete = true;
        }
      });
      const response = await page.goto(new URL(path, target).href, {
        waitUntil: "domcontentloaded", timeout: 35000,
      });
      assert.equal(response.status(), 200, path);
      await page.waitForLoadState("networkidle", { timeout: 17000 }).catch(() => {});
      await page.waitForTimeout(2500);
      const pageStats = await page.evaluate(() => ({
        title: document.title,
        headings: [...document.querySelectorAll("h1")].map(node => node.textContent.trim()),
        language: document.documentElement.lang,
        direction: document.documentElement.dir,
        videoElements: document.querySelectorAll("video").length,
        overflowPx: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
        lcpMs: Math.round(window.nafsilcp ?? 0) || null,
      }));
      const transfers = [...requests.values()];
      const transferred = transfers.reduce((total, resource) => total + resource.bytes, 0);
      const pending = transfers.filter(resource => !resource.complete && resource.bytes > 0);
      const entry = { path, ...pageStats, requests: transfers.length, transferred, pendingTransfers: pending.length };
      results.push(entry);
      console.log(JSON.stringify(entry));
      if (budget) {
        assert.equal(pageStats.headings.length, 1);
        assert.equal(pageStats.videoElements, 0);
        assert.equal(pageStats.overflowPx, 0, `${path} has horizontal overflow`);
        assert.ok(transferred < 1000000, `${path} transferred ${transferred} bytes`);
      }
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
await mkdir(reports, { recursive: true });
await writeFile(new URL(reportName + ".json", reports), JSON.stringify({
  origin: target.origin, date: new Date().toISOString(), profile, throttled, results,
}, null, 2) + "\n");
