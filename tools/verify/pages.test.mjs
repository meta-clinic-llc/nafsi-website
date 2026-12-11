import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { resolve } from "../../lib/pages.mjs";
import { canonicalSiteHref } from "../../lib/therapist-urls.mjs";

const routes = JSON.parse(await readFile("content/site/routes.json", "utf8"));

for (const path of ["/therapist-profile/", "/ar/المعالج/"]) {
  test(`${path} rejects unknown profiles without changing existing routes`, () => {
    const prefix = `${path}?id=`;
    const valid = Object.keys(routes).find(key => key.startsWith(prefix));
    assert.ok(valid, "fixture contains a known therapist");
    assert.equal(resolve(path, new URLSearchParams(valid.slice(path.length))).redirect, canonicalSiteHref(valid));
    assert.equal(resolve(path, new URLSearchParams("id=not-a-therapist")).status, 404);
    const directory = path.startsWith('/ar/') ? '/ar/المعالجون/' : '/therapists/';
    assert.equal(resolve(path, new URLSearchParams("id=")).redirect, directory);
    assert.equal(resolve(path, new URLSearchParams()).redirect, directory);
  });
}

test("other routes retain their handling of query parameters", () => {
  assert.equal(resolve("/articles/", new URLSearchParams("id=unrelated")).status, 200);
  assert.equal(resolve("/not-a-real-page/", new URLSearchParams()).status, 404);
});

test("therapist directory redirects only the form without the trailing slash", () => {
  assert.equal(resolve("/therapists", new URLSearchParams("page=2")).redirect, "/therapists/");
  assert.equal(resolve("/therapists/", new URLSearchParams("page=2")).status, 200);
});

test("the two retired test pages return 410 and the site's not-found page", () => {
  for (const path of ["/sample-page", "/sample-page/", "/meta-pixel-test", "/meta-pixel-test/"]) {
    const found = resolve(path, new URLSearchParams("preview=1"));
    assert.equal(found.status, 410, path);
    assert.equal(found.key, routes["/__nafsi-missing__/"], path);
  }
});
