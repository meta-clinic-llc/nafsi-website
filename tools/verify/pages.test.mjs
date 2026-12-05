import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { resolve } from "../../lib/pages.mjs";

const routes = JSON.parse(await readFile("content/site/routes.json", "utf8"));

for (const path of ["/therapist-profile/", "/ar/المعالج/"]) {
  test(`${path} rejects unknown profiles without changing existing routes`, () => {
    const prefix = `${path}?id=`;
    const valid = Object.keys(routes).find(key => key.startsWith(prefix));
    assert.ok(valid, "fixture contains a known therapist");
    assert.equal(resolve(path, new URLSearchParams(valid.slice(path.length))).status, 200);
    assert.equal(resolve(path, new URLSearchParams("id=not-a-therapist")).status, 404);
    assert.equal(resolve(path, new URLSearchParams("id=")).status, 200);
    assert.equal(resolve(path, new URLSearchParams()).status, 200);
  });
}

test("other routes retain their handling of query parameters", () => {
  assert.equal(resolve("/articles/", new URLSearchParams("id=unrelated")).status, 200);
  assert.equal(resolve("/not-a-real-page/", new URLSearchParams()).status, 404);
});
