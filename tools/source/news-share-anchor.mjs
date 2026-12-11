import baseline from './news-share-baseline.json' with { type: 'json' };

const localeFor = name => name === 'SinglePost3164' ? 'en' : name === 'SinglePost3172' ? 'ar' : null;
export function migrateNewsShareAnchor(source, name) {
  const locale = localeFor(name);
  if (!locale) return source;
  const before = baseline[locale];
  if (source.split(before).length !== 2) throw new Error(`Unexpected news share anchor: ${name}`);
  return source.replace(before, `                      <NewsShareAnchor locale={"${locale}"} href={p.buttonHref} />`);
}
export function restoreNewsShareAnchor(source, name) {
  const locale = localeFor(name);
  if (!locale) return source;
  const token = `                      <NewsShareAnchor locale={"${locale}"} href={p.buttonHref} />`;
  if (source.split(token).length !== 2) throw new Error(`Unexpected migrated news share anchor: ${name}`);
  return source.replace(token, baseline[locale]);
}
