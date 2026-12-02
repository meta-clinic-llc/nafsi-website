import assert from "node:assert/strict";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";

const local = process.env.NAFSI_PREVIEW_URL ?? "http://127.0.0.1:3107";
const live = "https://nafsihealth.com";
const localOnly = !process.argv.includes("--compare-wordpress");
const assetAudit = process.argv.includes("--audit-assets");
const manifest = JSON.parse(await readFile(new URL("../content/routes.json", import.meta.url), "utf8"));
const folder = new URL("../verification/", import.meta.url);
const vendor = JSON.parse(await readFile(new URL("../content/vendor.json", import.meta.url), "utf8"));
const previewOrigin = new URL(local);
let httpCredentials;
if (previewOrigin.hostname === "audit.nafsihealth.com") {
  const saved = JSON.parse(await readFile(new URL("../.migration/audit-access.json", import.meta.url), "utf8"));
  httpCredentials = { ...saved, origin: previewOrigin.origin };
}
const vendorPaths = new Set(Object.values(vendor));
const publicRoot = fileURLToPath(new URL("../public/", import.meta.url));
const sourceFiles = new Map();
const report = { reference: "Live document with locally cached original assets",
  cachedSourceRequests: 0, routes: 0, redirects: 0, comparisons: [], browser: {}, assets: [], sourceAssets: [], errors: [] };
let liveRequest = Promise.resolve();
await mkdir(folder, { recursive: true });

async function checkRoutes() {
  const routes = Object.keys(manifest.pages);
  for (let offset = 0; offset < routes.length; offset += 5) {
    await Promise.all(routes.slice(offset, offset + 5).map(async path => {
      const response = await fetch(local + path, { redirect: "manual" });
      const html = await response.text();
      if (response.status !== 200 || !/<html\b/i.test(html)) {
        report.errors.push(`${path} returned ${response.status}`);
      } else report.routes++;
    }));
  }
  for (const [from, to] of Object.entries(manifest.redirects)) {
    const response = await fetch(local + from, { redirect: "manual" });
    await response.body?.cancel();
    if (response.status === 301 && decodeURIComponent(new URL(response.headers.get("location")).pathname) === to) {
      report.redirects++;
    } else report.errors.push(`Unexpected redirect for ${from}`);
  }
  if (manifest.errors?.["/blogs/"]) {
    const response = await fetch(local + "/blogs/");
    await response.body?.cancel();
    if (response.status !== 410) report.errors.push("Legacy /blogs/ status should be 410");
  }
}

async function sourceAsset(address) {
  const isBundledPath = address.origin === live || vendorPaths.has(address.pathname);
  const localPath = vendor[address.href] ?? (isBundledPath ? decodeURIComponent(address.pathname) : null);
  if (!localPath) return null;
  const file = resolve(publicRoot, "." + localPath);
  if (!file.startsWith(publicRoot) || file.split(sep).includes("..")) return null;
  if (!sourceFiles.has(file)) {
    sourceFiles.set(file, await stat(file).then(info => info.isFile() ? file : null).catch(() => null));
  }
  return sourceFiles.get(file);
}

function enableNetworkRules(context, isLive) {
  return context.route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (isLive && !["GET", "HEAD", "OPTIONS"].includes(request.method())) {
      return route.fulfill({ json: { success: true, data: "comparison-only" } });
    }
    if (/googletagmanager|google-analytics|connect\.facebook|facebook\.com\/tr|doubleclick|clarity\.ms/i.test(url.href)) {
      return route.fulfill({ status: 204 });
    }
    const isWordPress = ["nafsihealth.com", "www.nafsihealth.com"].includes(url.hostname);
    if (!isLive && isWordPress) {
      report.assets.push({ unexpectedRemote: url.pathname });
      return route.abort();
    }
    if (isLive && request.method() === "GET" && request.resourceType() !== "document") {
      const path = await sourceAsset(url);
      if (path) {
        report.cachedSourceRequests++;
        return route.fulfill({ path, headers: { "access-control-allow-origin": "*" } });
      }
    }
    if (isLive && isWordPress) {
      const request = liveRequest.then(async () => {
        const response = await route.fetch({ timeout: 25000 });
        await route.fulfill({ response, body: await response.body() });
      });
      liveRequest = request.catch(() => {});
      return request;
    }
    return route.continue();
  });
}

async function openPage(page, host, path) {
  const response = await page.goto(host + path, { waitUntil: "domcontentloaded", timeout: 30000 });
  assert.equal(response.status(), 200, path);
  await page.evaluate(() => Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 4500))]));
  await page.waitForLoadState("load", { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(800);
  await page.evaluate(async () => {
    const hero = [...document.querySelectorAll("video")].find(video =>
      video.getBoundingClientRect().width > 0 && video.currentSrc);
    if (!hero) return;
    if (!hero.videoWidth) await Promise.race([
      new Promise(resolve => hero.addEventListener("loadeddata", resolve, { once: true })),
      new Promise(resolve => setTimeout(resolve, 4500)),
    ]);
    if (!hero.videoWidth) return;
    hero.pause();
    hero.currentTime = 0.25;
    await Promise.race([
      new Promise(resolve => hero.addEventListener("seeked", resolve, { once: true })),
      new Promise(resolve => setTimeout(resolve, 2000)),
    ]);
  });
}

async function sample(page) {
  return page.evaluate(() => ({
    language: document.documentElement.lang,
    direction: document.documentElement.dir,
    title: document.title,
    headings: [...new Set([...document.querySelectorAll("h1, h2")].filter(node =>
      !node.closest('[data-elementor-type="popup"]')
    ).map(node => node.textContent.trim()))].sort(),
    imageCount: document.images.length,
    loaded: [...document.images].filter(image => image.complete && image.naturalWidth > 0).length,
  }));
}

async function capture(page, tag, side) {
  const image = await page.screenshot({
    path: new URL(`${tag}-${side}.png`, folder).pathname,
    animations: "disabled",
    timeout: 15000,
  });
  return { sample: await sample(page), image };
}

async function visualDelta(left, right) {
  const a = await sharp(left).removeAlpha().raw().toBuffer();
  const b = await sharp(right).removeAlpha().raw().toBuffer();
  assert.equal(a.length, b.length);
  let changed = 0;
  for (let i = 0; i < a.length; i += 3) {
    if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 18) changed++;
  }
  return Number((100 * changed / (a.length / 3)).toFixed(2));
}

async function verifyPaths(browser) {
  const englishProfile = Object.keys(manifest.pages).find(path => path.startsWith("/therapist-profile/?"));
  const samples = [
    { tag: "home-desktop", path: "/", viewport: { width: 1440, height: 1000 } },
    { tag: "home-mobile", path: "/", viewport: { width: 390, height: 844 } },
    { tag: "arabic-mobile", path: "/ar/الرئيسية/", viewport: { width: 390, height: 844 } },
    { tag: "therapists-desktop", path: "/therapists/", viewport: { width: 1440, height: 1000 } },
    { tag: "arabic-therapists", path: "/ar/المعالجون/", viewport: { width: 1440, height: 1000 } },
    { tag: "profile", path: englishProfile, viewport: { width: 1440, height: 1000 } },
    { tag: "articles", path: "/articles/", viewport: { width: 1440, height: 1000 } },
  ];
  for (const item of samples) {
    const options = { viewport: item.viewport, reducedMotion: "reduce" };
    const [localContext, liveContext] = await Promise.all([browser.newContext({ ...options, httpCredentials }), browser.newContext(options)]);
    const errors = [];
    try {
      await Promise.all([
        enableNetworkRules(localContext, false),
        enableNetworkRules(liveContext, true),
      ]);
      const [localPage, livePage] = await Promise.all([localContext.newPage(), liveContext.newPage()]);
      localPage.on("pageerror", error => errors.push(error.message));
      livePage.on("response", response => {
        const address = new URL(response.url());
        if (address.origin === live && response.status() >= 400) {
          report.sourceAssets.push({ path: address.pathname, status: response.status() });
        }
      });
      livePage.on("requestfailed", request => {
        const address = new URL(request.url());
        if (address.origin === live) report.sourceAssets.push({ path: address.pathname, reason: request.failure()?.errorText });
      });
      localPage.on("response", response => {
        const address = new URL(response.url());
        if (address.origin === local && response.status() >= 400) {
          const request = response.request();
          const action = new URLSearchParams(request.postData() ?? address.search).get("action");
          report.assets.push({
            sample: item.tag,
            path: address.pathname,
            status: response.status(),
            method: request.method(),
            action: action ?? /name="action"\r?\n\r?\n([^\r\n]{1,100})/.exec(request.postData() ?? "")?.[1],
          });
        }
      });
      await Promise.all([openPage(localPage, local, item.path), openPage(livePage, live, item.path)]);
      if (item.tag === "therapists-desktop") {
        await Promise.all([localPage, livePage].map(page => page.evaluate(async () => {
          const viewportImages = [...document.images].filter(image => {
            const rect = image.getBoundingClientRect();
            return rect.width > 0 && rect.y <= window.innerHeight && rect.y + rect.height > 0;
          });
          await Promise.race([
            Promise.allSettled(viewportImages.map(image => image.decode())),
            new Promise(resolve => setTimeout(resolve, 5000)),
          ]);
        })));
      }
      const [copy, source] = await Promise.all([capture(localPage, item.tag, "next"), capture(livePage, item.tag, "wordpress")]);
      const sameContent = ["language", "direction", "title", "headings"].every(key =>
        JSON.stringify(copy.sample[key]) === JSON.stringify(source.sample[key]));
      if (!sameContent) report.errors.push(`Content mismatch: ${item.tag}`);
      report.comparisons.push({
        page: item.tag,
        sameContent,
        changedPixelsPercent: await visualDelta(copy.image, source.image),
        copy: copy.sample,
        source: source.sample,
        pageErrors: [...new Set(errors)],
      });
    } catch (error) {
      report.errors.push(`${item.tag}: ${error.message}`);
    } finally {
      await Promise.all([localContext.close(), liveContext.close()]);
    }
  }
}

async function verifyInteractions(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, httpCredentials });
  try {
    await enableNetworkRules(context, false);
    const page = await context.newPage();
    await openPage(page, local, "/");
    const faq = page.locator("#faq summary, summary.e-n-accordion-item-title").filter({ visible: true }).nth(1);
    await faq.click();
    await faq.locator("..").evaluate(node => {
      if (!node.open) throw new Error("The FAQ did not open");
    });
    report.browser.faq = "passed";

    page.on("response", response => {
      const request = response.request();
      const address = new URL(response.url());
      if (address.origin === local && response.status() >= 400) {
        const action = new URLSearchParams(request.postData() ?? address.search).get("action");
        report.assets.push({ path: address.pathname, status: response.status(), method: request.method(), action });
      }
    });

    const form = page.locator("#forminator-module-1584");
    await form.locator('input[type="email"]').fill("nafsi-migration-test@example.invalid");
    const submitted = page.waitForResponse(response =>
      new URL(response.url()).pathname === "/newsletter/" && response.request().method() === "POST",
    );
    await form.locator('button[type="submit"], button.forminator-button-submit').click();
    const result = await submitted;
    const payload = await result.json();
    assert.equal(payload.success, true, JSON.stringify(payload));
    await page.getByText(/we’ve received your submission/i).first().waitFor({ state: "visible", timeout: 8000 });
    report.browser.newsletter = "passed";

    await openPage(page, local, "/therapists/");
    const input = page.locator("#searchInput").filter({ visible: true }).first();
    const selection = page.waitForResponse(response => {
      const url = new URL(response.url());
      return url.origin === local && url.pathname === "/api/public/therapists" && url.searchParams.get("q") === "Dana";
    }, { timeout: 12000 });
    await input.pressSequentially("Dana");
    const results = await selection;
    const directory = await results.json();
    assert.equal(results.status(), 200);
    assert(directory.data.some(doctor => doctor.name.includes("Dana")));
    await page.locator(".therapist-card-link").filter({ hasText: "Dana", visible: true }).first().click();
    await page.waitForURL(url => url.pathname === "/therapists/dana-ihsan/");
    await page.getByRole("heading", { name: /dana/i }).first().waitFor();
    report.browser.therapistSearchAndProfile = "passed";

    await page.getByRole("link", { name: "العربية", exact: true }).filter({ visible: true }).first().click();
    await page.waitForURL(url => decodeURIComponent(url.pathname) === "/ar/المعالجون/dana-ihsan/", { timeout: 8000 });
    assert.match(await page.locator("html").getAttribute("lang"), /^ar/);
    report.browser.profileLanguageSwitch = "passed";

    await openPage(page, local, "/ar/المعالجون/");
    const filters = page.getByRole("link", { name: /^Filters$/i }).filter({ visible: true }).first();
    await filters.click({ timeout: 8000 });
    const filterPanel = page.locator(".elementor-location-popup .filter-container").filter({ visible: true }).first();
    await filterPanel.waitFor({ state: "visible", timeout: 8000 });
    const iconWidths = await filterPanel.locator("h4 img").evaluateAll(async images => {
      await Promise.allSettled(images.map(image => image.decode()));
      return images.map(image => image.naturalWidth);
    });
    assert.equal(iconWidths.length, 4);
    assert(iconWidths.every(width => width > 0));
    await filterPanel.locator("label").filter({
      has: page.locator('input.filter-type[value="individual"]'),
    }).click();
    await filterPanel.locator("#apply-filters").click();
    await page.locator("#active-chips").getByText(/فردية/).first().waitFor({ timeout: 8000 });
    await filterPanel.waitFor({ state: "hidden", timeout: 8000 });
    report.browser.arabicFiltersAndIcons = "passed";
  } catch (error) {
    report.errors.push(`Browser workflow: ${error.message}`);
  } finally {
    await context.close();
  }
}

if (!localOnly && !assetAudit) await checkRoutes();
const browser = await chromium.launch({ channel: "chrome" });
try {
  if (assetAudit) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, httpCredentials });
    await enableNetworkRules(context, false);
    for (const path of ["/", "/ar/الرئيسية/", "/therapists/", "/ar/المعالجون/",
      "/therapists/greta-lomurno/", "/articles/"]) {
      const tab = await context.newPage();
      tab.on("response", async response => {
        if (new URL(response.url()).origin !== local || response.status() < 400) return;
        const request = response.request();
        const body = request.postData() ?? "";
        const data = new URLSearchParams(body);
        const action = data.get("action") ?? /name="action"\r?\n\r?\n([^\r\n]{1,100})/.exec(body)?.[1];
        const formId = data.get("form_id") ?? /name="form_id"\r?\n\r?\n([^\r\n]{1,10})/.exec(body)?.[1];
        report.assets.push({ path, target: new URL(request.url()).pathname, status: response.status(), action, formId });
      });
      await openPage(tab, local, path);
      await tab.close();
    }
  } else {
    if (!localOnly) await verifyPaths(browser);
    await verifyInteractions(browser);
  }
} finally {
  await browser.close();
  await writeFile(new URL(assetAudit ? "asset-audit.json" : localOnly ? "workflows.json" : "report.json", folder), JSON.stringify(report, null, 2) + "\n");
}
console.log(JSON.stringify({
  cachedSourceRequests: report.cachedSourceRequests,
  routes: report.routes,
  redirects: report.redirects,
  screenshots: report.comparisons.map(({ page, sameContent, changedPixelsPercent, pageErrors }) =>
    ({ page, sameContent, changedPixelsPercent, pageErrors })),
  browser: report.browser,
  assetErrors: report.assets,
  sourceAssetErrors: [...new Set(report.sourceAssets.map(item => JSON.stringify(item)))].slice(0, 12).map(JSON.parse),
  otherErrors: report.errors,
}, null, 2));
if (report.errors.length || report.assets.length) process.exitCode = 1;
