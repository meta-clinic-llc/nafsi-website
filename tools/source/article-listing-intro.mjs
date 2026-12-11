import baseline from './article-listing-intro-baseline.json' with { type: 'json' };
const localeFor = name => name === 'ContentP1813' ? 'en' : name === 'ContentP2391' ? 'ar' : null;
const introImport = 'import ArticleListingIntro from "../core/ArticleListingIntro.jsx";\n';

export function migrateArticleListingIntro(source, name) {
  const locale = localeFor(name);
  if (!locale) return source;
  const before = baseline[locale];
  const count = source.split(before).length - 1;
  const expectedCount = name === 'ContentP2391' && source.includes('if (mobile) return (') ? 2 : 1;
  if (count !== expectedCount) throw new Error(`Unexpected article listing intro: ${name}`);
  return introImport + source.replaceAll(before, `                      <ArticleListingIntro locale={"${locale}"} />\n`);
}
export function restoreArticleListingIntro(source, name) {
  const locale = localeFor(name);
  if (!locale) return source;
  if (!source.startsWith(introImport)) throw new Error(`Missing article listing intro import: ${name}`);
  source = source.slice(introImport.length);
  const token = `                      <ArticleListingIntro locale={"${locale}"} />\n`;
  const count = source.split(token).length - 1;
  const expectedCount = name === 'ContentP2391' && source.includes('if (mobile) return (') ? 2 : 1;
  if (count !== expectedCount) throw new Error(`Unexpected migrated article listing intro: ${name}`);
  return source.replaceAll(token, baseline[locale]);
}
