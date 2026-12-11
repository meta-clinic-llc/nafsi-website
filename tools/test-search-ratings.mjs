// Exercise the actual generated browser scripts without network or a browser.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Script, runInNewContext } from "node:vm";

for (const name of ["BodyScriptV9", "BodyScriptV23", "BodyScriptV31", "BodyScriptV75", "BodyScriptV85"]) {
  const source = await readFile(`components/site/${name}.jsx`, "utf8");
  const start = source.indexOf("__html: ") + "__html: ".length;
  const end = source.indexOf(" }} />", start);
  assert(start >= "__html: ".length && end > start);
  const script = runInNewContext(`(${source.slice(start, end)})`, { p: { configImage: "false", langHref: "/ar/المعالج/", alternate: "/ar/المعالج/", path: "/therapist-profile/" } });
  new Script(script); // Check the complete injected script is valid JavaScript.
  const renderStart = script.indexOf("function renderTherapists(data) {");
  const renderEnd = script.indexOf("function renderPagination", renderStart);
  assert(renderStart >= 0 && renderEnd > renderStart);
  let output = "";
  const $ = () => ({ html(value) { output = value; } });
  const render = runInNewContext(`(function ($) { ${script.slice(renderStart, renderEnd)}; return renderTherapists; })`, { Number })($);
  const person = { id: "abc", name: "Example Person", languages: [] };
  for (const data of [
    { reviewCount: 0, averageRating: 4.9 },
    { reviewCount: 0, averageRating: null },
    { reviewCount: 4, averageRating: null },
    { reviewCount: 4, averageRating: 6 },
    { reviewCount: 4, averageRating: 0 },
    { averageRating: 4.9 },
  ]) {
    render([{ ...person, ...data }]);
    assert.doesNotMatch(output, /therapist-rating-badge|4\.9\/5/, `${name}: no false ratings`);
    assert.match(output, /Example Person/, `${name}: card remains visible`);
  }
  render([{ ...person, reviewCount: 2, averageRating: 4.9 }]);
  assert.match(output, /therapist-rating-badge/);
  assert.match(output, /4\.9\/5/);
  render([{ ...person, reviewCount: 1, averageRating: 5 }]);
  assert.match(output, /5\.0\/5/);
  render([]);
  assert.doesNotMatch(output, /therapist-rating-badge/);
  console.log(`${name}: verified review count and valid average before displaying a rating`);
}
