import assert from 'node:assert/strict';
import { directoryContent } from './source/directory-content.mjs';
for (const [name, ar] of [['ContentP1353',false], ['ContentP2144',true]]) {
 const searchHandler = ar ? '                            <script dangerouslySetInnerHTML={{ __html: "\\nfunction searchTherapistsAR() {}" }} />\n' : '';
 const results = ar ? '                          <div className={"nafsi-therapists-results-wrapper-ar"} dir={"rtl"} data-total={"25"}>' : '                          <div id={"therapists-results"} className={"nafsi-therapists-results-wrapper"}>';
 const original = `// fixture\nexport default function ${name}() {\n  return (\n    <div id={"content"} className={"site-content"}>\n                            <div className={"search-container"} />\n${searchHandler}                          <div id={"selected-filters-container"} style={{"display":"none",}} />\n                            <div id={"active-chips"} style={{"display":"flex","gap":"8px","flexWrap":"wrap"}}>\n                              {" "}\n                            </div>\n${results}\n                            <p>Old snapshot</p>\n                          </div>\n                          {" "}\n                        </div>\n  );\n}`;
 const updated=directoryContent(original,name);
 assert.match(updated,/TherapistDirectory result=\{directory\}/);
 assert.match(updated,/data-directory-status=/);
 assert.doesNotMatch(updated,/Old snapshot|function searchTherapistsAR/);
 assert.throws(()=>directoryContent(original.replace('className={"search-container"}','className={"changed"}'),name),/search box/);
}
assert.equal(directoryContent('unchanged','OtherContent'),'unchanged');
console.log('Directory generator patches both pages and fails on changed source.');
