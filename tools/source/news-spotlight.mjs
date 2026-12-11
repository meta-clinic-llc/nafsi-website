import baseline from './news-spotlight-baseline.json' with { type: 'json' };
const localeFor = name => name === 'SinglePost3164' ? 'en' : name === 'SinglePost3172' ? 'ar' : null;

export function migrateNewsSpotlight(source, name) {
  const locale = localeFor(name);
  if (!locale) return source;
  const before = baseline[locale];
  if (source.split(before).length !== 2) throw new Error(`Unexpected news spotlight intro: ${name}`);
  return source.replace(before, `                  <NewsSpotlightIntro locale={"${locale}"} />\n`);
}
export function restoreNewsSpotlight(source, name) {
  const locale = localeFor(name);
  if (!locale) return source;
  const token = `                  <NewsSpotlightIntro locale={"${locale}"} />\n`;
  if (source.split(token).length !== 2) throw new Error(`Unexpected migrated news spotlight intro: ${name}`);
  return source.replace(token, baseline[locale]);
}
