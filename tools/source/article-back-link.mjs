import baseline from './article-back-link-baseline.json' with { type: 'json' };
const localeFor = name => name === 'SinglePost1802' ? 'en' : name === 'SinglePost2384' ? 'ar' : null;
function transform(source, name, restore) {
  const locale = localeFor(name);
  if (!locale) return source;
  const original = baseline[locale];
  const indent = original.match(/^\s*/)[0];
  const marker = `${indent}<ArticleBackLink locale={"${locale}"} />`;
  const before = restore ? marker : original;
  if (source.split(before).length !== 2) throw Error(`Unexpected ${name} article back link`);
  return source.replace(before, restore ? original : marker);
}
export const migrateArticleBackLink = (source, name) => transform(source, name, false);
export const restoreArticleBackLink = (source, name) => transform(source, name, true);
