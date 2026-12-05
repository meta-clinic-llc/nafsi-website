// Inject the directory into the two generated page bodies. Every selector is
// checked so a changed upstream snapshot fails generation instead of silently
// bringing back stale pagination or ratings.
function replaceOnce(source, before, after, description) {
  const first = source.indexOf(before);
  if (first < 0 || source.indexOf(before, first + before.length) >= 0) throw Error(`Directory generation: expected exactly one ${description}`);
  return source.slice(0, first) + after + source.slice(first + before.length);
}
export function directoryContent(source, name) {
  const ar = name === 'ContentP2144';
  if (name !== 'ContentP1353' && !ar) return source;
  source = 'import TherapistDirectory from "../therapists/TherapistDirectory.mjs";\n' + source;
  source = 'import DirectoryFilterChips from "../therapists/DirectoryFilterChips.mjs";\n' + source;
  source = replaceOnce(source, `export default function ${name}()`, `export default function ${name}({ directory, directoryQuery })`, 'function declaration');
  source = replaceOnce(source, '    <div id={"content"} className={"site-content"}>', '    <div id={"content"} className={"site-content"}>\n      <script src="/nafsi-directory-filters.js" defer />', 'page content');
  const search = source.split('\n').filter(line => line.includes('                            <div className={"search-container"}'));
  if (search.length !== 1) throw Error('Directory generation: expected one search box');
  const path = ar ? '/ar/المعالجون/' : '/therapists/';
  const label = ar ? 'ابحث عن أخصائي' : 'Search therapists';
  const button = ar ? 'بحث' : 'Search';
  const searchForm = `                            <form className={"search-container"} action={"${path}"} method={"get"} ${ar ? 'dir="rtl"' : ''}>
                              <input type="search" name="q" aria-label="${label}" placeholder="${label}" defaultValue={directoryQuery?.q || ""} />
                              {Object.entries(directoryQuery?.filters || {}).flatMap(([key, values]) => values.map(value => <input key={key + value} type="hidden" name={key} value={value} />))}
                              <button type="submit" aria-label="${button}" style={{background:"transparent",border:0,padding:0,cursor:"pointer"}}><img alt="" src="/wp-content/uploads/2026/08/Frame-1984077401-1.svg" /></button>
                            </form>`;
  source = replaceOnce(source, search[0], searchForm, 'search box');
  if (ar) {
    const lines = source.split('\n').filter(line => line.includes('<script dangerouslySetInnerHTML={{ __html: "\\nfunction searchTherapistsAR'));
    if (lines.length !== 1) throw Error('Directory generation: expected one Arabic search handler');
    source = replaceOnce(source, lines[0] + '\n', '', 'Arabic search handler');
  }
  source = replaceOnce(source, 'id={"selected-filters-container"} style={{"display":"none",', 'id={"selected-filters-container"} style={{"display":Object.keys(directoryQuery?.filters || {}).length ? "flex" : "none",', 'filter chip container');
  source = replaceOnce(source, `                            <div id={"active-chips"} style={{"display":"flex","gap":"8px","flexWrap":"wrap"}}>
                              {" "}
                            </div>`, `                            <div id={"active-chips"} style={{"display":"flex","gap":"8px","flexWrap":"wrap"}}>
                              <DirectoryFilterChips filters={directoryQuery?.filters} locale="${ar ? 'ar' : 'en'}" />
                            </div>`, 'filter chips');
  const startMarker = ar ? '                          <div className={"nafsi-therapists-results-wrapper-ar"}' : '                          <div id={"therapists-results"} className={"nafsi-therapists-results-wrapper"}>';
  const start = source.indexOf(startMarker);
  const endMarker = '                          </div>\n                          {" "}\n                        </div>';
  const end = source.indexOf(endMarker, start);
  if (start < 0 || end < 0 || source.indexOf(startMarker, start + 1) >= 0) throw Error('Directory generation: unexpected results wrapper');
  const id = ar ? 'therapists-results-ar' : 'therapists-results';
  const wrapper = ar ? 'nafsi-therapists-results-wrapper-ar' : 'nafsi-therapists-results-wrapper';
  const result = `                          <div id={"${id}"} className={"${wrapper}"}${ar ? ' dir="rtl"' : ''} data-directory-status={directory?.ok ? "ok" : "error"}>
                            <TherapistDirectory result={directory} locale="${ar ? 'ar' : 'en'}" query={directoryQuery} />
                          </div>`;
  return source.slice(0, start) + result + source.slice(end + '                          </div>'.length);
}
