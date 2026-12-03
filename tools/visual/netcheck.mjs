import { chromium } from "playwright";
const [url, runs = "3"] = process.argv.slice(2);
const browser = await chromium.launch();
for (let r = 0; r < +runs; r++) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const bad = [];
  page.on("requestfailed", q => bad.push(`FAIL ${q.failure()?.errorText} ${q.url().slice(0, 120)}`));
  page.on("response", res => { if (res.status() >= 400) bad.push(`${res.status()} ${res.url().slice(0, 120)}`); });
  await page.goto(url, { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  const w = await page.evaluate(() => `${document.documentElement.scrollWidth}x${document.documentElement.scrollHeight}`);
  console.log(`run ${r}: ${w}\n  ` + bad.join("\n  "));
  await page.close();
}
await browser.close();
