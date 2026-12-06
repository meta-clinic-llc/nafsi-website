// Preserve Astra's captured card JSX and change only the observed ordering.
// Archive cards differ from the recommended-slider catalogue's markup.
const article = /^              <article className=\{"post-(\d+)\b[\s\S]*?^              <\/article>/gm;

// The current Arabic uncategorized archive uses these two excerpt endings.
// Apply only within their respective cards; other archive pages retain their own text.
export function uncategorizedExcerptEndings(source) {
  for (const [id, oldEnding, newEnding] of [
    ['2347', 'الإمارات،"}', 'الإمارات،" + (mobile ? " […]" : "")}'],
    ['2357', 'مميزات الحزمة […]"}', 'مميزات الحزمة"}'],
  ]) {
    const matches = [...source.matchAll(article)].filter(match => match[1] === id);
    if (matches.length !== 1 || matches[0][0].split(oldEnding).length !== 2) throw Error(`Unexpected excerpt for post-${id}`);
    const card = matches[0];
    source = source.slice(0, card.index) + card[0].replace(oldEnding, newEnding) + source.slice(card.index + card[0].length);
  }
  return source;
}

export function archiveOrder(source, supplemental, ids, mobileIds = null) {
  const entries = text => [...text.matchAll(article)];
  const current = entries(source), additional = entries(supplemental);
  if (current.length !== 10 || additional.length !== 10 || ids.length !== 10 || new Set(ids).size !== 10) throw Error('Unexpected archive card count');
  const map = new Map(additional.map(m => [m[1], m[0]]));
  for (const match of current) map.set(match[1], match[0]);
  for (const id of ids) if (!map.has(id)) throw Error(`Missing archive card ${id}`);
  let content;
  if (mobileIds) {
    if (mobileIds.length !== ids.length || new Set(mobileIds).size !== ids.length || mobileIds.some(id => !ids.includes(id))) throw Error('Invalid mobile archive order');
    content = '<ArabicArchiveResponsive mobile={mobile} cards={{\n' + ids.map(id => `                "${id}": (\n${map.get(id)}\n                )`).join(',\n') + '\n              }} />';
  } else {
    content = ids.map(id => map.get(id)).join('\n              {" "}\n');
  }
  const result = source.slice(0, current[0].index) + content + source.slice(current.at(-1).index + current.at(-1)[0].length);
  if (!mobileIds) return result;
  const signature = 'export default function ContentR2190330f()';
  if (result.split(signature).length !== 2) throw Error('Archive component signature missing');
  return 'import ArabicArchiveResponsive from "../core/ArabicArchiveResponsive.jsx";\n' + result.replace(signature, 'export default function ContentR2190330f({ mobile })');
}
