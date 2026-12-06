import baseline from './article-listing-intro-baseline.json' with { type: 'json' };
const localeFor = name => name === 'ContentP1813' ? 'en' : name === 'ContentP2391' ? 'ar' : null;
const introImport = 'import ArticleListingIntro from "../core/ArticleListingIntro.jsx";\n';

export function migrateArticleListingIntro(source, name) {
  const locale = localeFor(name);
  if (!locale) return source;
  const before = baseline[locale];
  if (source.split(before).length !== 2) throw new Error(`Unexpected article listing intro: ${name}`);
  return introImport + source.replace(before, `                      <ArticleListingIntro locale={"${locale}"} />\n`);
}
export function restoreArticleListingIntro(source, name) {
  const locale = localeFor(name);
  if (!locale) return source;
  if (!source.startsWith(introImport)) throw new Error(`Missing article listing intro import: ${name}`);
  source = source.slice(introImport.length);
  const token = `                      <ArticleListingIntro locale={"${locale}"} />\n`;
  if (source.split(token).length !== 2) throw new Error(`Unexpected migrated article listing intro: ${name}`);
  return source.replace(token, baseline[locale]);
}
