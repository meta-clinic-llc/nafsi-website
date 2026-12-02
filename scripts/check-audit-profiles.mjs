import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { legacyProfilePaths, therapistDirectories, therapistPath } from "../lib/therapists.mjs";

const origin = new URL(process.env.NAFSI_PREVIEW_URL ?? "http://127.0.0.1:3109");
assert(["127.0.0.1", "localhost", "audit.nafsihealth.com"].includes(origin.hostname), "Run this check only on staging");
const profiles = JSON.parse(await readFile(new URL("../content/therapists.json", import.meta.url), "utf8"));
async function request(path) {
  return fetch(new URL(path, origin), { redirect: "manual", signal: AbortSignal.timeout(15000) });
}

async function expectStatus(path, status) {
  const response = await request(path);
  assert.equal(response.status, status, path);
  return response;
}

async function expectRedirect(path, target) {
  const response = await expectStatus(path, 301);
  const redirected = new URL(response.headers.get("location"), origin);
  assert.equal(decodeURIComponent(redirected.pathname) + redirected.search, target, path);
  await response.body?.cancel();
}

let checkedProfiles = 0;
for (const profile of profiles) {
  for (const locale of ["en", "ar"]) {
    const path = therapistPath(locale, profile.slug);
    const html = await (await expectStatus(path, 200)).text();
    assert.match(html, locale === "ar" ? /<html[^>]+dir="rtl"[^>]+lang="ar"/ : /<html[^>]+lang="en-US"/, path);
    assert.ok(html.includes(profile[locale].name), path);
    assert.ok(html.includes(`rel="canonical" href="${new URL(path, origin).href}"`), path);
    const otherLocale = locale === "en" ? "ar" : "en";
    const otherProfile = new URL(therapistPath(otherLocale, profile.slug), origin).href;
    assert.match(html, /data-id="937fdc4"/, path);
    assert.ok(html.includes(`hreflang="${otherLocale}" href="${otherProfile}"`), path);
    assert.ok(html.includes(`href="${otherProfile}" lang=`), path);
    assert.doesNotMatch(html, /Text HOME|كلمة HOME|href="tel:\s*800\s*4673"/i, path);

    const old = legacyProfilePaths[locale];
    await expectRedirect(`${old}?id=${profile.id}&utm_source=check`, path + "?utm_source=check");
    checkedProfiles++;
  }
}

await expectRedirect("/المعالج/?id=" + profiles[0].id, therapistPath("ar", profiles[0].slug));
await expectRedirect(therapistPath("en", profiles[0].slug).slice(0, -1), therapistPath("en", profiles[0].slug));
for (const locale of ["en", "ar"]) await expectRedirect(legacyProfilePaths[locale], therapistDirectories[locale]);
await expectStatus("/therapist-profile/?id=unknown", 404);
await expectStatus("/therapists/unknown", 404);

for (const path of ["/", "/ar/الرئيسية/", ...Object.values(therapistDirectories)]) {
  const html = await (await expectStatus(path, 200)).text();
  assert.match(html, /data-id="937fdc4"/, path);
  assert.match(html, /href="mailto:support@nafsihealth.com"[^>]*>\s*<span class="elementor-button-content-wrapper">/, path);
  assert.doesNotMatch(html, /Text HOME|كلمة HOME|href="tel:\s*800\s*4673"/i, path);
  assert.match(html, /greta-lomurno/, path);
  assert.doesNotMatch(html, /href="[^"]+\?id=[0-9a-f]{24}/i, path);
}
console.log(`${checkedProfiles} archived profiles, ${checkedProfiles + 4} redirects, directory links and bilingual footer passed on ${origin.origin}`);
