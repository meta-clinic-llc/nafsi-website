import { chromium } from "playwright";
const [url, width = "1440", runs = "3"] = process.argv.slice(2);
const browser = await chromium.launch();
for (let r = 0; r < +runs; r++) {
  const page = await browser.newPage({ viewport: { width: +width, height: 900 }, reducedMotion: process.env.RM || "no-preference" });
  await page.goto(url, { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  for (let y = 0; y < 12000; y += 600) { await page.evaluate(t => scrollTo(0, t), y); await page.waitForTimeout(100); }
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(2000);
  const rows = await page.evaluate(() => [...document.querySelectorAll('[data-elementor-type] > .e-con, [data-elementor-type] > .elementor-element, [data-elementor-type="wp-page"] > *')]
    .map(e => `${e.dataset.id || e.className.slice(0, 20)}:${Math.round(e.getBoundingClientRect().height)}`).join(" "));
  console.log(await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight].join("x")), rows);
  await page.close();
}
await browser.close();
