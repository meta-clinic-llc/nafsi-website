// Pixel comparison of the live WordPress site against a candidate build.
// Usage: node tools/visual/compare.mjs --candidate http://127.0.0.1:3207 [--out dir] path [path...]
// Pages are captured one at a time (no parallel load on the live site).
import { chromium, devices } from "playwright";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  if (index === -1) return fallback;
  const [value] = args.splice(index, 2).slice(1);
  return value;
};
const reference = option("--reference", "https://nafsihealth.com");
const candidate = option("--candidate", "http://127.0.0.1:3207");
const out = option("--out", "verification/visual");
const only = option("--viewports", "desktop,tablet,mobile").split(",");
const cacheDir = option("--cache", "verification/wp-cache");
const paths = args.length ? args : ["/"];
const blocked = /google-analytics\.com|googletagmanager\.com|facebook\.(net|com)|doubleclick|clarity\.ms|hotjar/;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Reference requests are answered from a disk cache; misses are fetched once,
// serially, retrying transient 5xx responses from the live server.
const snapshot = JSON.parse(await readFile("source/wordpress/index.json", "utf8").catch(() => "{}"));
const useCache = async (context, mobile) => {
  await context.route("**/*", async route => {
    const request = route.request();
    const url = request.url();
    if (blocked.test(url)) return route.abort();
    // Documents come from the same WordPress capture the site was built from,
    // so random WordPress sections (loop order) are identical on both sides.
    if (request.resourceType() === "document" && /^https:\/\/nafsihealth\.com\//.test(url)) {
      const address = new URL(url);
      const id = address.searchParams.get("id");
      const entry = snapshot[decodeURIComponent(address.pathname) + (id ? `?id=${id}` : "")];
      if (entry) {
        let html = await readFile(`source/wordpress/${entry.desktop.file}`, "utf8");
        if (mobile) html = html.replace(/(<body[^>]*class="[^"]*)\bast-desktop\b/, "$1ast-header-break-point");
        return route.fulfill({ status: 200, headers: { "content-type": "text/html; charset=UTF-8" }, body: html });
      }
    }
    if (request.method() !== "GET" || url.startsWith("data:")) return route.continue();
    const key = createHash("sha1").update(`${url}|${request.headers()["user-agent"]?.includes("iPhone") && request.resourceType() === "document" ? "m" : ""}`).digest("hex");
    const file = join(cacheDir, key);
    try {
      const meta = JSON.parse(await readFile(file + ".json", "utf8"));
      return route.fulfill({ status: meta.status, headers: meta.headers, body: await readFile(file) });
    } catch {}
    let response;
    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        response = await route.fetch({ timeout: 60000 });
        if (response.status() < 500) break;
      } catch (error) { response = undefined; }
      await sleep(1500 * (attempt + 1));
    }
    if (!response) return route.abort();
    const body = await response.body();
    const headers = { ...response.headers() };
    delete headers["content-encoding"]; delete headers["content-length"]; delete headers["transfer-encoding"];
    if (response.status() < 500) {
      await mkdir(cacheDir, { recursive: true });
      await writeFile(file, body);
      await writeFile(file + ".json", JSON.stringify({ url, status: response.status(), headers }));
    }
    return route.fulfill({ status: response.status(), headers, body });
  });
};

const viewports = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  tablet: { viewport: { width: 1024, height: 1366 }, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 390, height: 844 }, userAgent: devices["iPhone 13"].userAgent, hasTouch: true, isMobile: false, deviceScaleFactor: 1 },
};

// Same normalisation on both sides: finished animations, carousels at slide 0.
const settle = async page => {
  await page.evaluate(async () => {
    const families = new Set();
    for (const sheet of document.styleSheets) {
      let rules; try { rules = sheet.cssRules; } catch { continue; }
      for (const rule of rules) if (rule instanceof CSSFontFaceRule) families.add(rule.style.getPropertyValue("font-family"));
    }
    await Promise.all([...families].flatMap(f => ["400", "500", "600", "700"].map(w => document.fonts.load(`${w} 16px ${f}`).catch(() => {}))));
    await document.fonts.ready;
  });
  await page.addStyleTag({ content: `*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important;caret-color:transparent!important}
    .elementor-invisible{visibility:visible!important}` }).catch(() => {});
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await page.evaluate(top => window.scrollTo(0, top), y);
    await page.waitForTimeout(120);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => window.dispatchEvent(new Event("scroll")));
  await page.waitForTimeout(1500);
  await page.evaluate(async () => {
    for (const element of document.querySelectorAll(".swiper, .swiper-container")) {
      const swiper = element.swiper;
      if (!swiper) continue;
      swiper.autoplay?.stop?.();
      swiper.params.loop ? swiper.slideToLoop?.(0, 0, false) : swiper.slideTo?.(0, 0, false);
      swiper.update?.();
    }
    await Promise.all([...document.querySelectorAll("video")].map(video => new Promise(resolve => {
      video.pause();
      if (video.readyState < 2) { video.addEventListener("loadeddata", () => { video.pause(); video.currentTime = 0; }, { once: true }); }
      video.currentTime = 0;
      video.addEventListener("seeked", resolve, { once: true });
      setTimeout(resolve, 5000);
    })));
    await document.fonts.ready;
    await Promise.all([...document.images].filter(image => !image.complete)
      .map(image => new Promise(resolve => { image.onload = image.onerror = resolve; setTimeout(resolve, 8000); })));
  });
  let last = 0;
  for (let i = 0; i < 20; i++) {
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    if (height === last) break;
    last = height;
    await page.waitForTimeout(800);
  }
  await page.waitForTimeout(800);
};

const capture = async (browser, base, path, name, cached) => {
  const context = await browser.newContext({ ...viewports[name], locale: "en-US", reducedMotion: "reduce" });
  if (cached) await useCache(context, name === "mobile");
  else await context.route(blocked, route => route.abort());
  const page = await context.newPage();
  const response = await page.goto(new URL(path, base).href, { waitUntil: "load", timeout: 90000 });
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  await settle(page);
  const { width, height, total } = await page.evaluate(() => ({
    width: window.innerWidth, height: window.innerHeight, total: document.documentElement.scrollHeight,
  }));
  const png = new PNG({ width, height: total });
  for (let y = 0; y < total; y += height) {
    const top = Math.min(y, total - height);
    await page.evaluate(t => window.scrollTo(0, t), top);
    await page.waitForTimeout(250);
    if (y > 0) await page.evaluate(() => {
      for (const element of document.querySelectorAll("body *")) {
        const position = getComputedStyle(element).position;
        if (position === "fixed" || position === "sticky") element.style.setProperty("visibility", "hidden", "important");
      }
    });
    const shot = PNG.sync.read(await page.screenshot({ clip: { x: 0, y: 0, width, height } }));
    const actual = await page.evaluate(() => window.scrollY);
    const skip = Math.max(0, y - actual);
    const rows = Math.min(height - skip, total - y);
    if (rows > 0) PNG.bitblt(shot, png, 0, skip, width, rows, 0, y);
  }
  const image = PNG.sync.write(png);
  await context.close();
  return { status: response?.status(), png: PNG.sync.read(image) };
};

const pad = (png, width, height) => {
  if (png.width === width && png.height === height) return png;
  const result = new PNG({ width, height });
  result.data.fill(255);
  PNG.bitblt(png, result, 0, 0, Math.min(png.width, width), Math.min(png.height, height), 0, 0);
  return result;
};

const browser = await chromium.launch();
const results = [];
for (const path of paths) {
  const slug = (decodeURIComponent(path).replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "home").slice(0, 80);
  for (const name of only) {
    let a, b;
    // A size mismatch is usually a transient load problem on one side: retry.
    for (let attempt = 0; attempt < 3; attempt++) {
      a = await capture(browser, reference, path, name, true);
      b = await capture(browser, candidate, path, name, candidate === reference);
      if (a.png.width === b.png.width && a.png.height === b.png.height) break;
    }
    const width = Math.max(a.png.width, b.png.width);
    const height = Math.max(a.png.height, b.png.height);
    const diff = new PNG({ width, height });
    const different = pixelmatch(pad(a.png, width, height).data, pad(b.png, width, height).data, diff.data, width, height, { threshold: 0.1 });
    const directory = join(out, slug);
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, `${name}-wordpress.png`), PNG.sync.write(a.png));
    await writeFile(join(directory, `${name}-next.png`), PNG.sync.write(b.png));
    await writeFile(join(directory, `${name}-diff.png`), PNG.sync.write(diff));
    const row = {
      path, viewport: name, status: [a.status, b.status],
      size: [`${a.png.width}x${a.png.height}`, `${b.png.width}x${b.png.height}`],
      differentPixels: different, percent: +(100 * different / (width * height)).toFixed(4),
    };
    results.push(row);
    console.log(JSON.stringify(row));
  }
}
await browser.close();
await writeFile(join(out, `results-${Date.now()}.json`), JSON.stringify(results, null, 2));
