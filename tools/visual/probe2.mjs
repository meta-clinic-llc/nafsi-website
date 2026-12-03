import { chromium } from "playwright";
const [url, sel, runs = "3"] = process.argv.slice(2);
const browser = await chromium.launch();
for (let r = 0; r < +runs; r++) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(url, { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(3000);
  console.log(await page.evaluate(sel => {
    const out = [];
    const walk = (e, d) => { const h = Math.round(e.getBoundingClientRect().height); if (h > 30 && d < 7) { out.push(`${" ".repeat(d)}${e.tagName.toLowerCase()}.${(e.dataset.id||[...e.classList].slice(0,2).join("."))} ${h}`); [...e.children].forEach(c => walk(c, d + 1)); } };
    walk(document.querySelector(sel), 0); return out.join("\n");
  }, sel));
  await page.close();
}
await browser.close();
