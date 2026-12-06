// Dated WordPress observations: page two returned different cards for each
// device. This is a snapshot, not a live WordPress feed.
const article = /^              <article className=\{"post-(\d+)\b[\s\S]*?^              <\/article>/gm;
const observedDesktopExcerpt = 'في عصر التواصل الاجتماعي، أصبح الخوف من فوات الفرصة (FOMO) ظاهرة نفسية حقيقية تؤثر على جودة حياتنا. وفقًا لدراسة حديثة في الإمارات،';

export function arabicBlogSecondPage(source, firstPage) {
  const original = [...source.matchAll(article)];
  const matches = [...firstPage.matchAll(article)].filter(match => match[1] === '2347');
  if (original.length !== 1 || original[0][1] !== '2367' || matches.length !== 1) throw Error('Unexpected Arabic blog archive cards');
  const desktop = matches[0][0];
  const oldExcerpt = JSON.stringify(observedDesktopExcerpt);
  if (desktop.split(oldExcerpt).length !== 2) throw Error('Unexpected Arabic blog archive excerpt');
  const observedDesktop = desktop.replace(oldExcerpt, JSON.stringify(`${observedDesktopExcerpt} […]`));
  const content = `{mobile ? (\n${original[0][0]}\n              ) : (\n${observedDesktop}\n              )}`;
  const result = source.slice(0, original[0].index) + content + source.slice(original[0].index + original[0][0].length);
  const signature = 'export default function ContentR0ad78c94()';
  if (result.split(signature).length !== 2) throw Error('Arabic blog archive component signature missing');
  return result.replace(signature, 'export default function ContentR0ad78c94({ mobile })');
}
