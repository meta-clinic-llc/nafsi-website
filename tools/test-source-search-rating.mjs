import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pageModel } from "./source/page-model.mjs";
import { toJSX } from "./source/jsx.mjs";
import { SEARCH_RATING_REPLACEMENTS, fixGeneratedSearchRatings } from "./source/search-rating-fix.mjs";

// Every currently generated variant must be exactly reproducible from its
// pre-fix text, with no collateral change, and the operation is idempotent.
for (const name of ["BodyScriptV9", "BodyScriptV23", "BodyScriptV31", "BodyScriptV75", "BodyScriptV85"]) {
  const fixed = await readFile(`components/site/${name}.jsx`, "utf8");
  const original = SEARCH_RATING_REPLACEMENTS.reduce((s, [old, replacement]) => {
    assert.equal(s.split(replacement).length - 1, 1, `${name}: replacement is unique`);
    return s.replace(replacement, old);
  }, fixed);
  assert.equal(fixGeneratedSearchRatings(original), fixed, name);
  assert.equal(fixGeneratedSearchRatings(fixed), fixed, `${name}: idempotent`);
}
assert.equal(fixGeneratedSearchRatings('other script with a rating'), 'other script with a rating');
assert.throws(() => fixGeneratedSearchRatings(SEARCH_RATING_REPLACEMENTS[0][0]), /Unable to safely repair/);

// Check the real local WordPress snapshot goes through the exact same encoded
// conversion as the generator. No regeneration or network access is needed.
const snapshot = await readFile("source/wordpress/6bd593372c66143beb2e.html", "utf8");
const model = pageModel(snapshot);
const scriptNodes = [];
function visit(node) {
  if (node.tagName === "script" && node.childNodes?.some(c => c.value?.includes("t.averageRating ? Number(t.averageRating).toFixed(1)"))) scriptNodes.push(node);
  for (const child of node.childNodes ?? []) visit(child);
}
visit(model.body);
assert.equal(scriptNodes.length, 1);
const jsx = toJSX(scriptNodes[0], { indent: 2 });
assert.notEqual(fixGeneratedSearchRatings(jsx), jsx);
console.log("Search rating generator patch: five variants, idempotence, fail-closed and local snapshot passed.");
