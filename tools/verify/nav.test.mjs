import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { test } from "node:test";

const menus = JSON.parse(await readFile(new URL("../../content/site/menus.json", import.meta.url), "utf8"));

test("navigation items contain text labels and no stored HTML", () => {
  let count = 0;
  function check(item) {
    assert.equal(typeof item.label, "string");
    assert.ok(item.label.length > 0);
    assert.equal(Object.hasOwn(item, "html"), false);
    assert.doesNotMatch(item.label, /[<>]/);
    count++;
    for (const sub of item.sub?.items ?? []) check(sub);
  }
  for (const menu of Object.values(menus)) for (const item of menu.items) check(item);
  assert.ok(count > 0);
});
