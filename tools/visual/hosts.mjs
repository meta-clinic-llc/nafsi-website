import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const hosts = {};
page.on("request", r => { const h = new URL(r.url()).host; hosts[h] = (hosts[h] ?? 0) + 1; });
const bad = [];
page.on("response", r => { if (r.status() >= 400) bad.push(r.status() + " " + r.url().slice(0, 110)); });
page.on("pageerror", e => bad.push("JS " + e.message.slice(0, 120)));
await page.goto(process.argv[2], { waitUntil: "networkidle" });
for (let y = 0; y < 12000; y += 700) { await page.evaluate(t => scrollTo(0, t), y); await page.waitForTimeout(80); }
await page.waitForTimeout(1500);
console.log(hosts); console.log(bad.join("\n"));
console.log(await page.evaluate(() => [...document.querySelectorAll(".elementor-loop-container .e-loop-item")].map(e => [...e.classList].find(c => /^post-\d+$/.test(c))).join(" ")));
await browser.close();
