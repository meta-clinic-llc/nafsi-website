// Snapshot of a mobile WordPress HTML observation on 2026-12-06. WordPress's
// archive results have changed between captures; this is not a live feed.
const article = /^              <article className=\{"post-(\d+)\b[\s\S]*?^              <\/article>/gm;

export function arabicAuthorSecondPage(source, blogSecondPage) {
  const current = [...source.matchAll(article)];
  const mobile = [...blogSecondPage.matchAll(article)].filter(match => match[1] === '2367');
  if (current.length !== 1 || current[0][1] !== '2347' || mobile.length !== 1) throw Error('Unexpected Arabic author archive cards');
  const content = `{mobile ? (\n${mobile[0][0]}\n              ) : (\n${current[0][0]}\n              )}`;
  const result = source.slice(0, current[0].index) + content + source.slice(current[0].index + current[0][0].length);
  const signature = 'export default function ContentRe64d65c8()';
  if (result.split(signature).length !== 2) throw Error('Arabic author archive component signature missing');
  return result.replace(signature, 'export default function ContentRe64d65c8({ mobile })');
}
